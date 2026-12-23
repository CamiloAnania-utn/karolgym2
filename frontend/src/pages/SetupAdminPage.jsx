import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";

export default function SetupAdminPage() {
  const { setupAdmin } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get("/auth/setup-status")
      .then((res) => setNeedsSetup(Boolean(res.data.needsSetup)))
      .catch(() => setError("No pudimos verificar el estado de la app."))
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      await setupAdmin(form.name, form.email, form.password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo crear la cuenta de administradora");
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="section py-20">
        <PageLoader label="Verificando la app..." />
      </div>
    );
  }
  if (!needsSetup) return <Navigate to="/ingresar" replace />;

  return (
    <AuthShell
      eyebrow="Primer paso"
      title="Crear administradora"
      subtitle="La app todavía no tiene usuarias. Esta primera cuenta es la de Karol y desde el panel va a poder crear las cuentas de sus clientas."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="setup-name">Nombre</label>
          <input
            id="setup-name"
            autoComplete="name"
            required
            className="input"
            placeholder="Karol"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="setup-email">Email</label>
          <input
            id="setup-email"
            type="email"
            autoComplete="email"
            required
            className="input"
            placeholder="tu@email.com"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="setup-password">Contraseña</label>
          <input
            id="setup-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className="input"
            placeholder="Mínimo 6 caracteres"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </div>
        <div>
          <label className="label" htmlFor="setup-confirm">Repetir contraseña</label>
          <input
            id="setup-confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className="input"
            placeholder="Otra vez la contraseña"
            value={form.confirm}
            onChange={(event) => setForm({ ...form, confirm: event.target.value })}
          />
        </div>
        {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creando..." : <>Crear administradora <Icon name="arrow-right" size={18} /></>}
        </button>
      </form>
    </AuthShell>
  );
}
