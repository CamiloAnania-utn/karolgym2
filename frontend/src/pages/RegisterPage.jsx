import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell from "../components/AuthShell";
import Icon from "../components/Icon";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const redirectTo = location.state?.from || "/cuenta";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Tu primer paso" title="Crear cuenta" subtitle="Se crea en segundos. Después podés explorar, elegir tu pack y guardar cada avance.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="register-name">Nombre</label>
          <input id="register-name" autoComplete="name" required className="input" placeholder="¿Cómo te llamás?" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="register-email">Email</label>
          <input id="register-email" type="email" autoComplete="email" required className="input" placeholder="tu@email.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="register-password">Contraseña</label>
          <input id="register-password" type="password" autoComplete="new-password" required minLength={6} className="input" placeholder="Mínimo 6 caracteres" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creando cuenta..." : <>Crear mi cuenta <Icon name="arrow-right" size={18} /></>}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-cream-muted">
        ¿Ya tenés cuenta? <Link to="/ingresar" state={{ from: redirectTo }} className="font-bold text-coral">Iniciá sesión</Link>
      </p>
    </AuthShell>
  );
}
