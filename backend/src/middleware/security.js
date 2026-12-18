// Middlewares livianos de seguridad sin dependencias externas.
const ALLOWED_ORIGIN = process.env.CLIENT_URL || "*";

function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  res.setHeader("X-XSS-Protection", "0");
  next();
}

// Rate limiter en memoria (ventana fija por IP). Suficiente para una sola instancia.
function createRateLimiter({ windowMs, max, message = "Demasiadas solicitudes. Probá de nuevo más tarde." }) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    if (req.method === "OPTIONS") return next();
    const now = Date.now();
    const key = `${req.ip || req.socket?.remoteAddress || "unknown"}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    // Limpieza ocasional para que el mapa no crezca sin control.
    if (hits.size > 5000) {
      for (const [mapKey, value] of hits) {
        if (value.resetAt <= now) hits.delete(mapKey);
      }
    }

    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: message });
    }
    next();
  };
}

module.exports = { securityHeaders, createRateLimiter };
