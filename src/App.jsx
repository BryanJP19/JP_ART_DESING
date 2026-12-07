import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import "./App.css";
import { useSiteData } from "./lib/siteData";
import { ICONS } from "./lib/icons";
import { AUTH_LINK_TYPE, AUTH_LINK_ERROR } from "./lib/supabase";

const Admin = lazy(() => import("./admin/Admin.jsx"));

const waLink = (number) => (text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const NAV = [
  ["inicio", "Inicio"],
  ["servicios", "Servicios"],
  ["agenda", "Agenda & Calendario"],
  ["ofertas", "Ofertas"],
  ["contacto", "Contacto"],
];

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// "08:30" -> 510 minutos
const toMins = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
};
const fmtTime = (mins) => {
  const h = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
};
// Turnos cada 30 minutos entre la hora de apertura y la de cierre (inclusive)
const buildSlots = (open, close) => {
  const out = [];
  for (let m = toMins(open); m <= toMins(close); m += 30) out.push(m);
  return out;
};

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function Logo({ onClick }) {
  return (
    <a href="#inicio" className="logo" onClick={onClick} aria-label="JP Desing and ART">
      <img className="logo-mark" src="/logo-jp.png" alt="Logo de JP Desing and ART, diseño gráfico y sublimación en Santo Domingo" />
      <span className="logo-text">JP DESING AND ART</span>
    </a>
  );
}

function Navbar({ wa, phone }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="navbar">
      <Logo onClick={close} />
      <button className="burger" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      <nav className={`menu ${open ? "open" : ""}`}>
        {NAV.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={close}>{label}</a>
        ))}
        <a className="btn btn-sm" href={wa("Hola, quiero información sobre sus servicios.")} target="_blank" rel="noreferrer">WhatsApp {phone}</a>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section id="inicio" className="hero">
      <h1 className="neon-3d">CREA TUS TRABAJOS CON NOSOTROS</h1>
      <p className="subtitle">Tu Idea, Nuestro Diseño</p>
      <div className="cta-row">
        <a className="btn" href="#ofertas">Ver Ofertas</a>
        <a className="btn btn-outline" href="#agenda">Agendar Cita</a>
      </div>
    </section>
  );
}

