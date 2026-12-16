import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
  const redirectTo = location.state?.from || "/cuenta";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Qué bueno verte de nuevo" title="Iniciar sesión" subtitle="Entrá a tu espacio para seguir entrenando y ver todo lo que avanzaste.">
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
      <p className="mt-6 text-center text-sm text-cream-muted">
        ¿Todavía no tenés cuenta? <Link to="/crear-cuenta" state={{ from: redirectTo }} className="font-bold text-coral">Creala acá</Link>
      </p>
    </AuthShell>
  );
}
