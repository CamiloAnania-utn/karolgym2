import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";
import Icon from "../components/Icon";
import { INSTAGRAM_URL, WHATSAPP_CONTACT } from "../config/contact";

const NAV_LINKS = [
  { to: "/gratis", label: "Contenido gratis" },
  { to: "/packs", label: "Packs" },
  { to: "/personalizados", label: "Personalizado 1:1" },
];

function scrollToTop() {
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const mobileLinks = [
    { to: "/", label: "Inicio", icon: "home", end: true },
    { to: "/gratis", label: "Explorar", icon: "compass" },
    { to: "/packs", label: "Packs", icon: "dumbbell" },
    { to: user?.role === "admin" ? "/admin" : "/cuenta", label: user?.role === "admin" ? "Panel" : "Mi espacio", icon: "user" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="sticky top-0 z-40 border-b border-ink-line/70 bg-ink/90 backdrop-blur-xl">
        <div className="section flex h-[72px] items-center justify-between">
          <Link to="/" aria-label="KAROLGYM, ir al inicio">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-2 md:flex" aria-label="Navegación principal">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive ? "bg-coral/10 text-coral" : "text-cream/70 hover:text-coral"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user.role === "admin" && <Link to="/admin" className="btn-ghost">Panel</Link>}
            <Link to="/cuenta" className="btn-secondary !min-h-10 !px-4 !py-2">
              <Icon name="user" size={17} /> {user.name.split(" ")[0]}
            </Link>
            <button onClick={logout} className="btn-ghost !px-3" aria-label="Cerrar sesión">
              <Icon name="logout" size={19} />
            </button>
          </div>

          <button
            className="flex h-11 w-11 items-center justify-center rounded-full border border-ink-line bg-ink-surface md:hidden"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="relative block h-4 w-5">
              <span className={`absolute left-0 top-0 h-0.5 w-5 bg-cream transition-transform ${menuOpen ? "translate-y-[7px] rotate-45" : ""}`} />
              <span className={`absolute left-0 top-[7px] h-0.5 w-5 bg-cream transition-opacity ${menuOpen ? "opacity-0" : ""}`} />
              <span className={`absolute left-0 top-[14px] h-0.5 w-5 bg-cream transition-transform ${menuOpen ? "-translate-y-[7px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>

        {menuOpen && (
          <div className="section pb-5 md:hidden">
            <nav className="card flex flex-col overflow-hidden p-2 shadow-float" aria-label="Menú móvil">
              {NAV_LINKS.map((link) => (
                <NavLink key={link.to} to={link.to} className="rounded-2xl px-4 py-3.5 font-semibold hover:bg-coral/5 hover:text-coral">
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex gap-2 border-t border-ink-line p-2 pt-4">
                <Link to="/cuenta" className="btn-secondary flex-1">Mi cuenta</Link>
                {user.role === "admin" && <Link to="/admin" className="btn-secondary flex-1">Admin</Link>}
                <button onClick={logout} className="btn-ghost" aria-label="Cerrar sesión"><Icon name="logout" /></button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      <footer className="hidden border-t border-ink-line bg-ink-surface md:block">
        <div className="section flex flex-col items-center justify-between gap-5 py-9 text-sm text-cream-muted sm:flex-row">
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Volver arriba"
            title="Volver arriba"
            className="cursor-pointer rounded-xl transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
          >
            <Logo />
          </button>
          <p>© {new Date().getFullYear()} KAROLGYM. Entrená a tu manera.</p>
          <div className="flex min-w-[120px] flex-wrap items-center justify-end gap-x-4 gap-y-2">
            {INSTAGRAM_URL && (
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-coral"
              >
                <Icon name="instagram" size={16} />
                Instagram
              </a>
            )}
            {WHATSAPP_CONTACT && (
              <a
                href={WHATSAPP_CONTACT.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-coral"
                aria-label={`Escribinos por WhatsApp al ${WHATSAPP_CONTACT.label}`}
              >
                <Icon name="whatsapp" size={16} />
                {WHATSAPP_CONTACT.label}
              </a>
            )}
          </div>
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-50 grid w-full grid-cols-4 border-x-0 border-b-0 border-t border-ink-line bg-ink-surface/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-float backdrop-blur-xl md:hidden" aria-label="Navegación inferior">
        {mobileLinks.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-bold tracking-tight transition-colors ${
                isActive ? "bg-coral/10 text-coral" : "text-cream-muted"
              }`
            }
          >
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
