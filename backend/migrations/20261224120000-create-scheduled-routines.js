"use strict";

// Rutinas asignadas por cada clienta a un dia de su calendario semanal.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("scheduled_routines", {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      scheduledDate: { type: Sequelize.DATEONLY, allowNull: false },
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
    await queryInterface.addIndex("scheduled_routines", ["userId", "routineId", "scheduledDate"], {
      unique: true,
      name: "scheduled_routines_user_routine_date_unique",
    });
    await queryInterface.addIndex("scheduled_routines", ["userId", "scheduledDate"], {
      name: "scheduled_routines_user_date",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("scheduled_routines");
  },
};
