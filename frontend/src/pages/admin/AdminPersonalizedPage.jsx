import { useEffect, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import AssignPackDialog from "../../components/admin/AssignPackDialog";

const STATUS_LABEL = { pendiente: "Pendiente", aprobado: "Aprobado", rechazado: "Rechazado", activo: "Activo" };

export default function AdminPersonalizedPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [assigning, setAssigning] = useState(null);

  async function refresh() {
    try {
      const res = await api.get("/admin/personalizados");
      setRequests(res.data.requests || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos cargar las solicitudes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function setStatus(id, status) {
    setActionError("");
    try {
      await api.put(`/admin/personalizados/${id}`, { status });
      await refresh();
    } catch (err) {
      setActionError(err.response?.data?.error || "No pudimos actualizar la solicitud.");
    }
  }

  return (
    <div>
      <h1 className="font-display font-extrabold text-3xl mb-6">Solicitudes de plan personalizado</h1>

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}
      {actionError && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{actionError}</p>}
      {loading && <p className="text-cream-muted">Cargando solicitudes…</p>}

      <div className="space-y-4">
        {!loading && requests.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <p className="font-semibold">{r.user?.name} <span className="text-cream-muted font-normal">· {r.user?.email}</span></p>
                <p className="text-xs text-cream-muted mt-0.5">{new Date(r.createdAt).toLocaleDateString("es-AR")}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="badge border-cream/20 text-cream-muted">{STATUS_LABEL[r.status] || r.status}</span>
                {(r.status === "aprobado" || r.status === "activo") && r.user && (
                  <button
                    type="button"
                    onClick={() => setAssigning({ client: r.user, requestId: r.id })}
                    className="btn-secondary !min-h-0 !px-4 !py-2 text-xs"
                  >
                    <Icon name={r.status === "activo" ? "settings" : "plus"} size={14} />
                    {r.status === "activo" ? "Administrar plan personalizado" : "Asignar rutina personalizada"}
                  </button>
                )}
              </div>
            </div>

            <dl className="grid sm:grid-cols-2 gap-3 mt-4 text-sm">
              <div><dt className="text-cream-muted text-xs uppercase">Objetivo</dt><dd>{r.formData?.objetivo}</dd></div>
              <div><dt className="text-cream-muted text-xs uppercase">Nivel</dt><dd>{r.formData?.nivel}</dd></div>
              <div><dt className="text-cream-muted text-xs uppercase">Días disponibles</dt><dd>{r.formData?.diasDisponibles}</dd></div>
              <div><dt className="text-cream-muted text-xs uppercase">Lesiones</dt><dd>{r.formData?.lesiones || "—"}</dd></div>
            </dl>
            {r.formData?.comentarios && <p className="text-sm text-cream-muted mt-3">{r.formData.comentarios}</p>}

            {r.status === "pendiente" && (
              <div className="flex gap-2 mt-4">
                <button onClick={() => setStatus(r.id, "aprobado")} className="btn-secondary !px-4 !py-2 text-sm">Aprobar</button>
                <button onClick={() => setStatus(r.id, "rechazado")} className="btn-ghost !px-4 !py-2 text-sm text-coral">Rechazar</button>
              </div>
            )}
          </div>
        ))}
        {!loading && !error && requests.length === 0 && <p className="text-cream-muted">No hay solicitudes todavía.</p>}
      </div>

      {assigning && (
        <AssignPackDialog
          client={assigning.client}
          requestId={assigning.requestId}
          onClose={() => setAssigning(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}
