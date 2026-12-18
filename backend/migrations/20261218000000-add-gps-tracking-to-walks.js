"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("walks", "trackingEnabled", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn("walks", "pausedAt", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("walks", "pausedDurationSeconds", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("walks", "pausedDurationSeconds");
    await queryInterface.removeColumn("walks", "pausedAt");
    await queryInterface.removeColumn("walks", "trackingEnabled");
  },
};
