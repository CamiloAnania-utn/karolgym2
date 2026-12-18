import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../../api/client";
import ActivityHeatmap from "../../components/ActivityHeatmap";
import Icon from "../../components/Icon";

export default function HistoryPage() {
  const [completed, setCompleted] = useState([]);
  const [summary, setSummary] = useState({ totalCompleted: 0, weekStreak: 0, dailyActivity: [] });
  const { hash } = useLocation();

  useEffect(() => {
    api.get("/cuenta/historial").then((res) => setCompleted(res.data.completed)).catch(() => {});
    api.get("/cuenta/progreso").then((res) => setSummary(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!hash) return undefined;
    const frame = requestAnimationFrame(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  return (
    <div>
      <header className="mb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Cada paso cuenta</p>
        <h1 className="mt-1 page-title">Mi progreso</h1>
        <p className="mt-2 text-sm text-cream-muted">Mirá todo lo que ya lograste y seguí construyendo tu constancia.</p>
      </header>

      <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="card p-5">
          <Icon name="check" className="mb-3 text-coral" />
          <p className="font-display text-3xl font-extrabold text-coral">{summary.totalCompleted}</p>
          <p className="mt-1 text-xs text-cream-muted">entrenamientos completados</p>
        </div>
        <div className="card p-5">
          <Icon name="flame" className="mb-3 text-coral" />
          <p className="font-display text-3xl font-extrabold text-coral">{summary.weekStreak}</p>
          <p className="mt-1 text-xs text-cream-muted">semanas con actividad</p>
        </div>
        <div className="card col-span-2 flex items-center justify-between bg-[#F3DFCD] p-5 sm:col-span-1 sm:block">
          <p className="max-w-[150px] font-display text-sm font-bold sm:mb-3">La constancia vale más que la perfección.</p>
          <Link to="/cuenta/calendario" className="text-xs font-bold text-coral">Entrenar hoy →</Link>
        </div>
      </div>

      <section id="actividad" aria-label="Actividad de las últimas semanas" className="scroll-mt-24">
        <ActivityHeatmap dailyActivity={summary.dailyActivity} />
      </section>

      <section id="historial" aria-label="Detalle de entrenamientos completados" className="scroll-mt-24">
        <h2 className="mb-4 font-display text-xl font-extrabold">Mi historial</h2>
        {completed.length === 0 ? (
          <div className="card p-8 text-center">
            <span className="icon-chip mx-auto mb-4"><Icon name="chart" /></span>
            <p className="font-display text-lg font-bold">Tu primer entrenamiento puede ser hoy</p>
            <p className="mt-2 text-sm text-cream-muted">Cuando completes una rutina, la vas a encontrar acá.</p>
            <Link to="/cuenta/calendario" className="btn-primary mt-5">Ver mis rutinas</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((item) => (
              <div key={item.id} className="card flex items-center gap-4 p-4 shadow-none">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-moss/10 text-moss"><Icon name="check" size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold">{item.routine?.title}</p>
                  <p className="mt-1 truncate text-xs text-cream-muted">{item.routine?.subPack?.name}</p>
                </div>
                <p className="shrink-0 text-xs text-cream-muted">{new Date(item.completedAt).toLocaleDateString("es-AR")}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
