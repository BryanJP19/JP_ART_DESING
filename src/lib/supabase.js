import { createClient } from "@supabase/supabase-js";

// La clave "publishable" es pública por diseño: la seguridad la dan las reglas (RLS) de la base de datos.
const url = import.meta.env.VITE_SUPABASE_URL || "https://ntnryccgctyyzecskmxj.supabase.co";
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_qS2C69BOhdHb3KxkYrxNZw_6qSugyRY";

// Se lee antes de crear el cliente, porque el cliente limpia la dirección al procesar el enlace.
// "invite" = invitación por correo, "recovery" = olvidé mi contraseña.
const hash = new URLSearchParams(window.location.hash.slice(1));
export const AUTH_LINK_TYPE = ["invite", "recovery"].includes(hash.get("type")) ? hash.get("type") : null;
export const AUTH_LINK_ERROR = hash.get("error_code") || null;

export const supabase = createClient(url, key);
export const BUCKET = "ofertas";
