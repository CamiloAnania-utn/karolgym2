// Helpers para links de YouTube (Shorts, watch, youtu.be, embed, live).
// Devuelven siempre el ID de 11 caracteres o null si el link no es de YouTube.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ["youtube.com", "youtu.be", "youtube-nocookie.com"];

export function parseYouTubeId(value) {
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

export function getYouTubeEmbedUrl(value, { autoplay = true } = {}) {
  const id = parseYouTubeId(value);
  if (!id) return null;
  const params = new URLSearchParams({
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
  });
  if (autoplay) params.set("autoplay", "1");
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`;
}

export function getYouTubeWatchUrl(value) {
  const id = parseYouTubeId(value);
  return id ? `https://www.youtube.com/shorts/${id}` : null;
}
