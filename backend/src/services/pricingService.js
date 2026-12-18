const { Coupon } = require("../models");

// Servicio de precios. Calcula el precio final de un subpack, aplicando el cupon
// (couponCode) si viene. La firma es la misma desde la Fase 0: quien lo llama no
// tiene que cambiar nada; los campos extra (couponId, invalidCouponReason) son
// opcionales segun el caso.
//
// `transaction` permite validar el cupon y consumir un uso dentro de la misma
// transaccion (con bloqueo de fila) para que dos compras simultaneas no superen maxUses.
async function calculatePrice({ subPack, couponCode = null, userId = null, transaction = null }) {
  const basePrice = Number(subPack.price);

  // Sin cupon: comportamiento original intacto.
  if (!couponCode) {
    return { basePrice, discount: 0, finalPrice: basePrice };
  }

  // Coincidencia EXACTA de code: sensible a mayuzculas/minusculas, sin trim ni
  // lowercase (documentado a proposito: el admin crea el cupon con ese code exacto).
  const couponOptions = { where: { code: couponCode } };
  if (transaction) {
    couponOptions.transaction = transaction;
    couponOptions.lock = transaction.LOCK.UPDATE;
  }
  const coupon = await Coupon.findOne(couponOptions);
  if (!coupon) {
    return { basePrice, discount: 0, finalPrice: basePrice, invalidCouponReason: "El cupón no existe" };
  }
  if (!coupon.active) {
    return { basePrice, discount: 0, finalPrice: basePrice, invalidCouponReason: "El cupón está desactivado" };
  }
  if (coupon.validUntil && coupon.validUntil.getTime() < Date.now()) {
    return { basePrice, discount: 0, finalPrice: basePrice, invalidCouponReason: "El cupón está vencido" };
  }
  if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) {
    return { basePrice, discount: 0, finalPrice: basePrice, invalidCouponReason: "El cupón alcanzó el máximo de usos" };
  }

  // Descuento segun tipo.
  let discount;
  if (coupon.discountType === "porcentaje") {
    discount = Math.round(basePrice * (Number(coupon.discountValue) / 100) * 100) / 100;
  } else {
    discount = Number(coupon.discountValue);
  }

  // Nunca negativo: ni el descuento (mas grande que el precio) ni el finalPrice.
  discount = Math.min(Math.max(discount, 0), basePrice);
  const finalPrice = basePrice - discount;

  return { basePrice, discount, finalPrice, couponId: coupon.id };
}

module.exports = { calculatePrice };
