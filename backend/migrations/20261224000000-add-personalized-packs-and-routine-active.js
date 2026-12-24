"use strict";

// Planes personalizados privados (un pack por clienta) y estado activo/deshabilitado
// de cada rutina. Todo aditivo: no modifica ni borra datos existentes.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("packs", "isPersonalized", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn("packs", "ownerUserId", {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
    await queryInterface.addIndex("packs", ["ownerUserId"], {
      unique: true,
      name: "packs_owner_user_unique",
    });
    await queryInterface.addColumn("routines", "isActive", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("routines", "isActive");
    await queryInterface.removeIndex("packs", "packs_owner_user_unique");
    await queryInterface.removeColumn("packs", "ownerUserId");
    await queryInterface.removeColumn("packs", "isPersonalized");
  },
};
