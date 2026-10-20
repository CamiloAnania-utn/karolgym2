// Configuracion para sequelize-cli (migraciones/seeders).
// No duplica la logica de conexion: reutiliza la instancia definida en ./database,
// que ya lee las mismas variables de entorno (.env) y aplica la misma logica de SSL/local.
require("dotenv").config();
const sequelize = require("./database");

const connection = {
  username: sequelize.config.username,
  password: sequelize.config.password,
  database: sequelize.config.database,
  host: sequelize.config.host,
  port: sequelize.config.port,
  dialect: sequelize.config.dialect || "postgres",
  logging: false,
  dialectOptions: sequelize.config.dialectOptions || {},
};

module.exports = {
  development: connection,
  production: connection,
  // sequelize-cli usa "test" como ambiente por defecto en algunos comandos;
  // apunta a la misma base que development para no tener sorpresas.
  test: connection,
};