function Services({ services }) {
  return (
    <section id="servicios" className="section">
      <h2 className="neon-title">SERVICIOS</h2>
      <div className="grid services">
        {services.map((s) => (
          <article className="card" key={s.id}>
            {(ICONS[s.icon] || ICONS.producto).svg}
            <h3>{s.title}</h3>
            <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function Agenda({ settings, services, wa }) {
  const serviceOptions = useMemo(() => {
    const all = services.flatMap((s) => s.items);
    return all.length ? [...new Set(all)] : ["Otro"];
  }, [services]);
  const SLOTS = useMemo(() => buildSlots(settings.open_time, settings.close_time), [settings.open_time, settings.close_time]);
  const hoursLabel = `${fmtTime(toMins(settings.open_time))} a ${fmtTime(toMins(settings.close_time))}`;
  const [now, setNow] = useState(new Date());
  const [view, setView] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [day, setDay] = useState(null);
  const [time, setTime] = useState(null);
  const [name, setName] = useState("");
  const [service, setService] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const year = view.getFullYear();
  const month = view.getMonth();
  const cells = useMemo(() => {
    const offset = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: total }, (_, i) => new Date(year, month, i + 1))];
  }, [year, month]);

  const isClosed = day && (day.getDay() === 0 || (day.getDay() === 6 && !settings.open_saturday));
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const slots = day && !isClosed ? SLOTS.filter((m) => !sameDay(day, today) || m > nowMins) : [];
  const canGoBack = year > today.getFullYear() || month > today.getMonth();

  const pickDay = (d) => { setDay(d); setTime(null); };
  const dayLabel = day ? `${WEEKDAYS[day.getDay()]} ${day.getDate()} de ${MONTHS[day.getMonth()]} de ${day.getFullYear()}` : "";
  const message = day && time !== null
    ? `Hola, quiero agendar una cita en JP Desing and ART.\nNombre: ${name || "(sin indicar)"}\nServicio: ${service || serviceOptions[0]}\nFecha: ${dayLabel}\nHora: ${fmtTime(time)}`
    : "";

  return (
    <section id="agenda" className="section">
      <h2 className="neon-title">AGENDA ABIERTA</h2>
      <div className="clock" role="timer" aria-live="off">
        <span className="clock-time">{now.toLocaleTimeString("es-DO", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
        <span className="clock-date">{now.toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" })}</span>
      </div>

      <ul className="hours">
        <li><strong>Lunes a Viernes</strong> {hoursLabel}</li>
        {settings.open_saturday
          ? <li><strong>Sábados</strong> {hoursLabel}</li>
          : <li className="closed"><strong>Sábados</strong> Cerrado</li>}
        <li className="closed"><strong>Domingos</strong> {settings.sunday_note}</li>
      </ul>

      <div className="booking">
        <div className="calendar card">
          <div className="cal-head">
            <button aria-label="Mes anterior" disabled={!canGoBack} onClick={() => setView(new Date(year, month - 1, 1))}>‹</button>
            <strong>{MONTHS[month]} {year}</strong>
            <button aria-label="Mes siguiente" onClick={() => setView(new Date(year, month + 1, 1))}>›</button>
          </div>
          <div className="cal-grid">
            {WEEKDAYS.map((w) => <span className="cal-wd" key={w}>{w}</span>)}
            {cells.map((d, i) =>
              d ? (
                <button
                  key={i}
                  disabled={d < today}
                  className={`cal-day ${d.getDay() === 0 || (d.getDay() === 6 && !settings.open_saturday) ? "sunday" : ""} ${sameDay(d, today) ? "today" : ""} ${day && sameDay(d, day) ? "selected" : ""}`}
                  onClick={() => pickDay(d)}
                >
                  {d.getDate()}
                </button>
              ) : (
                <span key={i} />
              )
            )}
          </div>
        </div>

        <div className="slots card">
          <h3>{day ? dayLabel : "Elige un día del calendario"}</h3>
          {isClosed && (
            <div className="notice">
              Ese día estamos ¡CERRADOS! Si necesitas el servicio, tiene un pago adicional.{" "}
              <a href={wa(`Hola, quiero consultar un servicio para el ${dayLabel} (pago adicional).`)} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>
            </div>
          )}
          {day && !isClosed && slots.length === 0 && <p className="muted">Ya no quedan horas disponibles hoy. Elige otro día.</p>}
          {slots.length > 0 && (
            <div className="slot-grid">
              {slots.map((m) => (
                <button key={m} className={`slot ${time === m ? "selected" : ""}`} onClick={() => setTime(m)}>{fmtTime(m)}</button>
              ))}
            </div>
          )}

          {time !== null && (
            <div className="summary">
              <h4>Resumen de tu cita</h4>
              <label>Tu nombre
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Escribe tu nombre" />
              </label>
              <label>Servicio
                <select value={service || serviceOptions[0]} onChange={(e) => setService(e.target.value)}>
                  {serviceOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <p><strong>Fecha:</strong> {dayLabel}</p>
              <p><strong>Hora:</strong> {fmtTime(time)}</p>
              <a className="btn" href={wa(message)} target="_blank" rel="noreferrer">Confirmar cita por WhatsApp</a>
            </div>
          )}
        </div>
      </div>

      {settings.policy && <p className="policy">{settings.policy}</p>}
    </section>
  );
}

function Offers({ offers, wa }) {
  if (!offers.length) return null;
  return (
    <section id="ofertas" className="section">
      <h2 className="neon-title">OFERTAS IMPERDIBLES</h2>
      <div className="grid offers">
        {offers.map((o) => (
          <article className="card offer" key={o.id}>
            {o.image_url && (
              <img
                className="offer-img"
                src={o.image_url}
                alt={o.alt || o.title}
                loading="lazy"
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
            )}
            <h3>{o.title}</h3>
            {o.price && <p className="offer-price">{o.price}</p>}
            <ul className="checks">{o.details.map((d) => <li key={d}>{d}</li>)}</ul>
            <a className="btn" href={wa(o.msg || `Hola, quiero pedir la oferta: ${o.title}${o.price ? ` por ${o.price}` : ""}.`)} target="_blank" rel="noreferrer">Pedir esta Oferta por WhatsApp</a>
          </article>
        ))}
      </div>
    </section>
  );
}

function Contact({ settings, wa }) {
  const { email: EMAIL, phone: PHONE, instagram: INSTAGRAM } = settings;
  return (
    <section id="contacto" className="section">
      <h2 className="neon-title">CONTACTO</h2>
      <div className="grid contact">
        <a className="card contact-item" href={`mailto:${EMAIL}`}><span>Correo</span><strong>{EMAIL}</strong></a>
        <a className="card contact-item" href={wa("Hola, quiero información.")} target="_blank" rel="noreferrer"><span>WhatsApp / Teléfono</span><strong>{PHONE}</strong></a>
        <a className="card contact-item" href={`https://instagram.com/${INSTAGRAM}`} target="_blank" rel="noreferrer"><span>Instagram</span><strong>@{INSTAGRAM}</strong></a>
      </div>
      <div className="cta-row">
        <a className="btn" href={`https://ig.me/m/${INSTAGRAM}`} target="_blank" rel="noreferrer">Escribir al DM</a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <Logo />
      <p>© {new Date().getFullYear()} JP DESING AND ART. Todos los derechos reservados.</p>
      <a className="footer-admin" href="/admin" rel="nofollow">Administrador</a>
    </footer>
  );
}

// También se abre el panel al llegar desde un enlace de invitación o de cambio de contraseña.
const isAdminPath = () => /^\/admin\/?$/.test(window.location.pathname) || !!AUTH_LINK_TYPE || !!AUTH_LINK_ERROR;

export default function App() {
  if (isAdminPath()) {
    return (
      <Suspense fallback={<p className="admin-loading">Cargando panel…</p>}>
        <Admin />
      </Suspense>
    );
  }
  return <Site />;
}

function Site() {
  const { settings, services, offers } = useSiteData();
  const wa = waLink(settings.whatsapp);
  return (
    <>
      <Navbar wa={wa} phone={settings.phone} />
      <main>
        <Hero />
        <Services services={services} />
        <Agenda settings={settings} services={services} wa={wa} />
        <Offers offers={offers} wa={wa} />
        <Contact settings={settings} wa={wa} />
      </main>
      <Footer />
      <a className="wa-float" href={wa("Hola, quiero información sobre sus servicios.")} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp">WA</a>
    </>
  );
}
