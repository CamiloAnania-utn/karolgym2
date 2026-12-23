import { NavLink, Outlet } from "react-router-dom";
import Icon from "../components/Icon";
import { PAYMENTS_ENABLED } from "../config/flags";

const LINKS = [
  { to: "/cuenta", label: "Mi espacio", icon: "home", end: true },
  { to: "/cuenta/packs", label: "Mis packs", icon: "pack" },
  { to: "/cuenta/compras", label: "Mis compras", icon: "bag", paymentsOnly: true },
  { to: "/cuenta/calendario", label: "Calendario", icon: "calendar" },
  { to: "/cuenta/favoritos", label: "Favoritos", icon: "heart" },
  { to: "/cuenta/historial", label: "Progreso", icon: "chart" },
  { to: "/cuenta/caminatas", label: "Caminatas", icon: "walk" },
  { to: "/cuenta/checks", label: "Checks", icon: "check" },
];

const VISIBLE_LINKS = LINKS.filter((link) => PAYMENTS_ENABLED || !link.paymentsOnly);

export default function AccountLayout() {
  return (
    <div className="section py-6 sm:py-8 lg:py-10">
      <div className="lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="mb-7 lg:mb-0">
          <div className="mb-5 hidden px-3 lg:block">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Tu recorrido</p>
            <h1 className="mt-1 font-display text-2xl font-extrabold">Mi cuenta</h1>
          </div>
          <nav aria-label="Navegación de cuenta" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-0">
            {VISIBLE_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-bold transition-colors lg:rounded-2xl lg:border-transparent lg:px-4 lg:py-3 lg:text-sm ${
                    isActive
                      ? "border-coral bg-coral text-white shadow-sm lg:bg-coral/10 lg:text-coral lg:shadow-none"
                      : "border-ink-line bg-ink-surface text-cream-muted hover:text-coral lg:bg-transparent"
                  }`
                }
              >
                <Icon name={link.icon} size={17} />
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="min-w-0"><Outlet /></main>
      </div>
    </div>
  );
}
