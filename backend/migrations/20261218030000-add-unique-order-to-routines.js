"use strict";

module.exports = {
  async up(queryInterface) {
    // "order" identifica el dia dentro de cada subpack (order === 1 es el Dia 1 gratis).
    // No puede repetirse dentro de un mismo subpack.
    await queryInterface.addIndex("routines", ["subPackId", "order"], {
      unique: true,
      name: "routines_sub_pack_id_order_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("routines", "routines_sub_pack_id_order_unique");
  },
};
