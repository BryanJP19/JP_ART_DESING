-- Panel de administrador: ofertas, servicios, ajustes del sitio y fotos.

-- Quién es administrador (se agrega a mano desde el panel de Supabase)
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
create policy "admin ve su propia fila" on public.admins
  for select to authenticated using ((select auth.uid()) = user_id);

-- Ofertas
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  price text check (char_length(price) <= 60),
  details text[] not null default '{}',
  msg text not null default '' check (char_length(msg) <= 1000),
  image_url text,
  image_path text,
  alt text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index offers_sort_idx on public.offers (sort_order);
alter table public.offers enable row level security;

-- Servicios
create table public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  items text[] not null default '{}',
  icon text not null default 'producto'
    check (icon in ('producto', 'impresion', 'diseno', 'foto', 'estrella')),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_sort_idx on public.services (sort_order);
alter table public.services enable row level security;

-- Ajustes del sitio (una sola fila, id = 1)
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  phone text not null,
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  email text not null,
  instagram text not null,
  open_time text not null default '08:30' check (open_time ~ '^([01][0-9]|2[0-3]):(00|30)$'),
  close_time text not null default '17:30' check (close_time ~ '^([01][0-9]|2[0-3]):(00|30)$'),
  open_saturday boolean not null default true,
  sunday_note text not null default '¡CERRADO! (Pago Adicional)',
  policy text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;

-- updated_at automático
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger offers_touch before update on public.offers
  for each row execute function public.touch_updated_at();
create trigger services_touch before update on public.services
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- Lectura pública: solo ofertas activas y no vencidas (hora de Santo Domingo)
create policy "publico ve ofertas activas" on public.offers
  for select to anon, authenticated
  using (active and (expires_on is null
    or expires_on >= (now() at time zone 'America/Santo_Domingo')::date));
create policy "publico ve servicios activos" on public.services
  for select to anon, authenticated using (active);
create policy "publico ve ajustes" on public.site_settings
  for select to anon, authenticated using (true);

-- Administradores: todo
create policy "admin lee ofertas" on public.offers for select to authenticated
  using ((select auth.uid()) in (select user_id from public.admins));
create policy "admin crea ofertas" on public.offers for insert to authenticated
  with check ((select auth.uid()) in (select user_id from public.admins));
create policy "admin edita ofertas" on public.offers for update to authenticated
  using ((select auth.uid()) in (select user_id from public.admins))
  with check ((select auth.uid()) in (select user_id from public.admins));
create policy "admin borra ofertas" on public.offers for delete to authenticated
  using ((select auth.uid()) in (select user_id from public.admins));

create policy "admin lee servicios" on public.services for select to authenticated
  using ((select auth.uid()) in (select user_id from public.admins));
create policy "admin crea servicios" on public.services for insert to authenticated
  with check ((select auth.uid()) in (select user_id from public.admins));
create policy "admin edita servicios" on public.services for update to authenticated
  using ((select auth.uid()) in (select user_id from public.admins))
  with check ((select auth.uid()) in (select user_id from public.admins));
create policy "admin borra servicios" on public.services for delete to authenticated
  using ((select auth.uid()) in (select user_id from public.admins));

create policy "admin edita ajustes" on public.site_settings for update to authenticated
  using ((select auth.uid()) in (select user_id from public.admins))
  with check ((select auth.uid()) in (select user_id from public.admins));

grant select on public.offers, public.services, public.site_settings to anon, authenticated;
grant insert, update, delete on public.offers, public.services to authenticated;
grant update on public.site_settings to authenticated;
grant select on public.admins to authenticated;

-- Fotos: bucket público, solo administradores suben / cambian / borran
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ofertas', 'ofertas', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp']);

create policy "admin lee fotos" on storage.objects for select to authenticated
  using (bucket_id = 'ofertas' and (select auth.uid()) in (select user_id from public.admins));
create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'ofertas' and (select auth.uid()) in (select user_id from public.admins));
create policy "admin cambia fotos" on storage.objects for update to authenticated
  using (bucket_id = 'ofertas' and (select auth.uid()) in (select user_id from public.admins))
  with check (bucket_id = 'ofertas' and (select auth.uid()) in (select user_id from public.admins));
create policy "admin borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'ofertas' and (select auth.uid()) in (select user_id from public.admins));

-- Datos iniciales (lo que hoy tiene la página)
insert into public.site_settings (id, phone, whatsapp, email, instagram, policy) values (
  1, '829-637-5424', '18296375424', 'pena57481@gmail.com', 'JORDANYART_',
  'TODOS LOS CLIENTES QUE QUIERAN CUALQUIER TIPO DE TRABAJO DEBERÁN DE PAGAR UN 50% DE ADELANTO Y EL OTRO 50% CUANDO SE TERMINE EL TRABAJO ESTO SE DEBE A QUE ME HAN DEJADO MUCHOS TRABAJOS A MEDIA Y NUNCA LO RECLAMAN & SE DA POR PERDIDO!'
);

insert into public.services (title, items, icon, sort_order) values
  ('Productos personalizados', array['Tazas','Termos','T-Shirts','Camisetas','Gorras'], 'producto', 1),
  ('Impresión', array['Sublimación','DTF'], 'impresion', 2),
  ('Diseño gráfico', array['Logos','Covers','Maquetas','Publicidad'], 'diseno', 3),
  ('Foto y video', array['Edición','Fotografía','Flyers','Videos publicitarios'], 'foto', 4);

insert into public.offers (title, price, details, msg, image_url, alt, sort_order) values
  ('2 GORRAS BORDADAS', '600 pesos',
   array['Personaliza tus gorras a tu estilo','Alta calidad','Diseños personalizados','Ideal para regalos'],
   'Hola, quiero pedir la oferta: 2 gorras bordadas por 600 pesos.',
   '/ofertas/gorras.jpeg', 'Gorras bordadas personalizadas en Santo Domingo, 2 por 600 pesos', 1),
  ('2 TERMOS', '2,000 pesos',
   array['Mantiene la temperatura','Alta calidad','Diseños personalizados','Ideal para regalos'],
   'Hola, quiero pedir la oferta: 2 termos por 2,000 pesos.',
   '/ofertas/termos.jpeg', 'Termos personalizados con diseño propio en Santo Domingo, 2 por 2,000 pesos', 2);
