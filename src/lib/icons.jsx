const icon = (children) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const ICONS = {
  producto: { label: "Camiseta / producto", svg: icon(<><path d="M16 3l5 4-3 3-2-1v12H8V9l-2 1-3-3 5-4a4 4 0 0 0 8 0z" /></>) },
  impresion: { label: "Capas / impresión", svg: icon(<><path d="M12 2l10 5-10 5L2 7l10-5z" /><path d="M2 12l10 5 10-5" /><path d="M2 17l10 5 10-5" /></>) },
  diseno: { label: "Pluma / diseño", svg: icon(<><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><circle cx="11" cy="11" r="2" /></>) },
  foto: { label: "Cámara / foto", svg: icon(<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></>) },
  estrella: { label: "Estrella", svg: icon(<><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></>) },
};
