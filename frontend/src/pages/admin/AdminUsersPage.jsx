import { useEffect, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import AssignPackDialog from "../../components/admin/AssignPackDialog";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [packs, setPacks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", phone: "", password: "" });
  const [createPackId, setCreatePackId] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState(null);

  useEffect(() => {
    Promise.all([api.get("/admin/usuarios"), api.get("/admin/packs")])
      .then(([usersRes, packsRes]) => {
        setUsers(usersRes.data.users);
        setPacks((packsRes.data.packs || []).filter((pack) => !pack.isPersonalized));
      })
      .catch(() => setError("No pudimos cargar usuarias y packs."));
  }, []);

  async function handleCreateUser(event) {
    event.preventDefault();
    if (creating) return;
    setCreateError("");
    setCreatedCredentials(null);
    if (newUser.password.length < 6) {
      setCreateError("La contraseña temporal debe tener al menos 6 caracteres.");
      return;
    }
    setCreating(true);
    try {
      const res = await api.post("/admin/usuarios", {
        name: newUser.name.trim(),
        email: newUser.email.trim(),
        phone: newUser.phone.trim() || undefined,
        password: newUser.password,
      });
      const created = res.data.user;
      let packAssigned = false;
      if (createPackId) {
        try {
          await api.post("/admin/usuarios/toggle-pack", { userId: created.id, subPackId: createPackId, active: true });
          packAssigned = true;
        } catch {
          // La cuenta ya quedó creada; Karol puede asignar el pack desde el detalle.
        }
      }
      const usersRes = await api.get("/admin/usuarios");
      setUsers(usersRes.data.users);
      setCreatedCredentials({ name: created.name, email: created.email, password: newUser.password, packAssigned, packRequested: Boolean(createPackId) });
      setNewUser({ name: "", email: "", phone: "", password: "" });
      setCreatePackId("");
      setShowCreate(false);
      setMessage("Clienta creada correctamente. Compartile el email y la contraseña temporal.");
    } catch (err) {
      setCreateError(err.response?.data?.error || "No pudimos crear la cuenta. Revisá los datos.");
    } finally {
      setCreating(false);
    }
  }

  async function loadDetail(userId) {
    const res = await api.get(`/admin/usuarios/${userId}`);
    setDetail(res.data);
  }

  async function openUser(user) {
    setSelected(user);
    setDetail(null);
    setDetailLoading(true);
    setAssignTarget(null);
    setMessage("");
    setError("");
    try {
      await loadDetail(user.id);
    } catch {
      setError("No pudimos cargar el detalle de la usuaria.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function setPackActive(active, targetSubPackId) {
    if (!selected || !targetSubPackId || saving) return;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await api.post("/admin/usuarios/toggle-pack", { userId: selected.id, subPackId: targetSubPackId, active });
      await loadDetail(selected.id);
      setMessage(active ? "Pack asignado correctamente." : "Pack desactivado correctamente.");
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos actualizar el pack.");
    } finally {
      setSaving(false);
    }
  }

  const personalizedPlan = detail?.personalizedPack || null;
  const personalizedRoutines = personalizedPlan?.subPacks?.[0]?.routines || [];

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Comunidad KAROLGYM</p>
          <h1 className="mt-1 font-display text-4xl">Usuarios / alumnos</h1>
          <p className="mt-2 text-sm text-cream-muted">Creá cuentas para tus clientas y asignales packs sin necesidad de una compra.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate((current) => !current);
            setCreateError("");
          }}
          className="btn-primary shrink-0"
        >
          <Icon name={showCreate ? "chevron-down" : "plus"} size={18} /> Nueva clienta
        </button>
      </header>

      {showCreate && (
        <form onSubmit={handleCreateUser} className="card animate-slide-up mb-6 space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-xl font-extrabold">Crear cuenta de clienta</h2>
            <p className="mt-1 text-xs leading-relaxed text-cream-muted">
              Elegí una contraseña temporal y compartísela por tu medio habitual. La clienta puede cambiarla cuando entre a su perfil.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="new-user-name">Nombre</label>
              <input
                id="new-user-name"
                required
                maxLength={120}
                className="input"
                placeholder="Nombre y apellido"
                value={newUser.name}
                onChange={(event) => setNewUser({ ...newUser, name: event.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-user-email">Email</label>
              <input
                id="new-user-email"
                type="email"
                required
                autoComplete="off"
                className="input"
                placeholder="clienta@email.com"
                value={newUser.email}
                onChange={(event) => setNewUser({ ...newUser, email: event.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-user-phone">Teléfono (opcional)</label>
              <input
                id="new-user-phone"
                maxLength={40}
                className="input"
                placeholder="Ej: 11 5555 5555"
                value={newUser.phone}
                onChange={(event) => setNewUser({ ...newUser, phone: event.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="new-user-password">Contraseña temporal</label>
              <input
                id="new-user-password"
                required
                minLength={6}
                maxLength={100}
                autoComplete="new-password"
                className="input"
                placeholder="Mínimo 6 caracteres"
                value={newUser.password}
                onChange={(event) => setNewUser({ ...newUser, password: event.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="new-user-pack">Asignar pack (opcional)</label>
            <select
              id="new-user-pack"
              className="input"
              value={createPackId}
              onChange={(event) => setCreatePackId(event.target.value)}
            >
              <option value="">Sin pack por ahora</option>
              {packs.map((pack) => (
                <optgroup key={pack.id} label={pack.name}>
                  {pack.subPacks?.map((subPack) => (
                    <option key={subPack.id} value={subPack.id}>{subPack.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          {createError && <p role="alert" className="rounded-2xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{createError}</p>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? "Creando..." : "Crear clienta"}
            </button>
            <button type="button" onClick={() => setShowCreate(false)} disabled={creating} className="btn-secondary">Cancelar</button>
          </div>
        </form>
      )}

      {createdCredentials && (
        <div className="card mb-6 border-moss/40 bg-moss/5 p-5 sm:p-6">
          <p className="font-display text-lg font-extrabold text-moss">Cuenta creada: {createdCredentials.name}</p>
          <p className="mt-1 text-xs text-cream-muted">Guardá o compartí estos datos ahora; la contraseña no se puede volver a ver.</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <dt className="font-bold text-cream-muted">Email:</dt>
              <dd className="break-all font-mono text-cream">{createdCredentials.email}</dd>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <dt className="font-bold text-cream-muted">Contraseña temporal:</dt>
              <dd className="break-all font-mono text-cream">{createdCredentials.password}</dd>
            </div>
          </dl>
          {createdCredentials.packRequested && !createdCredentials.packAssigned && (
            <p className="mt-3 text-xs font-semibold text-coral-dim">La cuenta se creó, pero no se pudo asignar el pack. Asignalo desde el detalle de la clienta.</p>
          )}
          <button type="button" onClick={() => setCreatedCredentials(null)} className="btn-secondary mt-4 !min-h-9 !py-2 text-xs">Ocultar datos</button>
        </div>
      )}

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-2xl bg-moss/10 p-4 text-sm font-semibold text-moss">{message}</p>}

      <div className="gap-8 lg:grid lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-2">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => openUser(user)}
              className={`card flex w-full items-center justify-between gap-3 p-4 text-left transition-colors ${selected?.id === user.id ? "border-coral/60 bg-coral/5" : ""}`}
            >
              <span className="min-w-0">
                <span className="block truncate font-subtitle text-sm font-bold">{user.name}</span>
                <span className="mt-1 block truncate text-xs text-cream-muted">{user.email}</span>
              </span>
              {user.role === "admin" ? <span className="badge border-ink-line text-cream-muted">Admin</span> : <Icon name="chevron-right" size={17} className="shrink-0 text-cream-muted" />}
            </button>
          ))}
        </div>

        <div className="mt-6 lg:mt-0">
          {!selected && <div className="card p-8 text-center text-sm text-cream-muted">Elegí una usuaria para ver su detalle y asignarle packs.</div>}
          {detailLoading && <div className="card p-8 text-center text-sm text-cream-muted">Cargando detalle…</div>}
          {selected && detail && !detailLoading && (
            <div className="card space-y-6 p-5 sm:p-6">
              <div>
                <h2 className="font-display text-3xl">{detail.user.name}</h2>
                <p className="mt-1 break-words text-sm text-cream-muted">{detail.user.email}{detail.user.phone ? ` · ${detail.user.phone}` : ""}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-ink-raised p-4">
                  <p className="font-display text-3xl text-coral">{detail.activePacks.length}</p>
                  <p className="text-xs text-cream-muted">packs activos</p>
                </div>
                <div className="rounded-2xl bg-ink-raised p-4">
                  <p className="font-display text-3xl text-coral">{detail.completedWorkoutsCount}</p>
                  <p className="text-xs text-cream-muted">entrenamientos completados</p>
                </div>
              </div>

              {detail.user.role !== "admin" && (
                <section className="rounded-2xl bg-coral/5 p-4">
                  <p className="label !mb-0">Asignar un pack</p>
                  <p className="mt-1 text-xs leading-relaxed text-cream-muted">
                    Elegí un pack existente o creá un plan personalizado privado para {detail.user.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAssignTarget({ client: detail.user, requestId: null, initialView: "choice" })}
                    className="btn-primary mt-3 !py-2 text-sm"
                  >
                    <Icon name="plus" size={17} /> Asignar pack
                  </button>
                </section>
              )}

              {personalizedPlan && (
                <section className="rounded-2xl border border-ink-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-subtitle text-sm font-bold">Plan personalizado</p>
                      <p className="mt-1 text-xs text-cream-muted">
                        {personalizedPlan.name} · {personalizedRoutines.length} {personalizedRoutines.length === 1 ? "rutina" : "rutinas"}
                        {" · "}{personalizedRoutines.filter((routine) => routine.isActive !== false).length} activas
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssignTarget({ client: detail.user, requestId: null, initialView: "plan" })}
                      className="btn-secondary !min-h-0 !px-4 !py-2 text-xs"
                    >
                      <Icon name="settings" size={14} /> Administrar rutinas
                    </button>
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-2 font-subtitle text-sm font-bold">Packs activos</h3>
                {detail.activePacks.length === 0 && <p className="text-sm text-cream-muted">Ninguno todavía.</p>}
                {detail.activePacks.map((activePack) => {
                  const isPersonalizedPack = !!activePack.subPack?.pack?.isPersonalized;
                  return (
                    <div key={activePack.id} className="flex items-center justify-between gap-3 border-b border-ink-line py-3 last:border-0">
                      <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold">
                        <span className="truncate">
                          {isPersonalizedPack ? activePack.subPack?.pack?.name : activePack.subPack?.name}
                        </span>
                        {isPersonalizedPack && <span className="badge border-coral/30 bg-coral/10 text-coral">Personalizado</span>}
                      </span>
                      <button onClick={() => setPackActive(false, activePack.subPackId)} disabled={saving} className="shrink-0 rounded-full border border-coral/20 px-3 py-1.5 text-xs font-bold text-coral hover:bg-coral/5">Desactivar</button>
                    </div>
                  );
                })}
              </section>

              {detail.personalizedRequests.length > 0 && (
                <section>
                  <h3 className="mb-2 font-subtitle text-sm font-bold">Solicitudes de plan personalizado</h3>
                  {detail.personalizedRequests.map((request) => (
                    <div key={request.id} className="border-b border-ink-line py-3 text-sm last:border-0">
                      <span className="badge mr-2 border-ink-line text-cream-muted">{request.status}</span>
                      {request.formData?.objetivo}
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      {assignTarget && (
        <AssignPackDialog
          client={assignTarget.client}
          requestId={assignTarget.requestId}
          initialView={assignTarget.initialView}
          onClose={() => setAssignTarget(null)}
          onChanged={async () => {
            if (!selected?.id) return;
            try {
              await loadDetail(selected.id);
            } catch (err) {
              setError(err.response?.data?.error || "No pudimos actualizar el detalle de la clienta.");
            }
          }}
        />
      )}
    </div>
  );
}
