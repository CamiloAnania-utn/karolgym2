// Utilidades para links de YouTube (Shorts, watch, youtu.be, embed, live).
// Acepta URLs o el ID de 11 caracteres y devuelve siempre un ID valido o null.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ["youtube.com", "youtu.be", "youtube-nocookie.com"];

function extractYouTubeId(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  if (YOUTUBE_ID.test(raw)) return raw;

  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m|music)\./i, "").toLowerCase();
  if (!YOUTUBE_HOSTS.includes(host)) return null;

  let id = null;
  if (host === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] || null;
  } else if (url.pathname === "/watch") {
    id = url.searchParams.get("v");
  } else {
    const match = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/i);
    id = match ? match[1] : null;
  }

  return id && YOUTUBE_ID.test(id) ? id : null;
}

// Guardamos siempre el link canonico del Short para que el front lo use directo.
function normalizeYouTubeUrl(value) {
  const id = extractYouTubeId(value);
  return id ? `https://www.youtube.com/shorts/${id}` : null;
}

module.exports = { extractYouTubeId, normalizeYouTubeUrl };
