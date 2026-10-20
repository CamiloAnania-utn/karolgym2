// Servicio de precios. Fase 0: todavia no hay cupones ni combos, pero el contrato
// ya queda listo: las proximas fases agregan logica de descuento aca (usando
// couponCode y/o userId) sin tener que tocar purchaseController de nuevo.
async function calculatePrice({ subPack, couponCode = null, userId = null }) {
  const basePrice = Number(subPack.price);
  const discount = 0;
  const finalPrice = basePrice - discount;
  return { basePrice, discount, finalPrice };
}

module.exports = { calculatePrice };
