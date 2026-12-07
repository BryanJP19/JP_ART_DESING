import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// Contenido de respaldo: se muestra si la base de datos no responde.
export const DEFAULT_SETTINGS = {
  phone: "829-637-5424",
  whatsapp: "18296375424",
  email: "pena57481@gmail.com",
  instagram: "JORDANYART_",
  open_time: "08:30",
  close_time: "17:30",
  open_saturday: true,
  sunday_note: "¡CERRADO! (Pago Adicional)",
  policy:
    "TODOS LOS CLIENTES QUE QUIERAN CUALQUIER TIPO DE TRABAJO DEBERÁN DE PAGAR UN 50% DE ADELANTO Y EL OTRO 50% CUANDO SE TERMINE EL TRABAJO ESTO SE DEBE A QUE ME HAN DEJADO MUCHOS TRABAJOS A MEDIA Y NUNCA LO RECLAMAN & SE DA POR PERDIDO!",
};

export const DEFAULT_SERVICES = [
  { id: "s1", title: "Productos personalizados", items: ["Tazas", "Termos", "T-Shirts", "Camisetas", "Gorras"], icon: "producto" },
  { id: "s2", title: "Impresión", items: ["Sublimación", "DTF"], icon: "impresion" },
  { id: "s3", title: "Diseño gráfico", items: ["Logos", "Covers", "Maquetas", "Publicidad"], icon: "diseno" },
  { id: "s4", title: "Foto y video", items: ["Edición", "Fotografía", "Flyers", "Videos publicitarios"], icon: "foto" },
];

export const DEFAULT_OFFERS = [
  {
    id: "o1",
    title: "2 GORRAS BORDADAS",
    price: "600 pesos",
    image_url: "/ofertas/gorras.jpeg",
    alt: "Gorras bordadas personalizadas en Santo Domingo, 2 por 600 pesos",
    details: ["Personaliza tus gorras a tu estilo", "Alta calidad", "Diseños personalizados", "Ideal para regalos"],
    msg: "Hola, quiero pedir la oferta: 2 gorras bordadas por 600 pesos.",
  },
  {
    id: "o2",
    title: "2 TERMOS",
    price: "2,000 pesos",
    image_url: "/ofertas/termos.jpeg",
    alt: "Termos personalizados con diseño propio en Santo Domingo, 2 por 2,000 pesos",
    details: ["Mantiene la temperatura", "Alta calidad", "Diseños personalizados", "Ideal para regalos"],
    msg: "Hola, quiero pedir la oferta: 2 termos por 2,000 pesos.",
  },
];

// Fecha de hoy (AAAA-MM-DD) en Santo Domingo
export const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });

export function useSiteData() {
  const [data, setData] = useState({ settings: DEFAULT_SETTINGS, services: DEFAULT_SERVICES, offers: DEFAULT_OFFERS });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const today = todayISO();
      const [s, sv, of] = await Promise.all([
        supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        supabase.from("services").select("*").eq("active", true).order("sort_order"),
        supabase.from("offers").select("*").eq("active", true)
          .or(`expires_on.is.null,expires_on.gte.${today}`).order("sort_order"),
      ]);
      if (cancelled) return;
      setData((prev) => ({
        settings: s.error || !s.data ? prev.settings : { ...prev.settings, ...s.data },
        services: sv.error ? prev.services : sv.data,
        offers: of.error ? prev.offers : of.data,
      }));
    })();
    return () => { cancelled = true; };
  }, []);

  return data;
}
