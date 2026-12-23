import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import Icon from "../../components/Icon";
import { PAYMENTS_ENABLED } from "../../config/flags";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [pendientes, setPendientes] = useState(null);

  useEffect(() => {
    api.get("/admin/estadisticas").then((res) => setStats(res.data));
    api.get("/admin/pendientes").then((res) => setPendientes(res.data));
  }, []);

  if (!stats) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <div className="card flex items-center gap-3 px-5 py-4 text-sm font-semibold text-cream-muted">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-coral" />
          Cargando estadísticas...
        </div>
      </div>
    );
  }

  const cards = [
    { label: "Usuarios", value: stats.totalUsers, icon: "users" },
    { label: "Compras confirmadas", value: stats.totalPurchasesConfirmed, icon: "bag", paymentsOnly: true },
    {
      label: "Ingresos totales",
      value: new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(stats.totalRevenue),
      icon: "chart",
      wide: true,
      paymentsOnly: true,
    },
    { label: "Favoritos guardados", value: stats.totalFavorites, icon: "heart" },
    { label: "Entrenamientos completados", value: stats.totalCompletedWorkouts, icon: "check" },
  ].filter((card) => PAYMENTS_ENABLED || !card.paymentsOnly);

  return (
    <div className="mx-auto w-full max-w-[1240px]">
      <header className="mb-7 flex items-center justify-between gap-5 sm:mb-9">
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-coral">
            <span className="h-px w-6 bg-coral" />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em]">Panel de administración</p>
          </div>
          <h1 className="font-display text-3xl font-extrabold leading-tight text-cream sm:text-4xl">Hola, Karol</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-cream-muted sm:text-base">
            Una mirada rápida a la actividad de KAROLGYM y a lo que necesita tu atención.
          </p>
        </div>
        <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-coral/10 text-coral sm:flex">
          <Icon name="sparkles" size={25} />
        </div>
      </header>

      <section aria-labelledby="resumen-title" className="mb-9 sm:mb-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="resumen-title" className="font-display text-xl font-bold text-cream sm:text-2xl">Resumen general</h2>
          <span className="hidden text-xs font-semibold text-cream-muted sm:inline">Actividad de la plataforma</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {cards.map((card) => (
            <article
              key={card.label}
              className={`card min-w-0 p-4 transition-shadow hover:shadow-soft sm:p-6 ${card.wide ? "col-span-2 sm:col-span-1" : ""}`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral/10 text-coral sm:h-11 sm:w-11 sm:rounded-2xl">
                <Icon name={card.icon} size={20} />
              </div>
              <p className="mt-4 break-words font-display text-2xl font-extrabold tracking-tight text-cream sm:mt-5 sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-cream-muted sm:text-sm">{card.label}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Pendientes: requieren acción manual (confirmar compra / responder solicitud) */}
      <section aria-labelledby="pendientes-title">
        <div className="mb-4">
          <h2 id="pendientes-title" className="font-display text-xl font-bold text-cream sm:text-2xl">Pendientes</h2>
          <p className="mt-1 text-sm text-cream-muted">Acciones que requieren revisión manual.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PAYMENTS_ENABLED && (
          <article className="card overflow-hidden">
            <div className="flex items-center justify-between gap-4 p-5 pb-4 sm:p-6 sm:pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral/10 text-coral">
                  <Icon name="bag" size={20} />
                </div>
                <h3 className="font-display text-base font-bold leading-snug text-cream sm:text-lg">Compras por confirmar</h3>
              </div>
              <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-coral px-2 text-sm font-extrabold text-white">
                {pendientes?.pendingPurchases?.length ?? 0}
              </span>
            </div>

            <div className="px-5 sm:px-6">
              {pendientes?.pendingPurchases?.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 border-t border-ink-line py-3 text-sm">
                  <span className="min-w-0 truncate text-cream/85" title={`${p.user?.name} · ${p.subPack?.name}`}>
                    {p.user?.name} · {p.subPack?.name}
                  </span>
                  <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-gold">${p.amount}</span>
                </div>
              ))}
              {!pendientes?.pendingPurchases?.length && (
                <div className="flex items-center gap-2 border-t border-ink-line py-4 text-sm text-cream-muted">
                  <Icon name="check" size={17} className="text-moss" />
                  No hay compras por confirmar.
                </div>
              )}
              {pendientes?.pendingPurchases?.length > 5 && (
                <p className="mt-1 text-xs font-semibold text-cream-muted">+{pendientes.pendingPurchases.length - 5} más</p>
              )}
            </div>

            <div className="px-5 pb-4 pt-2 sm:px-6 sm:pb-5">
              <Link to="/admin/compras" className="inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-bold text-coral transition-colors hover:text-coral-dim">
                Ver todas
                <Icon name="arrow-right" size={17} />
              </Link>
            </div>
          </article>
          )}

          <article className="card overflow-hidden">
            <div className="flex items-center justify-between gap-4 p-5 pb-4 sm:p-6 sm:pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral/10 text-coral">
                  <Icon name="clipboard" size={20} />
                </div>
                <h3 className="font-display text-base font-bold leading-snug text-cream sm:text-lg">Personalizados sin responder</h3>
              </div>
              <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-coral px-2 text-sm font-extrabold text-white">
                {pendientes?.pendingPersonalizedRequests?.length ?? 0}
              </span>
            </div>

            <div className="px-5 sm:px-6">
              {pendientes?.pendingPersonalizedRequests?.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 border-t border-ink-line py-3 text-sm">
                  <span className="min-w-0 truncate text-cream/85">{r.user?.name}</span>
                  <p className="shrink-0 text-xs font-medium text-cream-muted">{new Date(r.createdAt).toLocaleDateString("es-AR")}</p>
                </div>
              ))}
              {!pendientes?.pendingPersonalizedRequests?.length && (
                <div className="flex items-center gap-2 border-t border-ink-line py-4 text-sm text-cream-muted">
                  <Icon name="check" size={17} className="text-moss" />
                  No hay solicitudes sin responder.
                </div>
              )}
              {pendientes?.pendingPersonalizedRequests?.length > 5 && (
                <p className="mt-1 text-xs font-semibold text-cream-muted">+{pendientes.pendingPersonalizedRequests.length - 5} más</p>
              )}
            </div>

            <div className="px-5 pb-4 pt-2 sm:px-6 sm:pb-5">
              <Link to="/admin/personalizados" className="inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-bold text-coral transition-colors hover:text-coral-dim">
                Ver todos
                <Icon name="arrow-right" size={17} />
              </Link>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
