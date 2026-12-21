import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Al cambiar de ruta, la nueva pantalla siempre arranca desde arriba.
 * Evita que el navegador conserve el scroll de la pantalla anterior y que
 * el primer bloque de la nueva página aparezca cortado.
 * Si la URL trae un hash (#seccion), hace el salto directo a esa sección.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;

    // Desactivamos el scroll suave un instante para que el salto sea inmediato
    // y no se vea la página "deslizándose" desde la posición anterior.
    const withInstantScroll = (callback) => {
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      callback();
      root.style.scrollBehavior = previous;
    };

    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const frame = requestAnimationFrame(() => {
        withInstantScroll(() => {
          const target = document.getElementById(id);
          if (target) {
            target.scrollIntoView({ behavior: "auto", block: "start" });
          } else {
            window.scrollTo({ top: 0, left: 0, behavior: "auto" });
          }
        });
      });
      return () => cancelAnimationFrame(frame);
    }

    withInstantScroll(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    });
    return undefined;
  }, [pathname, hash]);

  return null;
}
