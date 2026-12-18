import { useEffect, useState } from "react";
import api from "../../api/client";

const STATUS_LABEL = { pendiente: "Pendiente", confirmado: "Confirmado", rechazado: "Rechazado" };
const STATUS_COLOR = { pendiente: "text-gold border-gold/40", confirmado: "text-moss border-moss/40", rechazado: "text-coral border-coral/40" };

export default function AdminPurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [filter, setFilter] = useState("pendiente");
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState(null);

  async function refresh() {
    setError("");
    try {
      const res = await api.get("/admin/compras", { params: filter ? { status: filter } : {} });
      setPurchases(res.data.purchases);
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos cargar las compras.");
    }
  }

  useEffect(() => {
    refresh();
  }, [filter]);

  async function confirm_(id) {
    setWorkingId(id);
    setError("");
    try {
      await api.post(`/admin/compras/${id}/confirmar`);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo confirmar la compra.");
    } finally {
      setWorkingId(null);
    }
  }

  async function reject(id) {
    if (!window.confirm("¿Rechazar esta compra?")) return;
    setWorkingId(id);
    setError("");
    try {
      await api.post(`/admin/compras/${id}/rechazar`);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo rechazar la compra.");
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div>
      <h1 className="font-display font-extrabold text-3xl mb-6">Compras</h1>

      <div className="flex gap-2 mb-6 flex-wrap">
        {["pendiente", "confirmado", "rechazado", ""].map((s) => (
          <button
            key={s || "todas"}
            onClick={() => setFilter(s)}
            className={`badge border-cream/20 ${filter === s ? "bg-coral text-ink border-coral" : "text-cream-muted"}`}
          >
            {s ? STATUS_LABEL[s] : "Todas"}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

      <div className="space-y-3">
        {purchases.map((p) => (
          <div key={p.id} className="card p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <p className="font-semibold">{p.user?.name} <span className="text-cream-muted font-normal">· {p.user?.email}</span></p>
              <p className="text-sm text-cream-muted mt-0.5">
                {p.subPack?.name} · ${Number(p.amount).toLocaleString("es-AR")} · {p.paymentMethod === "mercado_pago" ? "Mercado Pago" : "Transferencia"}
                {p.coupon?.code ? ` · Cupón ${p.coupon.code}` : ""}
              </p>
              <p className="text-xs text-cream-muted mt-1">
                Compra: {new Date(p.createdAt).toLocaleString("es-AR")}
              </p>
              {p.transferSentAt && (
                <p className="text-xs font-semibold text-moss mt-0.5">
                  Avisó transferencia: {new Date(p.transferSentAt).toLocaleString("es-AR")}
                </p>
              )}
              {p.transferProofUrl && (
                <a href={p.transferProofUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-coral hover:underline">
                  Ver comprobante
                </a>
              )}
              {p.paymentMethod === "transferencia" && p.status === "pendiente" && !p.transferSentAt && (
                <p className="text-xs text-gold mt-0.5">Todavía no avisó la transferencia desde la app.</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className={`badge ${STATUS_COLOR[p.status]}`}>{STATUS_LABEL[p.status]}</span>
              {p.status === "pendiente" && (
                <>
                  <button onClick={() => confirm_(p.id)} disabled={workingId === p.id} className="btn-secondary !px-3 !py-1.5 text-xs">Confirmar</button>
                  <button onClick={() => reject(p.id)} disabled={workingId === p.id} className="btn-ghost !px-3 !py-1.5 text-xs text-coral">Rechazar</button>
                </>
              )}
            </div>
          </div>
        ))}
        {purchases.length === 0 && <p className="text-cream-muted">No hay compras en este estado.</p>}
      </div>
    </div>
  );
}
