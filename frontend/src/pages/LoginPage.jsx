import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";
import Icon from "../components/Icon";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const redirectTo = location.state?.from || null;

  useEffect(() => {
    api
      .get("/auth/setup-status")
      .then((res) => setNeedsSetup(Boolean(res.data.needsSetup)))
      .catch(() => {});
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const loggedUser = await login(form.email, form.password);
      const target = redirectTo || (loggedUser.role === "admin" ? "/admin" : "/cuenta");
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Qué bueno verte de nuevo"
      title="Iniciar sesión"
      subtitle="Entrá a tu espacio para seguir entrenando y ver todo lo que avanzaste."
    >
      {needsSetup && (
        <div className="mb-5 rounded-2xl border border-coral/30 bg-coral/10 p-4">
          <p className="text-sm font-bold text-cream">La app todavía no tiene usuarias.</p>
          <p className="mt-1 text-xs leading-relaxed text-cream-muted">Creá la cuenta de administradora para empezar a publicar rutinas y agregar clientas.</p>
          <Link to="/setup-admin" className="btn-primary mt-3 w-full !py-2.5 text-sm">
            Crear cuenta de administradora <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="login-email">Email</label>
          <input id="login-email" type="email" autoComplete="email" required className="input" placeholder="tu@email.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="login-password">Contraseña</label>
          <input id="login-password" type="password" autoComplete="current-password" required className="input" placeholder="Tu contraseña" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Ingresando..." : <>Ingresar <Icon name="arrow-right" size={18} /></>}
        </button>
      </form>
      <p className="mt-6 text-center text-xs leading-relaxed text-cream-muted">
        Las cuentas de clientas las crea Karol desde el panel de administración.
      </p>
    </AuthShell>
  );
}
