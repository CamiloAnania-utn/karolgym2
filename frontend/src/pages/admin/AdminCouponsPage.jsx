import { useEffect, useState } from "react";
import api from "../../api/client";

export default function AdminCouponsPage() {
  const [items, setItems] = useState([]);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);

  async function refresh() {
    const res = await api.get("/admin/cupones");
    setItems(res.data.items);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function create(data) {
    await api.post("/admin/cupones", data);
    setCreating(false);
    refresh();
  }

  async function update(id, data) {
    await api.put(`/admin/cupones/${id}`, data);
    setEditingId(null);
    refresh();
  }

  async function remove(id) {
    if (!confirm("¿Borrar este cupón?")) return;
    await api.delete(`/admin/cupones/${id}`);
    refresh();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display font-extrabold text-3xl">Cupones</h1>
        <button onClick={() => setCreating((v) => !v)} className="btn-primary">+ Agregar</button>
      </div>

      {creating && (
        <div className="card p-5 mb-6">
          <CouponForm onSave={create} onCancel={() => setCreating(false)} />
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) =>
          editingId === item.id ? (
            <div key={item.id} className="card p-5">
              <CouponForm initial={item} onSave={(data) => update(item.id, data)} onCancel={() => setEditingId(null)} />
            </div>
          ) : (
            <div key={item.id} className="card p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono font-bold text-lg uppercase">{item.code}</p>
                <p className="text-xs text-cream-muted">
                  {item.discountType === "porcentaje" ? `${Number(item.discountValue)}% de descuento` : `$${Number(item.discountValue)} de descuento`} · Usos: {item.usesCount}/{item.maxUses ?? "∞"} · Vence: {item.validUntil ? new Date(item.validUntil).toLocaleDateString("es-AR") : "sin vencimiento"}
                </p>
              </div>
              <div className="flex gap-2 shrink-0 items-center">
                <span className={`text-xs font-semibold px-2 py-1 ${item.active ? "bg-coral text-ink" : "bg-ink-raised text-cream-muted"}`}>
                  {item.active ? "Activo" : "Inactivo"}
                </span>
                <button onClick={() => setEditingId(item.id)} className="btn-ghost !px-3 !py-1.5 text-xs">Editar</button>
                <button onClick={() => remove(item.id)} className="btn-ghost !px-3 !py-1.5 text-xs text-coral">Borrar</button>
              </div>
            </div>
          )
        )}
        {items.length === 0 && <p className="text-cream-muted">Todavía no hay cupones cargados.</p>}
      </div>
    </div>
  );
}

function CouponForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    code: initial?.code || "",
    discountType: initial?.discountType || "porcentaje",
    discountValue: initial?.discountValue ?? "",
    maxUses: initial?.maxUses ?? "",
    validUntil: initial?.validUntil ? initial.validUntil.slice(0, 10) : "",
    active: initial?.active ?? true,
  });

  function submit(e) {
    e.preventDefault();
    onSave({
      code: form.code,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxUses: form.maxUses === "" ? null : Number(form.maxUses),
      validUntil: form.validUntil || null,
      active: form.active,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input required className="input font-mono uppercase" placeholder="CÓDIGO (ej: VERANO10)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <select className="input" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
          <option value="porcentaje">Porcentaje (%)</option>
          <option value="fijo">Monto fijo ($)</option>
        </select>
        <input required type="number" min="0" step="0.01" className="input" placeholder={form.discountType === "porcentaje" ? "Valor (%)" : "Valor ($)"} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input type="number" min="1" className="input" placeholder="Usos máximos (vacío = ilimitado)" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
        <input type="date" className="input" title="Vence (vacío = sin vencimiento)" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-coral" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
        Activo
      </label>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary !py-2 text-sm">Guardar</button>
        <button type="button" onClick={onCancel} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
