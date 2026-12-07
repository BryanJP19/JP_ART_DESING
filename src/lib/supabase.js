import { createClient } from "@supabase/supabase-js";

// La clave "publishable" es pública por diseño: la seguridad la dan las reglas (RLS) de la base de datos.
const url = import.meta.env.VITE_SUPABASE_URL || "https://ntnryccgctyyzecskmxj.supabase.co";
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_qS2C69BOhdHb3KxkYrxNZw_6qSugyRY";

export const supabase = createClient(url, key);
export const BUCKET = "ofertas";
