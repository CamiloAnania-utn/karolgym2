import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Icon from "../../components/Icon";
import { PROFILE_IMAGE, getPackImage } from "../../utils/images";

const SHORTCUTS = [
  { to: "/cuenta/calendario", icon: "calendar", label: "Calendario" },
  { to: "/cuenta/historial", icon: "chart", label: "Progreso" },
  { to: "/cuenta/caminatas", icon: "walk", label: "Caminatas" },
  { to: "/cuenta/checks", icon: "check", label: "Checks" },
];

export default function ProfilePage() {
  const { setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [notif, setNotif] = useState(null);
  const [saved, setSaved] = useState(false);
  const [activePacks, setActivePacks] = useState([]);
  const [summary, setSummary] = useState({ totalCompleted: 0, weekStreak: 0 });
  const [nextRoutine, setNextRoutine] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  async function changePassword(event) {
    event.preventDefault();
    if (passwordSaving) return;
    setPasswordMessage("");
    setPasswordError("");
    if (passwordForm.newPassword.length < 6) {
      setPasswordError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirm) {
      setPasswordError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setPasswordSaving(true);
    try {
      await api.put("/cuenta/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirm: "" });
      setPasswordMessage("Contraseña actualizada correctamente.");
    } catch (err) {
      setPasswordError(err.response?.data?.error || "No pudimos cambiar la contraseña.");
    } finally {
      setPasswordSaving(false);
    }
  }

  useEffect(() => {
    api.get("/cuenta/perfil").then((res) => {
      setProfile(res.data.user);
      setForm({ name: res.data.user.name, phone: res.data.user.phone || "" });
      setNotif(res.data.notificationSetting);
    }).catch(() => {});
    api.get("/cuenta/packs-activos").then((res) => setActivePacks(res.data.activePacks)).catch(() => {});
    api.get("/cuenta/progreso").then((res) => setSummary(res.data)).catch(() => {});
    api.get("/cuenta/siguiente-rutina").then((res) => setNextRoutine(res.data.routine)).catch(() => {});
  }, []);

  const week = useMemo(() => {
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return {
        label: new Intl.DateTimeFormat("es-AR", { weekday: "narrow" }).format(date).toUpperCase(),
        day: date.getDate(),
        today: date.toDateString() === today.toDateString(),
      };
    });
  }, []);

  async function saveProfile(event) {
    event.preventDefault();
    const res = await api.put("/cuenta/perfil", form);
    setProfile((current) => ({ ...current, ...res.data.user }));
    setUser((current) => ({ ...current, ...res.data.user }));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function saveNotif(field, value) {
    const previous = notif;
    const updated = { ...notif, [field]: value };
    setNotif(updated);
    try {
      await api.put("/cuenta/notificaciones", updated);
    } catch {
      setNotif(previous);
    }
  }

  const firstName = profile?.name?.split(" ")[0] || "Hola";

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-[28px] bg-[#F3DFCD] p-6 sm:p-8">
        <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-coral/10 blur-2xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Mi espacio</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">Hola {firstName} <span aria-hidden="true">👋</span></h1>
            <p className="detail-text mt-1 text-cream-muted">Hoy es un buen día para hacer algo por vos.</p>
          </div>
          <img src={profile?.avatarUrl || PROFILE_IMAGE} alt={profile?.name || "Tu perfil"} className="h-16 w-16 rounded-full border-4 border-white/70 object-cover shadow-sm sm:h-20 sm:w-20" />
        </div>
        <div className="relative mt-6 grid grid-cols-7 gap-1 sm:gap-2">
          {week.map((day, index) => (
            <div key={`${day.day}-${index}`} className={`flex flex-col items-center rounded-2xl py-2.5 ${day.today ? "bg-coral text-white shadow-sm" : "text-cream-muted"}`}>
              <span className="text-[9px] font-bold">{day.label}</span>
              <span className="mt-1 text-xs font-extrabold sm:text-sm">{day.day}</span>
            </div>
          ))}
        </div>
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold">Entrenamiento de hoy</h2>
          <Link to="/cuenta/calendario" className="text-xs font-bold text-coral">Ver calendario</Link>
        </div>
        {nextRoutine ? (
          <div className="card flex items-center gap-4 p-4 sm:p-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-coral/10 text-coral"><Icon name="play" size={23} /></span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-lg font-bold">{nextRoutine.title}</h3>
              <p className="mt-1 text-xs text-cream-muted">{nextRoutine.durationMinutes ? `${nextRoutine.durationMinutes} min · ` : ""}Tu próxima rutina sugerida</p>
            </div>
            <Link to={`/rutinas/${nextRoutine.id}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coral text-white" aria-label="Comenzar entrenamiento"><Icon name="arrow-right" size={18} /></Link>
          </div>
        ) : (
          <div className="card flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-bold">Tu próximo movimiento empieza acá</h3>
              <p className="mt-1 text-sm text-cream-muted">Explorá los packs o revisá tus rutinas disponibles.</p>
            </div>
            <Link to={activePacks.length ? "/cuenta/packs" : "/packs"} className="btn-primary shrink-0">{activePacks.length ? "Ver mis packs" : "Explorar packs"}</Link>
          </div>
        )}
      </section>

      <section className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Resumen de actividad">
        {[
          { value: activePacks.length, label: "Packs activos", icon: "pack", to: "/cuenta/packs" },
          { value: summary.totalCompleted, label: "Entrenamientos", icon: "check", to: "/cuenta/historial#historial" },
          { value: summary.weekStreak, label: "Semanas seguidas", icon: "flame", to: "/cuenta/historial#actividad" },
        ].map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            aria-label={`${stat.label}: ${stat.value}. Ver detalle`}
            className="card group p-3 text-center shadow-none transition-all hover:-translate-y-0.5 hover:border-coral/40 hover:shadow-soft sm:p-5"
          >
            <Icon name={stat.icon} size={18} className="mx-auto mb-2 text-coral" />
            <p className="font-display text-2xl font-extrabold sm:text-3xl">{stat.value}</p>
            <p className="mt-1 text-[10px] leading-tight text-cream-muted sm:text-xs">{stat.label}</p>
            <span className="mt-2 inline-flex items-center gap-0.5 text-[9px] font-bold text-coral sm:text-[10px]">
              Ver detalle <Icon name="chevron-right" size={11} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl font-extrabold">Tu semana, organizada</h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {SHORTCUTS.map((item) => (
            <Link key={item.to} to={item.to} className="card flex min-h-[92px] flex-col items-center justify-center p-2 text-center shadow-none transition hover:border-coral/30">
              <Icon name={item.icon} size={21} className="mb-2 text-coral" />
              <span className="text-[10px] font-bold sm:text-xs">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {activePacks.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">Mis packs</h2>
            <Link to="/cuenta/packs" className="text-xs font-bold text-coral">Ver todos</Link>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            {activePacks.map((userPack, index) => (
              <Link key={userPack.id} to={`/sub-packs/${userPack.subPack.id}`} className="card w-[190px] shrink-0 overflow-hidden shadow-none">
                <img src={getPackImage(userPack.subPack.pack, index)} alt="" className="h-24 w-full object-cover" loading="lazy" />
                <div className="p-3">
                  <p className="truncate font-display text-sm font-bold">{userPack.subPack.pack.name}</p>
                  <p className="mt-1 truncate text-[11px] text-cream-muted">{userPack.subPack.name}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <details className="card group overflow-hidden shadow-none">
        <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-display text-lg font-bold">
          <span className="flex items-center gap-3"><Icon name="settings" className="text-coral" /> Perfil y recordatorios</span>
          <Icon name="chevron-down" className="text-cream-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-8 border-t border-ink-line p-5 sm:p-6">
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="label" htmlFor="profile-name">Nombre</label>
              <input id="profile-name" className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="profile-phone">Teléfono</label>
              <input id="profile-phone" className="input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </div>
            <button type="submit" className="btn-primary">{saved ? "Guardado ✓" : "Guardar cambios"}</button>
          </form>
          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold">Cambiar contraseña</h3>
              <p className="mt-1 text-xs text-cream-muted">Si Karol te dio una contraseña temporal, podés reemplazarla por una tuya.</p>
            </div>
            <div>
              <label className="label" htmlFor="current-password">Contraseña actual</label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                className="input"
                value={passwordForm.currentPassword}
                onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="new-password">Nueva contraseña</label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={100}
                  className="input"
                  placeholder="Mínimo 6 caracteres"
                  value={passwordForm.newPassword}
                  onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })}
                />
              </div>
              <div>
                <label className="label" htmlFor="confirm-password">Repetir nueva contraseña</label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={100}
                  className="input"
                  placeholder="Otra vez la nueva"
                  value={passwordForm.confirm}
                  onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })}
                />
              </div>
            </div>
            {passwordError && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{passwordError}</p>}
            {passwordMessage && <p role="status" className="rounded-xl bg-moss/10 p-3 text-sm font-semibold text-moss">{passwordMessage}</p>}
            <button type="submit" disabled={passwordSaving} className="btn-secondary">
              {passwordSaving ? "Actualizando..." : "Actualizar contraseña"}
            </button>
          </form>
          {notif && (
            <div className="space-y-3">
              <h3 className="font-display text-base font-bold">Recordatorios</h3>
              {[
                ["nightBeforeReminder", "La noche anterior", "Mañana entrenás 💪"],
                ["sameDayReminder", "El mismo día", "Hoy toca entrenar 🧡"],
              ].map(([field, title, text]) => (
                <label key={field} className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-ink p-4">
                  <span><span className="block text-sm font-bold">{title}</span><span className="mt-1 block text-xs text-cream-muted">{text}</span></span>
                  <input type="checkbox" checked={notif[field]} onChange={(event) => saveNotif(field, event.target.checked)} className="h-5 w-5 accent-coral" />
                </label>
              ))}
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
