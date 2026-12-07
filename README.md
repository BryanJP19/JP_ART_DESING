# JP Desing and ART

Página web de JP Desing and ART (diseño gráfico, sublimación y DTF en Santo Domingo).
Hecha con React + Vite, publicada en Vercel. Las ofertas, los servicios y los datos de contacto
se guardan en Supabase y se editan desde el panel de administrador.

## Panel de administrador

Entra en `/admin` (por ejemplo `https://jp-art-desing.vercel.app/admin`) con el correo y la
contraseña del administrador. Desde ahí se puede:

- Crear, editar, ocultar, ordenar y borrar ofertas, y cambiar su foto.
- Ponerle precio y fecha de vencimiento a cada oferta.
- Editar los servicios, el teléfono, WhatsApp, correo, Instagram, el horario y el aviso de pago.

### Dar acceso a un administrador

1. En Supabase → Authentication → Users → **Add user**, crea el usuario con su correo y contraseña
   (marca "Auto Confirm User").
2. En Supabase → SQL Editor ejecuta (cambiando el correo):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo@ejemplo.com';
   ```

3. Recomendado: en Authentication → Sign In / Providers desactiva **Allow new users to sign up**.

### Invitaciones y "olvidé mi contraseña"

En Supabase → Authentication → URL Configuration:

- **Site URL:** `https://jp-art-desing.vercel.app`
- **Redirect URLs:** agrega `https://jp-art-desing.vercel.app/**`

Así, el enlace del correo de invitación (o de cambio de contraseña) abre el panel y pide crear la contraseña.

La estructura de la base de datos está en `supabase/migrations/`.

## Desarrollo

```bash
npm install
npm run dev
```

Opcional: `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` cambian el proyecto de Supabase
(por defecto usa el del sitio).
