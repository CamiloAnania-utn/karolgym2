// Crea (o actualiza) una cuenta administradora sin borrar datos ni tocar el esquema.
// Uso: npm run create:admin -- --email=karol@ejemplo.com --password=secreta123 [--name=Karol]
// Tambien acepta las variables ADMIN_NAME, ADMIN_EMAIL y ADMIN_PASSWORD.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { sequelize, User, NotificationSetting } = require("../models");

function argValue(key) {
  const prefix = `--${key}=`;
  const withEquals = process.argv.find((arg) => arg.startsWith(prefix));
  if (withEquals) return withEquals.slice(prefix.length);
  const index = process.argv.indexOf(`--${key}`);
  if (index !== -1 && process.argv[index + 1] && !process.argv[index + 1].startsWith("--")) {
    return process.argv[index + 1];
  }
  return undefined;
}

async function main() {
  const name = (argValue("name") || process.env.ADMIN_NAME || "Karol").trim();
  const email = (argValue("email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = argValue("password") || process.env.ADMIN_PASSWORD || "";

  if (!email || !password) {
    console.error("Faltan datos. Uso: npm run create:admin -- --email=... --password=... [--name=Karol]");
    process.exit(1);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("El email no es válido.");
    process.exit(1);
  }
  if (password.length < 6 || password.length > 100) {
    console.error("La contraseña debe tener entre 6 y 100 caracteres.");
    process.exit(1);
  }

  await sequelize.authenticate();
  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ where: { email } });

  if (existing) {
    existing.name = name;
    existing.role = "admin";
    existing.passwordHash = passwordHash;
    await existing.save();
    await NotificationSetting.findOrCreate({ where: { userId: existing.id } });
    console.log(`Administradora actualizada: ${existing.email}`);
  } else {
    const user = await User.create({ name, email, passwordHash, role: "admin" });
    await NotificationSetting.findOrCreate({ where: { userId: user.id } });
    console.log(`Administradora creada: ${user.email}`);
  }
}

main()
  .catch((err) => {
    console.error("No se pudo crear la administradora:", err.message || err);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close().catch(() => {}));
