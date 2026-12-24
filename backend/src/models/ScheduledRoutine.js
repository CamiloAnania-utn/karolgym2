const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

// Rutina asignada por la clienta a un dia concreto de su calendario.
const ScheduledRoutine = sequelize.define("ScheduledRoutine", {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  scheduledDate: { type: DataTypes.DATEONLY, allowNull: false },
}, {
  tableName: "scheduled_routines",
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ["userId", "routineId", "scheduledDate"],
      name: "scheduled_routines_user_routine_date_unique",
    },
    { fields: ["userId", "scheduledDate"], name: "scheduled_routines_user_date" },
  ],
});

module.exports = ScheduledRoutine;
