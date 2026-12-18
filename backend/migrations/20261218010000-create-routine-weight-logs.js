"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("routine_weight_logs", {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      exerciseName: { type: Sequelize.STRING(120), allowNull: false },
      weightKg: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
      repetitions: { type: Sequelize.INTEGER, allowNull: true },
      performedAt: { type: Sequelize.DATE, allowNull: false },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      routineId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "routines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    });
    await queryInterface.addIndex("routine_weight_logs", ["userId", "routineId", "performedAt"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("routine_weight_logs");
  },
};
