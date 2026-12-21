import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import Icon from "../../components/Icon";
import PageLoader from "../../components/PageLoader";

const STATUS_LABEL = { pendiente: "Pendiente", confirmado: "Confirmado", rechazado: "Rechazado" };
const STATUS_STYLE = {
  pendiente: "border-gold/40 text-gold",
  confirmado: "border-moss/40 text-moss",
  rechazado: "border-coral/40 text-coral",
};

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

function formatDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleString("es-AR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function MyPurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/compras/mias")
      .then((res) => setPurchases(res.data.purchases))
      .catch((err) => setError(err.response?.data?.error || "No pudimos cargar tus compras."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <header className="mb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Tus pagos y packs</p>
        <h1 className="mt-1 page-title">Mis compras</h1>
        <p className="mt-2 text-sm text-cream-muted">Seguí el estado de tus compras y los avisos de transferencia.</p>
      </header>

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

      {loading ? (
        <PageLoader label="Cargando compras…" />
      ) : purchases.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="icon-chip mx-auto mb-4"><Icon name="bag" /></span>
          <p className="font-display text-lg font-bold">Todavía no hiciste compras</p>
          <p className="mt-2 text-sm text-cream-muted">Cuando elijas un pack, vas a poder seguirlo desde acá.</p>
          <Link to="/packs" className="btn-primary mt-5">Explorar packs</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {purchases.map((purchase) => {
            const sentAt = formatDate(purchase.transferSentAt);
            const confirmedAt = formatDate(purchase.confirmedAt);
            return (
              <article key={purchase.id} className="card p-4 sm:p-5 shadow-none">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">{purchase.subPack?.pack?.name || "Pack"}</p>
                    <h2 className="mt-0.5 font-display text-lg font-bold">{purchase.subPack?.name || "Versión"}</h2>
                  </div>
                  <span className={`badge shrink-0 ${STATUS_STYLE[purchase.status] || "border-ink-line text-cream-muted"}`}>
                    {STATUS_LABEL[purchase.status] || purchase.status}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div className="rounded-2xl bg-ink p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Monto</dt>
                    <dd className="mt-1 font-display text-base font-bold text-gold">{currency.format(Number(purchase.amount))}</dd>
                    {purchase.coupon?.code && (
                      <dd className="mt-0.5 text-[10px] text-moss">Con cupón {purchase.coupon.code}</dd>
                    )}
                  </div>
                  <div className="rounded-2xl bg-ink p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Método</dt>
                    <dd className="mt-1 text-sm font-semibold">{purchase.paymentMethod === "mercado_pago" ? "Mercado Pago" : "Transferencia"}</dd>
                    <dd className="mt-0.5 text-[10px] text-cream-muted">Compra: {formatDate(purchase.createdAt)}</dd>
                  </div>
                  <div className="col-span-2 rounded-2xl bg-ink p-3 sm:col-span-1">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Seguimiento</dt>
                    {purchase.coupon?.code && <dd className="mt-1 text-xs text-cream-muted">Cupón: <strong className="font-mono text-cream">{purchase.coupon.code}</strong></dd>}
                    {purchase.status === "pendiente" && sentAt && <dd className="mt-1 text-xs text-moss">Aviso de transferencia: {sentAt}</dd>}
                    {purchase.status === "pendiente" && !sentAt && purchase.paymentMethod === "transferencia" && (
                      <dd className="mt-1 text-xs text-gold">Falta avisar la transferencia</dd>
                    )}
                    {purchase.status === "confirmado" && <dd className="mt-1 text-xs text-moss">{confirmedAt ? `Confirmada: ${confirmedAt}` : "Pago confirmado"}</dd>}
                    {purchase.status === "rechazado" && <dd className="mt-1 text-xs text-coral">Pago rechazado</dd>}
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {purchase.subPackId && (
                    <Link to={`/sub-packs/${purchase.subPackId}`} className="btn-secondary !py-2 !px-4 text-xs">Ver pack</Link>
                  )}
                  {purchase.transferProofUrl && (
                    <a href={purchase.transferProofUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-coral underline-offset-2 hover:underline">
                      Ver comprobante enviado
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
