const { Op, fn, col, where: sqlWhere } = require("sequelize");
const { Check, User, Routine } = require("../models");

exports.create = async (req, res) => {
  const { routineId, note, photoUrl, visibility } = req.body;
  const cleanNote = typeof note === "string" ? note.trim() : "";
  const isPublic = visibility === "publico";

  if (cleanNote.length > 255) {
    return res.status(400).json({ error: "El check no puede superar los 255 caracteres" });
  }
  // Un check público necesita contenido: no se permite publicar textos vacíos en la comunidad.
  if (isPublic && !cleanNote) {
    return res.status(400).json({ error: "Escribí algo para compartir con la comunidad" });
  }

  const check = await Check.create({
    userId: req.user.id,
    routineId: routineId || null,
    note: cleanNote || null,
    photoUrl: photoUrl || null,
    visibility: isPublic ? "publico" : "privado",
  });
  res.status(201).json({ check });
};

// Muro de la comunidad: solo checks publicos y con contenido real.
exports.community = async (req, res) => {
  const checks = await Check.findAll({
    where: {
      visibility: "publico",
      [Op.and]: [sqlWhere(fn("trim", col("note")), { [Op.ne]: "" })],
    },
    include: [
      { model: User, as: "user", attributes: ["id", "name", "avatarUrl"] },
      { model: Routine, as: "routine", attributes: ["id", "title"] },
    ],
    order: [["createdAt", "DESC"]],
    limit: 50,
  });
  res.json({ checks });
};

exports.mine = async (req, res) => {
  const checks = await Check.findAll({ where: { userId: req.user.id }, order: [["createdAt", "DESC"]] });
  res.json({ checks });
};
