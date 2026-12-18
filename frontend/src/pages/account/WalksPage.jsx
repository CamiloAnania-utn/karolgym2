import { lazy, Suspense, useEffect, useRef, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import { WALK_IMAGE } from "../../utils/images";
import { getWalkTimes, haversineMeters, pointsFromGeoJson, routeDistanceKm, toRouteGeoJson } from "../../utils/route";

const WalkMap = lazy(() => import("../../components/WalkMap"));

function MapLoader(props) {
  return (
    <Suspense fallback={<div className="flex h-[280px] items-center justify-center rounded-[24px] bg-ink-raised text-sm text-cream-muted">Cargando mapa…</div>}>
      <WalkMap {...props} />
    </Suspense>
  );
}

function formatTime(seconds) {
  const value = Math.max(0, Math.floor(seconds || 0));
  const hours = Math.floor(value / 3600);
  const minutes = String(Math.floor((value % 3600) / 60)).padStart(2, "0");
  const secs = String(value % 60).padStart(2, "0");
  return hours ? `${hours}:${minutes}:${secs}` : `${minutes}:${secs}`;
}

function formatPace(distanceKm, movingSeconds) {
  if (!distanceKm || distanceKm < 0.01 || !movingSeconds) return "--:--";
  const secondsPerKm = movingSeconds / distanceKm;
  if (secondsPerKm > 5999) return "--:--";
  const roundedSeconds = Math.round(secondsPerKm);
  return `${Math.floor(roundedSeconds / 60)}:${String(roundedSeconds % 60).padStart(2, "0")}`;
}

const GPS_MESSAGES = {
  buscando: "Buscando señal GPS…",
  activo: "GPS activo · Recorrido privado",
  debil: "Señal imprecisa · Buscamos un punto mejor",
  denegado: "Permiso de ubicación denegado · El cronómetro sigue activo",
  error: "No pudimos obtener tu ubicación · El cronómetro sigue activo",
  no_disponible: "Ubicación no disponible · El cronómetro sigue activo",
};

export default function WalksPage() {
  const [walks, setWalks] = useState([]);
  const [active, setActive] = useState(null);
  const [selectedWalk, setSelectedWalk] = useState(null);
  const [routePoints, setRoutePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gpsStatus, setGpsStatus] = useState("buscando");
  const [, setTick] = useState(0);
  const routeRef = useRef([]);
  const routeDirty = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api.get("/caminatas")
      .then((res) => {
        if (cancelled) return;
        setWalks(res.data.walks);
        setActive(res.data.activeWalk || null);
      })
      .catch(() => setError("No pudimos cargar tus caminatas."))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const points = pointsFromGeoJson(active?.routeGeoJson);
    routeRef.current = points;
    setRoutePoints(points);
    routeDirty.current = false;
  }, [active?.id]);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [active?.id]);

  useEffect(() => {
    if (active?.status !== "en_curso" || !active.trackingEnabled) return undefined;
    if (!navigator.geolocation || !window.isSecureContext) {
      setGpsStatus("no_disponible");
      return undefined;
    }

    setGpsStatus("buscando");
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const accuracy = Number(position.coords.accuracy);
        if (accuracy > 60) {
          setGpsStatus("debil");
          return;
        }
        const point = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy,
          timestamp: position.timestamp || Date.now(),
        };
        const previous = routeRef.current[routeRef.current.length - 1];
        if (previous) {
          const distance = haversineMeters(previous, point);
          const seconds = previous.timestamp ? Math.max(0, (point.timestamp - previous.timestamp) / 1000) : 5;
          if (seconds < 3 || distance < 5 || distance / seconds > 8) return;
        }
        routeRef.current = [...routeRef.current, point];
        setRoutePoints(routeRef.current);
        routeDirty.current = true;
        setGpsStatus("activo");
      },
      (geoError) => setGpsStatus(geoError.code === 1 ? "denegado" : "error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [active?.id, active?.status, active?.trackingEnabled]);

  useEffect(() => {
    if (!active?.id || !active.trackingEnabled) return undefined;
    const syncRoute = async () => {
      if (!routeDirty.current) return;
      const snapshot = routeRef.current;
      try {
        await api.put(`/caminatas/${active.id}`, { routeGeoJson: toRouteGeoJson(snapshot) });
        if (routeRef.current.length === snapshot.length) routeDirty.current = false;
      } catch {
        // Conservamos los puntos localmente para reintentar en la próxima sincronización.
      }
    };
    const interval = setInterval(syncRoute, 20000);
    return () => clearInterval(interval);
  }, [active?.id, active?.trackingEnabled]);

  async function startWalk(trackingEnabled) {
    if (trackingEnabled && (!navigator.geolocation || !window.isSecureContext)) {
      setError("Para usar el recorrido GPS necesitás un navegador compatible y una conexión segura (HTTPS). Podés caminar sin ubicación.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/caminatas", { trackingEnabled });
      setSelectedWalk(null);
      setActive(res.data.walk);
      setGpsStatus("buscando");
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos iniciar la caminata.");
    } finally {
      setBusy(false);
    }
  }

  async function pauseResume() {
    if (!active || busy) return;
    setBusy(true);
    setError("");
    const nextStatus = active.status === "en_curso" ? "pausada" : "en_curso";
    try {
      const res = await api.put(`/caminatas/${active.id}`, {
        status: nextStatus,
        ...(active.trackingEnabled ? { routeGeoJson: toRouteGeoJson(routeRef.current) } : {}),
      });
      routeDirty.current = false;
      setActive(res.data.walk);
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos actualizar la caminata.");
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!active || busy) return;
    setBusy(true);
    setError("");
    const times = getWalkTimes(active);
    const estimatedSteps = Math.round(times.moving * 1.6);
    try {
      const res = await api.put(`/caminatas/${active.id}`, {
        status: "finalizada",
        steps: estimatedSteps,
        ...(!active.trackingEnabled ? { distanceKm: Number((estimatedSteps * 0.0007).toFixed(2)) } : {}),
        ...(active.trackingEnabled ? { routeGeoJson: toRouteGeoJson(routeRef.current) } : {}),
      });
      routeDirty.current = false;
      setWalks((current) => [res.data.walk, ...current.filter((walk) => walk.id !== res.data.walk.id)]);
      setSelectedWalk(res.data.walk);
      setActive(null);
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos finalizar la caminata. Intentá nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  const activeTimes = getWalkTimes(active);
  const activeDistance = active?.trackingEnabled
    ? routeDistanceKm(routePoints)
    : activeTimes.moving * 1.6 * 0.0007;
  const selectedPoints = pointsFromGeoJson(selectedWalk?.routeGeoJson);
  const selectedTimes = getWalkTimes(selectedWalk);
  const gpsMessage = active?.status === "pausada" ? "GPS en pausa" : GPS_MESSAGES[gpsStatus];

  return (
    <div className="space-y-8">
      <header>
        <p className="detail-text text-coral">Salí, respirá, movete</p>
        <h1 className="mt-1 page-title">Caminatas</h1>
        <p className="mt-2 text-sm text-cream-muted">Registrá tu tiempo y, si querés, tu recorrido real con GPS.</p>
      </header>

      {error && <p role="alert" className="rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

      {active && (
        <section className="card overflow-hidden">
          <div className="p-5 text-center sm:p-7">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">
              {active.status === "en_curso" ? "Caminata en curso" : "Caminata pausada"}
            </p>
            <p className="mt-4 font-display text-6xl tabular-nums text-cream">{formatTime(activeTimes.moving)}</p>
            <p className="mt-1 text-xs text-cream-muted">tiempo en movimiento</p>
            <div className="mt-6 grid grid-cols-3 divide-x divide-ink-line rounded-2xl bg-ink p-4">
              <div><strong className="block font-display text-2xl">{activeDistance.toFixed(2)}</strong><span className="text-[10px] text-cream-muted">km {active.trackingEnabled ? "GPS" : "estimados"}</span></div>
              <div><strong className="block font-display text-2xl">{formatPace(activeDistance, activeTimes.moving)}</strong><span className="text-[10px] text-cream-muted">min/km</span></div>
              <div><strong className="block font-display text-2xl">{formatTime(activeTimes.total)}</strong><span className="text-[10px] text-cream-muted">tiempo total</span></div>
            </div>
          </div>

          {active.trackingEnabled && (
            <div className="px-4 sm:px-6">
              <MapLoader points={routePoints} className="h-[280px] sm:h-[340px]" />
              <p className={`mt-3 text-center text-xs font-semibold ${gpsStatus === "activo" ? "text-moss" : "text-cream-muted"}`}>{gpsMessage}</p>
            </div>
          )}

          <div className="p-5 sm:p-6">
            <div className="flex justify-center gap-3">
              <button onClick={pauseResume} disabled={busy} className="btn-secondary !min-h-12 !px-6" aria-label={active.status === "en_curso" ? "Pausar caminata" : "Reanudar caminata"}>
                <Icon name={active.status === "en_curso" ? "pause" : "play"} size={20} />
                {active.status === "en_curso" ? "Pausar" : "Continuar"}
              </button>
              <button onClick={finish} disabled={busy} className="btn-primary"><Icon name="stop" size={15} /> {busy ? "Guardando…" : "Finalizar"}</button>
            </div>
            {active.status === "pausada" && <p className="mt-3 text-center text-xs text-cream-muted">Tiempo pausado: {formatTime(activeTimes.paused)}</p>}
          </div>
        </section>
      )}

      {!active && !selectedWalk && !loading && (
        <section className="relative min-h-[430px] overflow-hidden rounded-[30px] bg-cocoa text-white shadow-soft">
          <img src={WALK_IMAGE} alt="Caminata al aire libre" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-cocoa via-cocoa/55 to-cocoa/10" />
          <div className="relative flex min-h-[430px] flex-col items-center justify-center p-6 text-center">
            <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur"><Icon name="walk" size={29} /></span>
            <h2 className="font-display text-4xl">Tu recorrido empieza con un paso</h2>
            <p className="mt-3 max-w-xs text-sm text-white/75">Elegí si querés dibujar tu recorrido en el mapa o usar solamente el cronómetro.</p>
            <button onClick={() => startWalk(true)} disabled={busy} className="btn-primary mt-7 !bg-white !text-coral"><Icon name="map" size={18} /> Comenzar con ubicación</button>
            <button onClick={() => startWalk(false)} disabled={busy} className="mt-3 rounded-full px-5 py-2 text-xs font-bold text-white/80 hover:text-white">Continuar sin ubicación</button>
            <p className="mt-5 max-w-xs text-[10px] leading-relaxed text-white/60">Te pediremos permiso para acceder a tu ubicación. Tu recorrido será privado.</p>
          </div>
        </section>
      )}

      {selectedWalk && !active && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">Caminata finalizada</p>
              <h2 className="mt-1 font-display text-3xl">Tu recorrido</h2>
            </div>
            <button onClick={() => setSelectedWalk(null)} className="btn-secondary !min-h-10 !px-4 !py-2 text-xs">Nueva caminata</button>
          </div>
          {selectedPoints.length > 0 ? (
            <MapLoader points={selectedPoints} className="h-[300px] sm:h-[380px]" />
          ) : (
            <div className="card p-6 text-center text-sm text-cream-muted">Esta caminata se registró sin recorrido GPS.</div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [`${Number(selectedWalk.distanceKm || 0).toFixed(2)} km`, "Distancia"],
              [formatTime(selectedTimes.moving), "En movimiento"],
              [formatTime(selectedTimes.total), "Tiempo total"],
              [formatPace(Number(selectedWalk.distanceKm), selectedTimes.moving), "Min/km"],
            ].map(([value, label]) => (
              <div key={label} className="card p-4 text-center shadow-none"><strong className="block font-display text-2xl">{value}</strong><span className="mt-1 block text-[10px] text-cream-muted">{label}</span></div>
            ))}
          </div>
          <p className="text-center text-xs text-cream-muted">{selectedWalk.steps?.toLocaleString("es-AR")} pasos estimados · {new Date(selectedWalk.startedAt).toLocaleString("es-AR")}</p>
        </section>
      )}

      {loading && <p className="py-10 text-center text-sm text-cream-muted">Cargando caminatas…</p>}

      <section>
        <h2 className="mb-4 font-display text-3xl">Historial de caminatas</h2>
        <div className="space-y-3">
          {walks.map((walk) => (
            <button key={walk.id} disabled={!!active} onClick={() => { if (!active) { setSelectedWalk(walk); window.scrollTo({ top: 0, behavior: "smooth" }); } }} className="card flex w-full items-center gap-4 p-4 text-left shadow-none transition hover:border-coral/30 disabled:cursor-not-allowed disabled:opacity-60">
              <span className="icon-chip"><Icon name={walk.routeGeoJson?.coordinates?.length ? "map" : "walk"} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-subtitle text-sm font-bold">{Number(walk.distanceKm || 0).toFixed(2)} km · {formatTime(walk.durationSeconds)}</span>
                <span className="mt-1 block text-xs text-cream-muted">{new Date(walk.startedAt).toLocaleDateString("es-AR")} · {walk.routeGeoJson?.coordinates?.length ? "Con recorrido" : "Sin GPS"}</span>
              </span>
              <Icon name="chevron-right" size={17} className="shrink-0 text-cream-muted" />
            </button>
          ))}
          {!loading && walks.length === 0 && <div className="card p-6 text-center text-sm text-cream-muted">Todavía no registraste caminatas.</div>}
        </div>
      </section>
    </div>
  );
}
