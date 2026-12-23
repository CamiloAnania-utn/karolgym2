const { sequelize, Purchase, SubPack, Pack, Coupon } = require("../models");
const { calculatePrice } = require("../services/pricingService");
const flags = require("../config/flags");

const PAYMENTS_OFF_MESSAGE = "Los pagos están desactivados por ahora. Habla con Karol que te asignará tu pack de entrenamiento.";

// Flujo: elegir pack -> elegir version -> ver precio -> elegir metodo de pago -> confirmar.
exports.createPurchase = async (req, res) => {
  if (!flags.paymentsEnabled) return res.status(403).json({ error: PAYMENTS_OFF_MESSAGE });
  const { subPackId, paymentMethod, couponCode } = req.body;
  if (!subPackId || !["mercado_pago", "transferencia"].includes(paymentMethod)) {
    return res.status(400).json({ error: "Datos de compra incompletos" });
  }

  const purchase = await sequelize.transaction(async (transaction) => {
    const subPack = await SubPack.findByPk(subPackId, { transaction });
    if (!subPack || !subPack.isPublished) {
      const error = new Error("Pack no encontrado");
      error.status = 404;
      throw error;
    }

    // El precio final lo calcula pricingService (con cupon si vino couponCode).
    // Si hay cupon, la fila queda bloqueada hasta que termine la transaccion.
    const { finalPrice, discount, couponId } = await calculatePrice({
      subPack,
      couponCode: couponCode || null,
      userId: req.user.id,
      transaction,
    });

    const created = await Purchase.create({
      userId: req.user.id,
      subPackId,
      amount: finalPrice,
      // Solo asociamos el cupon si efectivamente aplico un descuento (asi un rechazo
      // posterior solo devuelve usos que realmente se habian consumido).
      couponId: discount > 0 ? couponId : null,
      paymentMethod,
      // La transferencia queda pendiente de confirmacion manual; Mercado Pago se confirmaria via webhook (a integrar).
      status: "pendiente",
    }, { transaction });

    // El uso del cupon se consume en la misma transaccion que la compra.
    if (couponId && discount > 0) {
      await Coupon.increment("usesCount", { by: 1, where: { id: couponId }, transaction });
    }

    return created;
  });

  // Recargamos desde la DB para responder amount en el mismo formato exacto que antes
  // (numeric(10,2) serializado igual que con subPack.price directo).
  await purchase.reload();

  res.status(201).json({ purchase });
};

// Precarga del precio final (con cupon opcional) SIN crear ninguna compra.
// El checkout la usa para mostrar el precio antes de elegir metodo de pago.
exports.previewPrice = async (req, res) => {
  if (!flags.paymentsEnabled) return res.status(403).json({ error: PAYMENTS_OFF_MESSAGE });
  const { subPackId, couponCode } = req.body;
  if (!subPackId) return res.status(400).json({ error: "Falta subPackId" });
  const subPack = await SubPack.findByPk(subPackId);
  if (!subPack || !subPack.isPublished) return res.status(404).json({ error: "Pack no encontrado" });

  const { basePrice, discount, finalPrice, invalidCouponReason } = await calculatePrice({
    subPack,
    couponCode: couponCode || null,
    userId: req.user.id,
  });

  res.json({ basePrice, discount, finalPrice, invalidCouponReason: invalidCouponReason || null });
};

// El usuario marca "Ya realice la transferencia" y opcionalmente adjunta el link del comprobante.
exports.markTransferSent = async (req, res) => {
  const { id } = req.params;
  const { transferProofUrl } = req.body || {};
  const purchase = await Purchase.findOne({ where: { id, userId: req.user.id } });
  if (!purchase) return res.status(404).json({ error: "No encontrada" });
  if (purchase.status !== "pendiente") {
    return res.status(409).json({ error: "Esta compra ya no está pendiente de pago" });
  }
  if (transferProofUrl !== undefined && transferProofUrl !== null && transferProofUrl !== "") {
    if (typeof transferProofUrl !== "string" || transferProofUrl.length > 500 || !/^https?:\/\//i.test(transferProofUrl.trim())) {
      return res.status(400).json({ error: "El link del comprobante no es válido" });
    }
    purchase.transferProofUrl = transferProofUrl.trim();
  }
  purchase.transferSentAt = new Date();
  await purchase.save();
  res.json({ purchase });
};

exports.myPurchases = async (req, res) => {
  const purchases = await Purchase.findAll({
    where: { userId: req.user.id },
    include: [
      { model: SubPack, as: "subPack", include: [{ model: Pack, as: "pack" }] },
      { model: Coupon, as: "coupon", attributes: ["id", "code", "discountType", "discountValue"] },
    ],
    order: [["createdAt", "DESC"]],
  });
  res.json({ purchases });
};
