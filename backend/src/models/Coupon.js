const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// Cupon de descuento. code es unico y sensible a mayuzculas/minusculas
// (el lookup en pricingService usa coincidencia exacta, sin trim ni lowercase).
const Coupon = sequelize.define("Coupon", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  code: { type: DataTypes.STRING, allowNull: false, unique: true },
  discountType: { type: DataTypes.ENUM("porcentaje", "fijo"), allowNull: false },
  discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  maxUses: { type: DataTypes.INTEGER, allowNull: true }, // null = ilimitado
  usesCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  validUntil: { type: DataTypes.DATE, allowNull: true }, // null = sin vencimiento
  active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: "coupons",
  timestamps: true,
});

module.exports = Coupon;
