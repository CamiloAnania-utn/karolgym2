"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("purchases", "couponId", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "coupons", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("purchases", "transferSentAt", {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("purchases", "transferSentAt");
    await queryInterface.removeColumn("purchases", "couponId");
  },
};
