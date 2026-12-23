import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/client";
import PriceTag from "../components/PriceTag";
import PageLoader from "../components/PageLoader";
import Icon from "../components/Icon";
import { PAYMENTS_ENABLED } from "../config/flags";

const ALIAS = "KAROLGYM.MP";

function PaymentsOffCheckout({ subPackId }) {
  const [subPack, setSubPack] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/packs/sub-packs/${subPackId}`)
      .then((res) => setSubPack(res.data.subPack))
      .catch(() => setError("No pudimos cargar este pack."));
  }, [subPackId]);

  if (error) return <div className="section py-20 text-center text-cream-muted">{error}</div>;
  if (!subPack) return <div className="section"><PageLoader /></div>;

  return (
    <div className="section max-w-lg py-10 lg:py-14">
      <Link to={`/sub-packs/${subPack.id}`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-cream-muted hover:text-coral">
        <Icon name="arrow-left" size={17} /> Volver al pack
      </Link>

      <h1 className="font-display text-3xl font-extrabold">Coordinar tu pack</h1>

      <div className="card mt-6 flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-xs uppercase text-cream-muted">{subPack.pack.name}</p>
          <p className="truncate font-display text-lg font-bold">{subPack.name}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Precio de referencia</p>
          <PriceTag amount={subPack.price} />
        </div>
      </div>

      <div className="card mt-4 border-coral/30 bg-coral/5 p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-coral/10 text-coral">
          <Icon name="sparkles" size={23} />
        </span>
        <p className="mt-4 font-display text-xl font-bold leading-snug text-cream">
          Habla con Karol, que te asignará tu pack de entrenamiento.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-cream-muted">
          Cuando lo coordinemos, tu pack va a aparecer activo en tu cuenta.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link to="/cuenta/packs" className="btn-primary flex-1">
          Ir a mis packs <Icon name="arrow-right" size={18} />
        </Link>
        <Link to={`/sub-packs/${subPack.id}`} className="btn-secondary flex-1">
          Ver rutinas
        </Link>
      </div>
    </div>
  );
}

function CheckoutFlow({ subPackId }) {
  const navigate = useNavigate();
  const [subPack, setSubPack] = useState(null);
  const [method, setMethod] = useState(null);
  const [purchase, setPurchase] = useState(null);
  const [sent, setSent] = useState(false);
  const [proofUrl, setProofUrl] = useState("");
  const [sendingTransfer, setSendingTransfer] = useState(false);
  const [transferError, setTransferError] = useState("");
  const [copied, setCopied] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null); // code si el cupon es valido
  const [couponError, setCouponError] = useState(null);
  const [preview, setPreview] = useState(null); // { basePrice, discount, finalPrice }
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    api.get(`/packs/sub-packs/${subPackId}`).then((res) => setSubPack(res.data.subPack));
  }, [subPackId]);

  async function applyCoupon(e) {
    e.preventDefault();
    const code = couponInput;
    if (!code || checkingCoupon) return;
    setCheckingCoupon(true);
    setCouponError(null);
    try {
      const res = await api.post("/compras/previsualizar-precio", { subPackId, couponCode: code });
      const data = res.data;
      if (data.invalidCouponReason) {
        setAppliedCoupon(null);
        setPreview(null);
        setCouponError(data.invalidCouponReason);
      } else {
        setAppliedCoupon(code);
        setPreview(data);
      }
    } catch {
      setCouponError("No se pudo validar el cupón, probá de nuevo");
    } finally {
      setCheckingCoupon(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setPreview(null);
    setCouponError(null);
    setCouponInput("");
  }

  async function choosePaymentMethod(paymentMethod) {
    setMethod(paymentMethod);
    const res = await api.post("/compras", {
      subPackId,
      paymentMethod,
      couponCode: appliedCoupon || undefined,
    });
    setPurchase(res.data.purchase);
  }

  // Precio final a mostrar: el de la compra si ya existe, si no el del preview del cupon, si no el base.
  const basePrice = Number(subPack?.price ?? 0);
  const finalAmount = purchase
    ? Number(purchase.amount)
    : preview
      ? preview.finalPrice
      : basePrice;
  const hasDiscount = finalAmount < basePrice;

  async function confirmTransferSent() {
    if (sendingTransfer || !purchase) return;
    setSendingTransfer(true);
    setTransferError("");
    try {
      const res = await api.post(`/compras/${purchase.id}/transferencia-enviada`, {
        transferProofUrl: proofUrl.trim() || undefined,
      });
      setPurchase(res.data.purchase);
      setSent(true);
    } catch (err) {
      setTransferError(err.response?.data?.error || "No pudimos registrar tu aviso. Intentá de nuevo.");
    } finally {
      setSendingTransfer(false);
    }
  }

  function copy(text, label) {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 1500);
  }

  if (!subPack) return <div className="section"><PageLoader /></div>;

  if (sent) {
    return (
      <div className="section py-20 max-w-lg text-center">
        <div className="card p-8 border-moss/50 bg-moss/5">
          <h1 className="font-display font-extrabold text-2xl text-moss">¡Listo, recibimos tu aviso!</h1>
          <p className="text-cream-muted mt-3">
            En cuanto confirmemos la transferencia vas a ver <strong className="text-cream">{subPack.name}</strong> activo en tu cuenta.
          </p>
          <p className="text-sm text-cream-muted mt-2">
            Podés seguir el estado de tu compra desde <strong className="text-cream">Mis compras</strong>.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button onClick={() => navigate("/cuenta/compras")} className="btn-primary">
              Ver mis compras
            </button>
            <button onClick={() => navigate("/cuenta/packs")} className="btn-secondary">
              Ir a mis packs
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section py-10 lg:py-14 max-w-lg">
      <h1 className="font-display font-extrabold text-3xl">Finalizar compra</h1>

      <div className="card p-5 mt-6 flex items-center justify-between">
        <div>
          <p className="text-xs text-cream-muted uppercase">{subPack.pack.name}</p>
          <p className="font-display font-bold text-lg">{subPack.name}</p>
        </div>
        <div className="text-right">
          {hasDiscount && (
            <p className="text-sm text-cream-muted line-through">
              {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(basePrice)}
            </p>
          )}
          <PriceTag amount={finalAmount} />
          {hasDiscount && (
            <p className="text-xs text-moss font-semibold">
              Ahorrás {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(basePrice - finalAmount)}
            </p>
          )}
        </div>
      </div>

      {!method && (
        <div className="card p-5 mt-4">
          <p className="label">¿Tenés un cupón?</p>
          {appliedCoupon ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono font-bold uppercase text-coral truncate">{appliedCoupon}</p>
                <p className="text-xs text-cream-muted">
                  Cupón aplicado: {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(preview.discount)} de descuento
                </p>
              </div>
              <button type="button" onClick={removeCoupon} className="btn-ghost !px-3 !py-1.5 text-xs shrink-0">Quitar</button>
            </div>
          ) : (
            <form onSubmit={applyCoupon} className="flex gap-2">
              <input
                className="input font-mono uppercase flex-1"
                placeholder="CÓDIGO"
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(e.target.value);
                  setCouponError(null);
                }}
                disabled={checkingCoupon}
              />
              <button type="submit" className="btn-secondary !py-2 text-sm shrink-0" disabled={checkingCoupon}>
                {checkingCoupon ? "Verificando..." : "Aplicar"}
              </button>
            </form>
          )}
          {couponError && <p className="text-sm text-coral mt-2">{couponError}</p>}
        </div>
      )}

      {!method && (
        <div className="grid gap-3 mt-8">
          <p className="label">Elegí cómo pagar</p>
          <button onClick={() => choosePaymentMethod("mercado_pago")} className="card p-5 text-left hover:border-coral/60 transition-colors">
            <p className="font-display font-bold">Mercado Pago</p>
            <p className="text-sm text-cream-muted mt-1">Pago online, acreditación automática.</p>
          </button>
          <button onClick={() => choosePaymentMethod("transferencia")} className="card p-5 text-left hover:border-coral/60 transition-colors">
            <p className="font-display font-bold">Transferencia bancaria</p>
            <p className="text-sm text-cream-muted mt-1">Transferís y confirmamos tu pago manualmente.</p>
          </button>
        </div>
      )}

      {method === "mercado_pago" && purchase && (
        <div className="card p-6 mt-8 text-center">
          <p className="text-cream-muted">
            Acá se integraría el checkout de Mercado Pago (Checkout Pro / API de pagos) para esta compra
            <code className="text-xs block mt-2 text-cream-muted/70">#{purchase.id}</code>.
          </p>
        </div>
      )}

      {method === "transferencia" && purchase && (
        <div className="card p-6 mt-8">
          <p className="font-display font-bold mb-4">Datos para transferir</p>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl bg-ink-raised px-4 py-3">
              <div>
                <p className="text-xs text-cream-muted">Alias</p>
                <p className="font-semibold">{ALIAS}</p>
              </div>
              <button onClick={() => copy(ALIAS, "alias")} className="btn-ghost !px-3 !py-1.5 text-xs">
                {copied === "alias" ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-ink-raised px-4 py-3">
              <div>
                <p className="text-xs text-cream-muted">Monto</p>
                <p className="font-semibold">
                  {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(finalAmount)}
                </p>
              </div>
              <button onClick={() => copy(purchase.amount, "monto")} className="btn-ghost !px-3 !py-1.5 text-xs">
                {copied === "monto" ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          </div>
          <label className="label mt-5 block" htmlFor="transfer-proof">Link del comprobante (opcional)</label>
          <input
            id="transfer-proof"
            className="input"
            type="url"
            inputMode="url"
            placeholder="https://... (captura o PDF de la transferencia)"
            value={proofUrl}
            onChange={(event) => setProofUrl(event.target.value)}
            disabled={sendingTransfer}
          />
          <p className="mt-1 text-[11px] text-cream-muted">Si lo tenés a mano, pegalo acá para que podamos verificarlo más rápido.</p>
          {transferError && <p role="alert" className="mt-3 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{transferError}</p>}
          <button onClick={confirmTransferSent} disabled={sendingTransfer} className="btn-primary w-full mt-6">
            {sendingTransfer ? "Registrando aviso…" : "Ya realicé la transferencia"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const { subPackId } = useParams();
  return PAYMENTS_ENABLED ? <CheckoutFlow subPackId={subPackId} /> : <PaymentsOffCheckout subPackId={subPackId} />;
}
