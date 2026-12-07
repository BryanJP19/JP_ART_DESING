import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase, BUCKET, AUTH_LINK_TYPE, AUTH_LINK_ERROR } from "../lib/supabase";
import { compressImage } from "../lib/image";
import { ICONS } from "../lib/icons";
import { todayISO } from "../lib/siteData";
import "./Admin.css";

const linesToArray = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);

export default function Admin() {
  const [session, setSession] = useState(undefined);
  const [adminCheck, setAdminCheck] = useState({ userId: null, ok: false });
  const [mustSetPassword, setMustSetPassword] = useState(!!AUTH_LINK_TYPE);
  const userId = session?.user.id;
  const isAdmin = userId && adminCheck.userId === userId ? adminCheck.ok : null;

  useEffect(() => {
    document.title = "Panel de administrador | JP Desing and ART";
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // getSession espera a que el cliente termine de leer el enlace del correo; después se limpia la dirección.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (window.location.pathname !== "/admin" || window.location.hash) window.history.replaceState(null, "", "/admin");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setMustSetPassword(true);
      setSession(s);
    });
    return () => { sub.subscription.unsubscribe(); robots.remove(); };
  }, []);

  useEffect(() => {
    if (!userId) return;
    supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle()
      .then(({ data, error }) => setAdminCheck({ userId, ok: !error && !!data }));
  }, [userId]);

  if (session === undefined) return <p className="admin-loading">Cargando…</p>;
  if (!session) return <Login />;
  if (mustSetPassword) return <SetPassword invited={AUTH_LINK_TYPE === "invite"} onDone={() => setMustSetPassword(false)} />;
  if (isAdmin === null) return <p className="admin-loading">Verificando acceso…</p>;
  if (!isAdmin) {
    return (
      <div className="admin-center">
        <div className="admin-card">
          <h1>Sin acceso</h1>
          <p>La cuenta {session.user.email} no es administradora de este sitio.</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
        </div>
      </div>
    );
  }
  return <Dashboard email={session.user.email} />;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(AUTH_LINK_ERROR
    ? "El enlace del correo ya venció o ya se usó. Pide uno nuevo con «¿Olvidaste tu contraseña?»."
    : "");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const forgot = async () => {
    setError("");
    setInfo("");
    if (!email) return setError("Escribe tu correo arriba y vuelve a tocar «¿Olvidaste tu contraseña?».");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin` });
    setBusy(false);
    if (error) setError("No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.");
    else setInfo("Si ese correo es de un administrador, te llegará un enlace para crear una contraseña nueva.");
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(error.status === 400 || error.status === 401
        ? "Correo o contraseña incorrectos."
        : "No se pudo conectar. Revisa tu internet e inténtalo de nuevo.");
    }
  };

  return (
    <div className="admin-center">
      <form className="admin-card" onSubmit={submit}>
        <h1>Panel de administrador</h1>
        <label>Correo
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Contraseña
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {info && <p className="admin-info" role="status">{info}</p>}
        <button className="btn" disabled={busy}>{busy ? "Un momento…" : "Entrar"}</button>
        <button type="button" className="admin-link" onClick={forgot} disabled={busy}>¿Olvidaste tu contraseña?</button>
        <a className="admin-back" href="/">← Volver a la página</a>
      </form>
    </div>
  );
}

function SetPassword({ invited, onDone }) {
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== repeat) return setError("Las contraseñas no coinciden.");
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError("No se pudo guardar la contraseña: " + error.message);
    else onDone();
  };

  return (
    <div className="admin-center">
      <form className="admin-card" onSubmit={submit}>
        <h1>{invited ? "Bienvenido: crea tu contraseña" : "Crea una contraseña nueva"}</h1>
        <p className="muted">Con tu correo y esta contraseña entrarás al panel en <strong>/admin</strong>.</p>
        <label>Contraseña nueva
          <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label>Repite la contraseña
          <input type="password" autoComplete="new-password" required minLength={8} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar y entrar"}</button>
      </form>
    </div>
  );
}

const TABS = [["offers", "Ofertas"], ["services", "Servicios"], ["settings", "Contacto y horario"]];

function Dashboard({ email }) {
  const [tab, setTab] = useState("offers");
  const [toast, setToast] = useState(null);
  const notify = useCallback((text, kind = "ok") => {
    setToast({ text, kind });
    setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <div className="admin">
      <header className="admin-bar">
        <strong>JP · Administrador</strong>
        <span className="admin-user">{email}</span>
        <a className="btn btn-sm btn-outline" href="/" target="_blank" rel="noreferrer">Ver página</a>
        <button className="btn btn-sm" onClick={() => supabase.auth.signOut()}>Salir</button>
      </header>
      <nav className="admin-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <main className="admin-main">
        {tab === "offers" && <OffersAdmin notify={notify} />}
        {tab === "services" && <ServicesAdmin notify={notify} />}
        {tab === "settings" && <SettingsAdmin notify={notify} />}
      </main>
      {toast && <div className={`admin-toast ${toast.kind}`} role="status">{toast.text}</div>}
    </div>
  );
}

/* ---------------- Utilidad para listas ordenables ---------------- */

function useTable(table, notify) {
  const [rows, setRows] = useState(null);
  const [version, setVersion] = useState(0);
  const load = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    let cancelled = false;
    supabase.from(table).select("*").order("sort_order").order("created_at").then(({ data, error }) => {
      if (cancelled) return;
      if (error) notify("No se pudo cargar: " + error.message, "err");
      else setRows(data);
    });
    return () => { cancelled = true; };
  }, [table, notify, version]);

  const move = async (index, dir) => {
    const j = index + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[index], next[j]] = [next[j], next[index]];
    setRows(next);
    const results = await Promise.all(
      next.map((r, i) => supabase.from(table).update({ sort_order: i + 1 }).eq("id", r.id))
    );
    if (results.some((r) => r.error)) { notify("No se pudo cambiar el orden.", "err"); load(); }
  };
  return { rows, load, move };
}

/* ---------------- Ofertas ---------------- */

const EMPTY_OFFER = { title: "", price: "", details: [], msg: "", image_url: "", image_path: null, alt: "", active: true, expires_on: null };

function OffersAdmin({ notify }) {
  const { rows, load, move } = useTable("offers", notify);
  const [editing, setEditing] = useState(null);

  if (!rows) return <p className="admin-loading">Cargando ofertas…</p>;
  if (editing) {
    return <OfferForm offer={editing} nextOrder={rows.length + 1} notify={notify}
      onDone={() => { setEditing(null); load(); }} />;
  }

  const today = todayISO();
  const remove = async (o) => {
    if (!confirm(`¿Borrar la oferta "${o.title}"? Esto no se puede deshacer.`)) return;
    const { error } = await supabase.from("offers").delete().eq("id", o.id);
    if (error) return notify("No se pudo borrar: " + error.message, "err");
    if (o.image_path) await supabase.storage.from(BUCKET).remove([o.image_path]);
    notify("Oferta borrada.");
    load();
  };
  const toggle = async (o) => {
    const { error } = await supabase.from("offers").update({ active: !o.active }).eq("id", o.id);
    if (error) return notify("No se pudo cambiar: " + error.message, "err");
    notify(o.active ? "Oferta ocultada." : "Oferta visible en la página.");
    load();
  };

  return (
    <section>
      <div className="admin-head">
        <h2>Ofertas</h2>
        <button className="btn" onClick={() => setEditing(EMPTY_OFFER)}>+ Nueva oferta</button>
      </div>
      {rows.length === 0 && <p className="muted">No hay ofertas todavía. Crea la primera.</p>}
      <ul className="admin-list">
        {rows.map((o, i) => {
          const expired = o.expires_on && o.expires_on < today;
          const status = !o.active ? "Oculta" : expired ? "Vencida" : "Visible";
          return (
            <li key={o.id} className="admin-row">
              <div className="admin-thumb">{o.image_url ? <img src={o.image_url} alt="" /> : <span>Sin foto</span>}</div>
              <div className="admin-row-info">
                <strong>{o.title}</strong>
                {o.price && <span className="admin-price">{o.price}</span>}
                <span className={`admin-badge ${status === "Visible" ? "on" : "off"}`}>{status}</span>
                {o.expires_on && <span className="muted">Vence: {o.expires_on}</span>}
              </div>
              <div className="admin-row-actions">
                <button aria-label="Subir" title="Subir" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label="Bajar" title="Bajar" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button onClick={() => toggle(o)}>{o.active ? "Ocultar" : "Mostrar"}</button>
                <button onClick={() => setEditing(o)}>Editar</button>
                <button className="danger" onClick={() => remove(o)}>Borrar</button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OfferForm({ offer, nextOrder, notify, onDone }) {
  const isNew = !offer.id;
  const [form, setForm] = useState({ ...offer, price: offer.price || "", expires_on: offer.expires_on || "", detailsText: (offer.details || []).join("\n") });
  const [file, setFile] = useState(null);
  const filePreview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const preview = filePreview || offer.image_url || "";
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      let image_url = form.image_url || null;
      let image_path = form.image_path || null;
      const oldPath = offer.image_path;

      if (file) {
        const blob = await compressImage(file);
        const path = `ofertas/${crypto.randomUUID()}.webp`;
        const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
        if (up.error) throw up.error;
        image_path = path;
        image_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }

      const row = {
        title: form.title.trim(),
        price: form.price.trim() || null,
        details: linesToArray(form.detailsText),
        msg: form.msg.trim(),
        alt: form.alt.trim() || form.title.trim(),
        active: form.active,
        expires_on: form.expires_on || null,
        image_url,
        image_path,
      };
      const res = isNew
        ? await supabase.from("offers").insert({ ...row, sort_order: nextOrder })
        : await supabase.from("offers").update(row).eq("id", offer.id);
      if (res.error) throw res.error;

      if (file && oldPath && oldPath !== image_path) await supabase.storage.from(BUCKET).remove([oldPath]);
      notify(isNew ? "Oferta creada." : "Cambios guardados.");
      onDone();
    } catch (err) {
      notify("No se pudo guardar: " + (err.message || err), "err");
      setBusy(false);
    }
  };

  return (
    <form className="admin-form" onSubmit={save}>
      <div className="admin-head">
        <h2>{isNew ? "Nueva oferta" : "Editar oferta"}</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={onDone}>Cancelar</button>
      </div>

      <div className="admin-photo">
        <div className="admin-photo-preview">{preview ? <img src={preview} alt="Vista previa" /> : <span>Sin foto</span>}</div>
        <label className="btn btn-outline btn-sm admin-file">
          {preview ? "Cambiar foto" : "Subir foto"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <p className="muted">La foto se reduce automáticamente para que la página cargue rápido.</p>
      </div>

      <label>Título *
        <input required maxLength={200} value={form.title} onChange={set("title")} placeholder="2 GORRAS BORDADAS" />
      </label>
      <label>Precio
        <input maxLength={60} value={form.price} onChange={set("price")} placeholder="600 pesos" />
      </label>
      <label>Detalles (uno por línea)
        <textarea rows={5} value={form.detailsText} onChange={set("detailsText")} placeholder={"Alta calidad\nDiseños personalizados"} />
      </label>
      <label>Mensaje de WhatsApp al pedir
        <textarea rows={2} maxLength={1000} value={form.msg} onChange={set("msg")} placeholder="Hola, quiero pedir la oferta: …" />
        <small className="muted">Si lo dejas vacío se arma solo con el título y el precio.</small>
      </label>
      <label>Descripción de la foto (para Google y lectores de pantalla)
        <input value={form.alt} onChange={set("alt")} placeholder="Gorras bordadas personalizadas en Santo Domingo" />
      </label>
      <label>Fecha de vencimiento (opcional)
        <input type="date" value={form.expires_on} onChange={set("expires_on")} />
        <small className="muted">Después de esta fecha la oferta se oculta sola.</small>
      </label>
      <label className="admin-check">
        <input type="checkbox" checked={form.active} onChange={set("active")} /> Visible en la página
      </label>

      <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}

/* ---------------- Servicios ---------------- */

const EMPTY_SERVICE = { title: "", items: [], icon: "producto", active: true };

function ServicesAdmin({ notify }) {
  const { rows, load, move } = useTable("services", notify);
  const [editing, setEditing] = useState(null);

  if (!rows) return <p className="admin-loading">Cargando servicios…</p>;
  if (editing) {
    return <ServiceForm service={editing} nextOrder={rows.length + 1} notify={notify}
      onDone={() => { setEditing(null); load(); }} />;
  }

  const remove = async (s) => {
    if (!confirm(`¿Borrar el servicio "${s.title}"?`)) return;
    const { error } = await supabase.from("services").delete().eq("id", s.id);
    if (error) return notify("No se pudo borrar: " + error.message, "err");
    notify("Servicio borrado.");
    load();
  };
  const toggle = async (s) => {
    const { error } = await supabase.from("services").update({ active: !s.active }).eq("id", s.id);
    if (error) return notify("No se pudo cambiar: " + error.message, "err");
    load();
  };

  return (
    <section>
      <div className="admin-head">
        <h2>Servicios</h2>
        <button className="btn" onClick={() => setEditing(EMPTY_SERVICE)}>+ Nuevo servicio</button>
      </div>
      <p className="muted">Los elementos de cada servicio también aparecen en la lista para agendar cita.</p>
      <ul className="admin-list">
        {rows.map((s, i) => (
          <li key={s.id} className="admin-row">
            <div className="admin-thumb admin-icon">{(ICONS[s.icon] || ICONS.producto).svg}</div>
            <div className="admin-row-info">
              <strong>{s.title}</strong>
              <span className="muted">{s.items.join(", ")}</span>
              <span className={`admin-badge ${s.active ? "on" : "off"}`}>{s.active ? "Visible" : "Oculto"}</span>
            </div>
            <div className="admin-row-actions">
              <button aria-label="Subir" title="Subir" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button aria-label="Bajar" title="Bajar" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button onClick={() => toggle(s)}>{s.active ? "Ocultar" : "Mostrar"}</button>
              <button onClick={() => setEditing(s)}>Editar</button>
              <button className="danger" onClick={() => remove(s)}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ServiceForm({ service, nextOrder, notify, onDone }) {
  const isNew = !service.id;
  const [form, setForm] = useState({ ...service, itemsText: service.items.join("\n") });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const row = { title: form.title.trim(), items: linesToArray(form.itemsText), icon: form.icon, active: form.active };
    const res = isNew
      ? await supabase.from("services").insert({ ...row, sort_order: nextOrder })
      : await supabase.from("services").update(row).eq("id", service.id);
    if (res.error) { notify("No se pudo guardar: " + res.error.message, "err"); setBusy(false); return; }
    notify(isNew ? "Servicio creado." : "Cambios guardados.");
    onDone();
  };

  return (
    <form className="admin-form" onSubmit={save}>
      <div className="admin-head">
        <h2>{isNew ? "Nuevo servicio" : "Editar servicio"}</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={onDone}>Cancelar</button>
      </div>
      <label>Nombre *
        <input required maxLength={120} value={form.title} onChange={set("title")} />
      </label>
      <label>Elementos (uno por línea)
        <textarea rows={5} value={form.itemsText} onChange={set("itemsText")} placeholder={"Tazas\nTermos"} />
      </label>
      <fieldset className="admin-icons">
        <legend>Ícono</legend>
        {Object.entries(ICONS).map(([key, { label, svg }]) => (
          <label key={key} className={form.icon === key ? "selected" : ""} title={label}>
            <input type="radio" name="icon" value={key} checked={form.icon === key} onChange={set("icon")} />
            {svg}
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <label className="admin-check">
        <input type="checkbox" checked={form.active} onChange={set("active")} /> Visible en la página
      </label>
      <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}

/* ---------------- Contacto y horario ---------------- */

const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const fmt12 = (t) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

function SettingsAdmin({ notify }) {
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("*").eq("id", 1).single().then(({ data, error }) => {
      if (error) notify("No se pudo cargar: " + error.message, "err");
      else setForm(data);
    });
  }, [notify]);

  if (!form) return <p className="admin-loading">Cargando…</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (form.close_time <= form.open_time) return notify("La hora de cierre debe ser después de la de apertura.", "err");
    setBusy(true);
    const row = {
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.replace(/\D/g, ""),
      email: form.email.trim(),
      instagram: form.instagram.replace(/^@/, "").trim(),
      open_time: form.open_time,
      close_time: form.close_time,
      open_saturday: form.open_saturday,
      sunday_note: form.sunday_note.trim(),
      policy: form.policy.trim(),
    };
    const { error } = await supabase.from("site_settings").update(row).eq("id", 1);
    setBusy(false);
    if (error) notify("No se pudo guardar: " + error.message, "err");
    else notify("Cambios guardados.");
  };

  return (
    <form className="admin-form" onSubmit={save}>
      <h2>Contacto</h2>
      <label>Teléfono (como se muestra)
        <input required value={form.phone} onChange={set("phone")} placeholder="829-637-5424" />
      </label>
      <label>Número de WhatsApp (con código de país, solo números)
        <input required inputMode="numeric" value={form.whatsapp} onChange={set("whatsapp")} placeholder="18296375424" />
      </label>
      <label>Correo
        <input required type="email" value={form.email} onChange={set("email")} />
      </label>
      <label>Instagram (sin @)
        <input required value={form.instagram} onChange={set("instagram")} />
      </label>

      <h2>Horario</h2>
      <div className="admin-two">
        <label>Abre
          <select value={form.open_time} onChange={set("open_time")}>{TIMES.map((t) => <option key={t} value={t}>{fmt12(t)}</option>)}</select>
        </label>
        <label>Cierra
          <select value={form.close_time} onChange={set("close_time")}>{TIMES.map((t) => <option key={t} value={t}>{fmt12(t)}</option>)}</select>
        </label>
      </div>
      <label className="admin-check">
        <input type="checkbox" checked={form.open_saturday} onChange={set("open_saturday")} /> Abre los sábados
      </label>
      <label>Nota para los domingos
        <input value={form.sunday_note} onChange={set("sunday_note")} />
      </label>

      <h2>Aviso de pago</h2>
      <label>Texto del aviso (déjalo vacío para no mostrarlo)
        <textarea rows={4} value={form.policy} onChange={set("policy")} />
      </label>

      <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar cambios"}</button>
    </form>
  );
}
