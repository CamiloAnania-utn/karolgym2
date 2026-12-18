const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const RoutineWeightLog = sequelize.define("RoutineWeightLog", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  exerciseName: { type: DataTypes.STRING(120), allowNull: false },
  weightKg: { type: DataTypes.DECIMAL(6, 2), allowNull: false },
  repetitions: { type: DataTypes.INTEGER, allowNull: true },
  setNumber: { type: DataTypes.INTEGER, allowNull: true },
  performedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
  tableName: "routine_weight_logs",
  timestamps: true,
});

module.exports = RoutineWeightLog;
