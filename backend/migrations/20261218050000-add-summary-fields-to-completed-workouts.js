"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("completed_workouts", "durationSeconds", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn("completed_workouts", "comment", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("completed_workouts", "comment");
    await queryInterface.removeColumn("completed_workouts", "durationSeconds");
  },
};
