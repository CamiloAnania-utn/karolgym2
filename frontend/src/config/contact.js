// Contacto público del pie de página. Se configura con VITE_INSTAGRAM_URL y VITE_WHATSAPP_NUMBER.
function normalizeInstagramUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^(www\.)?instagram\.com\//i.test(raw)) return `https://${raw}`;
  const handle = raw.replace(/^@+/, "").trim();
  if (!handle || /\s/.test(handle)) return "";
  return `https://www.instagram.com/${handle}`;
}

function normalizeWhatsapp(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 8) return null;
  return {
    href: `https://wa.me/${digits}`,
    label: raw.startsWith("+") ? raw : `+${raw}`,
  };
}

export const INSTAGRAM_URL = normalizeInstagramUrl(import.meta.env.VITE_INSTAGRAM_URL);
export const WHATSAPP_CONTACT = normalizeWhatsapp(import.meta.env.VITE_WHATSAPP_NUMBER);
