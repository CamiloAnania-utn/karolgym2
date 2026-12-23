// Flags de negocio para el MVP. Se leen de variables de entorno para poder
// prender/apagar funciones sin tocar codigo.
function envFlag(name, defaultValue = false) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return defaultValue;
  return ["true", "1", "yes", "si"].includes(String(raw).trim().toLowerCase());
}

module.exports = {
  // MVP sin pagos: el checkout muestra el texto para coordinar con Karol.
  get paymentsEnabled() {
    return envFlag("PAYMENTS_ENABLED", false);
  },
  // App cerrada: solo Karol crea cuentas desde el panel.
  get registrationOpen() {
    return envFlag("REGISTRATION_OPEN", false);
  },
};
