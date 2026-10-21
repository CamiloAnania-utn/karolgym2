const { Purchase, SubPack, UserPack, Coupon } = require("../models");
const { calculatePrice } = require("../services/pricingService");

// Flujo: elegir pack -> elegir version -> ver precio -> elegir metodo de pago -> confirmar.
exports.createPurchase = async (req, res) => {
  const { subPackId, paymentMethod, couponCode } = req.body;
  if (!subPackId || !["mercado_pago", "transferencia"].includes(paymentMethod)) {
    return res.status(400).json({ error: "Datos de compra incompletos" });
  }
  const subPack = await SubPack.findByPk(subPackId);
  if (!subPack) return res.status(404).json({ error: "Pack no encontrado" });

  // El precio final lo calcula pricingService (con cupon si vino couponCode).
  const { finalPrice, discount, couponId } = await calculatePrice({
    subPack,
    couponCode: couponCode || null,
    userId: req.user.id,
  });

  const purchase = await Purchase.create({
    userId: req.user.id,
    subPackId,
    amount: finalPrice,
    paymentMethod,
    // La transferencia queda pendiente de confirmacion manual; Mercado Pago se confirmaria via webhook (a integrar).
    status: "pendiente",
  });

  // Si el cupon se aplico (hubo descuento y viene su id), incrementar usos de forma
  // atomica con .increment() (evita la condicion de carrera de leer-modificar-guardar).
  if (couponId && discount > 0) {
    const coupon = await Coupon.findByPk(couponId);
    if (coupon) await coupon.increment("usesCount");
  }

  // Recargamos desde la DB para responder amount en el mismo formato exacto que antes
  // (numeric(10,2) serializado igual que con subPack.price directo).
  await purchase.reload();

  res.status(201).json({ purchase });
};

// Precarga del precio final (con cupon opcional) SIN crear ninguna compra.
// El checkout la usa para mostrar el precio antes de elegir metodo de pago.
exports.previewPrice = async (req, res) => {
  const { subPackId, couponCode } = req.body;
  if (!subPackId) return res.status(400).json({ error: "Falta subPackId" });
  const subPack = await SubPack.findByPk(subPackId);
  if (!subPack) return res.status(404).json({ error: "Pack no encontrado" });

  const { basePrice, discount, finalPrice, invalidCouponReason } = await calculatePrice({
    subPack,
    couponCode: couponCode || null,
    userId: req.user.id,
  });

  res.json({ basePrice, discount, finalPrice, invalidCouponReason: invalidCouponReason || null });
};

// El usuario marca "Ya realice la transferencia" y opcionalmente sube comprobante.
exports.markTransferSent = async (req, res) => {
  const { id } = req.params;
  const { transferProofUrl } = req.body;
  const purchase = await Purchase.findOne({ where: { id, userId: req.user.id } });
  if (!purchase) return res.status(404).json({ error: "No encontrada" });

  purchase.transferProofUrl = transferProofUrl || purchase.transferProofUrl;
  await purchase.save();
  res.json({ purchase });
};

exports.myPurchases = async (req, res) => {
  const purchases = await Purchase.findAll({
    where: { userId: req.user.id },
    include: [{ model: SubPack, as: "subPack" }],
    order: [["createdAt", "DESC"]],
  });
  res.json({ purchases });
};
