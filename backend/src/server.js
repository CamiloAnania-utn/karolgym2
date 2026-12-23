require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { sequelize } = require("./models");
const { securityHeaders, createRateLimiter } = require("./middleware/security");
const { requireAuth } = require("./middleware/auth");

const authRoutes = require("./routes/authRoutes");
const packsRoutes = require("./routes/packsRoutes");
const freeContentRoutes = require("./routes/freeContentRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");
const accountRoutes = require("./routes/accountRoutes");
const walkRoutes = require("./routes/walkRoutes");
const checkRoutes = require("./routes/checkRoutes");
const personalizedRoutes = require("./routes/personalizedRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

app.disable("x-powered-by");
app.use(securityHeaders);
// CLIENT_URL admite uno o varios origins separados por coma (ej: produccion + previews).
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : "*" }));
app.use(express.json({ limit: "5mb" }));

// Limites livianos en memoria para frenar abuso basico (login/registro y API general).
const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 1200 });
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 200, message: "Demasiados intentos. Esperá unos minutos y probá de nuevo." });

app.get("/api/health", (req, res) => res.json({ ok: true, app: "KAROLGYM API" }));

// App cerrada detras del login: toda la API requiere sesion salvo estas rutas publicas.
const PUBLIC_API_PATHS = new Set([
  "/api/health",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/setup-status",
  "/api/auth/setup-admin",
]);

app.use("/api", apiLimiter);
app.use("/api", (req, res, next) => {
  if (req.method === "OPTIONS") return next();
  const path = req.originalUrl.split("?")[0].replace(/\/+$/, "");
  if (PUBLIC_API_PATHS.has(path)) return next();
  return requireAuth(req, res, next);
});
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/packs", packsRoutes);
app.use("/api/contenido-gratis", freeContentRoutes);
app.use("/api/compras", purchaseRoutes);
app.use("/api/cuenta", accountRoutes);
app.use("/api/caminatas", walkRoutes);
app.use("/api/checks", checkRoutes);
app.use("/api/personalizados", personalizedRoutes);
app.use("/api/admin", adminRoutes);

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({ error: "Recurso no encontrado" });
});

// Manejo de errores centralizado: respeta status de negocio y traduce errores de Sequelize.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo de la solicitud no es un JSON válido" });
  }
  if (err.status && Number.isInteger(err.status)) {
    return res.status(err.status).json({ error: err.message || "Solicitud inválida" });
  }
  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({ error: "Ya existe un registro con esos datos" });
  }
  if (err.name === "SequelizeValidationError") {
    const detail = err.errors?.[0]?.message;
    return res.status(400).json({ error: detail || "Los datos enviados no son válidos" });
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(409).json({ error: "No se puede completar la operación porque hay registros relacionados" });
  }
  if (err.name === "SequelizeDatabaseError" && ["22P02", "22001", "22007", "22003"].includes(err.original?.code)) {
    return res.status(400).json({ error: "Los datos enviados no son válidos" });
  }

  console.error(err);
  return res.status(500).json({ error: "Error interno del servidor" });
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await sequelize.authenticate();
    console.log("Conectado a PostgreSQL");
    // El schema se maneja con MIGRACIONES (sequelize-cli), no con sync().
    // sync() puede alterar/borrar columnas con datos reales en producción.
    // Ver backend/MIGRATIONS.md antes de tocar el schema. En bases nuevas:
    // npm run migrate

    app.listen(PORT, () => console.log(`KAROLGYM API corriendo en http://localhost:${PORT}`));
  } catch (err) {
    console.error("No se pudo iniciar el servidor:", err);
    process.exit(1);
  }
}

start();
