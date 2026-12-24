"use strict";

// Foto de un check subida desde el celular o la computadora (guardada en PostgreSQL).
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("checks", "photoData", {
      type: Sequelize.BLOB,
      allowNull: true,
    });
    await queryInterface.addColumn("checks", "photoMime", {
      type: Sequelize.STRING(50),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("checks", "photoMime");
    await queryInterface.removeColumn("checks", "photoData");
  },
};
