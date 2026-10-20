import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [pendientes, setPendientes] = useState(null);

  useEffect(() => {
    api.get("/admin/estadisticas").then((res) => setStats(res.data));
    api.get("/admin/pendientes").then((res) => setPendientes(res.data));
  }, []);

  if (!stats) return <p className="text-cream-muted">Cargando...</p>;

  const cards = [
    ["Usuarios", stats.totalUsers],
    ["Compras confirmadas", stats.totalPurchasesConfirmed],
    ["Ingresos totales", new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(stats.totalRevenue)],
    ["Favoritos guardados", stats.totalFavorites],
    ["Entrenamientos completados", stats.totalCompletedWorkouts],
  ];

  return (
    <div>
      <h1 className="font-display font-extrabold text-3xl mb-8">Estadísticas</h1>

      {/* Pendientes: requieren acción manual (confirmar compra / responder solicitud) */}
      <section className="mb-8">
        <h2 className="font-display font-bold text-xl mb-4">Pendientes</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-display font-bold">Compras por confirmar</p>
              <span className="badge border-coral/40 text-coral">{pendientes?.pendingPurchases?.length ?? 0}</span>
            </div>
            {pendientes?.pendingPurchases?.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-t border-ink-line text-sm">
                <span>{p.user?.name} · {p.subPack?.name}</span>
                <span className="text-cream-muted text-xs">${p.amount}</span>
              </div>
            ))}
            {pendientes?.pendingPurchases?.length > 5 && (
              <p className="text-xs text-cream-muted mt-2">+{pendientes.pendingPurchases.length - 5} más</p>
            )}
            <Link to="/admin/compras" className="btn-ghost !px-0 !py-1 text-sm mt-3">Ver todas →</Link>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="font-display font-bold">Personalizados sin responder</p>
              <span className="badge border-coral/40 text-coral">{pendientes?.pendingPersonalizedRequests?.length ?? 0}</span>
            </div>
            {pendientes?.pendingPersonalizedRequests?.slice(0, 5).map((r) => (
              <div key={r.id} className="py-2 border-t border-ink-line text-sm">
                <span>{r.user?.name}</span>
                <p className="text-xs text-cream-muted">{new Date(r.createdAt).toLocaleDateString("es-AR")}</p>
              </div>
            ))}
            {pendientes?.pendingPersonalizedRequests?.length > 5 && (
              <p className="text-xs text-cream-muted mt-2">+{pendientes.pendingPersonalizedRequests.length - 5} más</p>
            )}
            <Link to="/admin/personalizados" className="btn-ghost !px-0 !py-1 text-sm mt-3">Ver todos →</Link>
          </div>
        </div>
      </section>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(([label, value]) => (
          <div key={label} className="card p-6">
            <p className="font-display font-bold text-3xl text-coral">{value}</p>
            <p className="text-sm text-cream-muted mt-1">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
