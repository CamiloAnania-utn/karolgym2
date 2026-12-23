import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import { PAYMENTS_ENABLED } from "../config/flags";

const LINKS = [
  { to: "/admin", label: "Estadísticas", icon: "chart", end: true },
  { to: "/admin/packs", label: "Packs de entrenamiento", icon: "pack" },
  { to: "/admin/contenido-gratis", label: "Contenido gratis", icon: "video" },
  { to: "/admin/compras", label: "Compras", icon: "bag", paymentsOnly: true },
  { to: "/admin/cupones", label: "Cupones", icon: "coupon", paymentsOnly: true },
  { to: "/admin/usuarios", label: "Usuarios / alumnos", icon: "users" },
  { to: "/admin/personalizados", label: "Personalizados", icon: "clipboard" },
];

const VISIBLE_LINKS = LINKS.filter((link) => PAYMENTS_ENABLED || !link.paymentsOnly);

export default function AdminLayout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-ink lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="bg-cocoa text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-white/10">
        <div className="flex min-h-[76px] items-center justify-between gap-4 border-b border-white/10 px-5 sm:px-6 lg:min-h-[100px] lg:px-7">
          <Link to="/" className="shrink-0 rounded-xl" aria-label="KAROLGYM, ir al inicio">
            <Logo light />
          </Link>

          <span className="hidden rounded-full border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/70 lg:inline-flex">
            Panel admin
          </span>

          <Link
            to="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/15 px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          >
            <Icon name="arrow-left" size={18} />
            <span className="sr-only sm:not-sr-only">Volver al sitio</span>
          </Link>
        </div>

        <div className="hidden px-7 pb-1 pt-7 lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">Gestión</p>
        </div>

        <nav
          aria-label="Navegación de administración"
          className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-4 py-3 lg:flex-1 lg:snap-none lg:flex-col lg:gap-1.5 lg:overflow-x-visible lg:overflow-y-auto lg:px-4 lg:py-5"
        >
          {VISIBLE_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex min-h-11 shrink-0 snap-start items-center gap-2.5 whitespace-nowrap rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors lg:rounded-2xl ${
                  isActive
                    ? "border-coral bg-coral text-white shadow-sm"
                    : "border-white/10 bg-white/[0.04] text-white/75 hover:border-white/20 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon name={link.icon} size={18} className="shrink-0" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-white/10 p-4 lg:block">
          <Link
            to="/"
            className="flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="arrow-left" size={18} />
            Volver al sitio
          </Link>
          <p className="px-4 pb-1 pt-3 text-[11px] text-white/35">KAROLGYM · Administración</p>
        </div>
      </aside>

      <main className="section min-w-0 py-6 sm:py-8 lg:py-10">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
