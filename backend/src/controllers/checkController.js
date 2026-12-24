const { Op, fn, col, where: sqlWhere } = require("sequelize");
const { Check, User, Routine } = require("../models");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === "string" && UUID_REGEX.test(value);
}

// Valida el contenido real del archivo (no confia solo en el Content-Type que envia el navegador).
function detectImageMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") return "image/gif";
  return null;
}

function serializeCheck(check) {
  const plain = typeof check.toJSON === "function" ? check.toJSON() : { ...check };
  const { photoData, ...rest } = plain;
  return { ...rest, hasPhoto: Boolean(photoData || rest.photoMime) };
}

exports.create = async (req, res) => {
  const { routineId, note, photoUrl, visibility } = req.body;
  const cleanNote = typeof note === "string" ? note.trim() : "";
  const isPublic = visibility === "publico";

  if (cleanNote.length > 255) {
    return res.status(400).json({ error: "El check no puede superar los 255 caracteres" });
  }
  // Todo check necesita texto (tanto público como privado): no se permiten envíos vacíos.
  if (!cleanNote) {
    return res.status(400).json({
      error: isPublic
        ? "Escribí algo para compartir con la comunidad"
        : "Escribí algo para guardar tu check",
    });
  }
  if (routineId !== undefined && routineId !== null && routineId !== "" && !isUuid(routineId)) {
    return res.status(400).json({ error: "La rutina indicada no es válida" });
  }

  let uploadedPhoto = null;
  if (req.file) {
    const mime = detectImageMime(req.file.buffer);
    if (!mime) {
      return res.status(400).json({ error: "El archivo no es una imagen válida" });
    }
    uploadedPhoto = { photoData: req.file.buffer, photoMime: mime };
  }

  let legacyPhotoUrl = null;
  if (!uploadedPhoto && typeof photoUrl === "string" && photoUrl.trim()) {
    const cleanPhotoUrl = photoUrl.trim();
    if (cleanPhotoUrl.length > 500 || !/^https?:\/\//i.test(cleanPhotoUrl)) {
      return res.status(400).json({ error: "El link de la foto no es válido" });
    }
    legacyPhotoUrl = cleanPhotoUrl;
  }

  const check = await Check.create({
    userId: req.user.id,
    routineId: routineId || null,
    note: cleanNote,
    photoUrl: legacyPhotoUrl,
    photoData: uploadedPhoto?.photoData || null,
    photoMime: uploadedPhoto?.photoMime || null,
    visibility: isPublic ? "publico" : "privado",
  });
  res.status(201).json({ check: serializeCheck(check) });
};

// Muro de la comunidad: solo checks publicos y con contenido real.
exports.community = async (req, res) => {
  const checks = await Check.findAll({
    where: {
      visibility: "publico",
      [Op.and]: [sqlWhere(fn("trim", col("note")), { [Op.ne]: "" })],
    },
    attributes: { exclude: ["photoData"] },
    include: [
      { model: User, as: "user", attributes: ["id", "name", "avatarUrl"] },
      { model: Routine, as: "routine", attributes: ["id", "title"] },
    ],
    order: [["createdAt", "DESC"]],
    limit: 50,
  });
  res.json({ checks: checks.map(serializeCheck) });
};

exports.mine = async (req, res) => {
  const checks = await Check.findAll({
    where: { userId: req.user.id },
    attributes: { exclude: ["photoData"] },
    order: [["createdAt", "DESC"]],
  });
  res.json({ checks: checks.map(serializeCheck) });
};

// Entrega la foto guardada en la base. Las privadas solo las ve su duena (o admin).
exports.photo = async (req, res) => {
  const { id } = req.params;
  if (!isUuid(id)) return res.status(404).json({ error: "Foto no encontrada" });

  const check = await Check.findByPk(id, {
    attributes: ["id", "userId", "visibility", "photoData", "photoMime"],
  });
  if (!check || !check.photoData) return res.status(404).json({ error: "Foto no encontrada" });

  const canView =
    check.visibility === "publico" || check.userId === req.user.id || req.user.role === "admin";
  if (!canView) return res.status(404).json({ error: "Foto no encontrada" });

  res.set("Content-Type", check.photoMime || "image/jpeg");
  res.set("Cache-Control", "private, max-age=3600");
  res.set("X-Content-Type-Options", "nosniff");
  res.send(check.photoData);
};
