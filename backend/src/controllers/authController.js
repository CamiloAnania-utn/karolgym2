const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sequelize, User, NotificationSetting } = require("../models");
const flags = require("../config/flags");

// Lock de Postgres para que dos requests simultaneos no creen dos administradoras.
const SETUP_LOCK_KEY = 728193;

function withStatus(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d",
  });
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
  };
}

exports.register = async (req, res) => {
  // App cerrada: el registro publico queda deshabilitado salvo que se active el flag.
  if (!flags.registrationOpen) {
    return res.status(403).json({ error: "El registro está cerrado. Pedile a Karol que te cree la cuenta." });
  }
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Nombre, email y contraseña son obligatorios" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    }

    const existing = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: "Ese email ya tiene una cuenta" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash });
    await NotificationSetting.create({ userId: user.id });

    const token = signToken(user);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    res.status(500).json({ error: "No se pudo crear la cuenta", detail: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email y contraseña son obligatorios" });

    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user) return res.status(401).json({ error: "Email o contraseña incorrectos" });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Email o contraseña incorrectos" });

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    res.status(500).json({ error: "No se pudo iniciar sesion", detail: err.message });
  }
};

exports.me = async (req, res) => {
  res.json({ user: toPublicUser(req.user) });
};

// Alta inicial: la app arranca sin usuarios y la primera cuenta que se crea es la admin.
exports.setupStatus = async (req, res) => {
  const count = await User.count();
  res.json({ needsSetup: count === 0 });
};

exports.setupAdmin = async (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanName || cleanName.length > 120) throw withStatus("Ingresá un nombre válido", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
    throw withStatus("Ingresá un email válido", 400);
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 100) {
    throw withStatus("La contraseña debe tener entre 6 y 100 caracteres", 400);
  }

  const user = await sequelize.transaction(async (transaction) => {
    await sequelize.query("SELECT pg_advisory_xact_lock(:key)", {
      replacements: { key: SETUP_LOCK_KEY },
      transaction,
    });
    const count = await User.count({ transaction });
    if (count > 0) throw withStatus("La cuenta de administradora ya fue creada", 403);

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create(
      { name: cleanName, email: cleanEmail, passwordHash, role: "admin" },
      { transaction }
    );
    await NotificationSetting.create({ userId: created.id }, { transaction });
    return created;
  });

  res.status(201).json({ token: signToken(user), user: toPublicUser(user) });
};
