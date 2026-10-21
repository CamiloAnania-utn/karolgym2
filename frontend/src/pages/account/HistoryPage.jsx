import { useEffect, useState } from "react";
import api from "../../api/client";
import ActivityHeatmap from "../../components/ActivityHeatmap";

export default function HistoryPage() {
  const [completed, setCompleted] = useState([]);
  const [summary, setSummary] = useState({ totalCompleted: 0, weekStreak: 0, dailyActivity: [] });

  useEffect(() => {
    api.get("/cuenta/historial").then((res) => setCompleted(res.data.completed));
    api.get("/cuenta/progreso").then((res) => setSummary(res.data));
  }, []);

  if (completed.length === 0) return <p className="text-cream-muted">Todavía no completaste ningún entrenamiento. ¡Vamos que arrancamos!</p>;

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
        <div className="card p-5">
          <p className="font-display font-bold text-3xl text-coral">{summary.totalCompleted}</p>
          <p className="text-sm text-cream-muted mt-1">entrenamientos completados</p>
        </div>
        <div className="card p-5">
          <p className="font-display font-bold text-3xl text-coral">{summary.weekStreak}</p>
          <p className="text-sm text-cream-muted mt-1">semanas consecutivas</p>
        </div>
      </div>

      <ActivityHeatmap dailyActivity={summary.dailyActivity} />

      <h3 className="font-display font-bold text-lg mb-3">Mirá todo lo que hiciste</h3>
      <div className="space-y-2">
        {completed.map((c) => (
          <div key={c.id} className="card p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold">{c.routine?.title}</p>
              <p className="text-xs text-cream-muted">{c.routine?.subPack?.name}</p>
            </div>
            <p className="text-xs text-cream-muted">{new Date(c.completedAt).toLocaleDateString("es-AR")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
