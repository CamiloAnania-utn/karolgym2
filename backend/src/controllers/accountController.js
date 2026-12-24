const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const { UserPack, SubPack, Pack, Routine, Favorite, FreeContent, CompletedWorkout, User, NotificationSetting } = require("../models");
const { getUserProgressSummary, getNextSuggestedRoutine } = require("../services/progressService");

exports.getProfile = async (req, res) => {
  const setting = await NotificationSetting.findOne({ where: { userId: req.user.id } });
  res.json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      avatarUrl: req.user.avatarUrl,
      phone: req.user.phone,
    },
    notificationSetting: setting,
  });
};

exports.updateProfile = async (req, res) => {
  const { name, phone, avatarUrl } = req.body;
  const user = await User.findByPk(req.user.id);
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  await user.save();
  res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone, avatarUrl: user.avatarUrl } });
};

// Cambio de contraseña para clientas (por ejemplo, al reemplazar la temporal que crea Karol).
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
    return res.status(400).json({ error: "Completá la contraseña actual y la nueva" });
  }
  if (newPassword.length < 6 || newPassword.length > 100) {
    return res.status(400).json({ error: "La nueva contraseña debe tener entre 6 y 100 caracteres" });
  }
  const user = await User.findByPk(req.user.id);
  if (!user) return res.status(404).json({ error: "Usuaria no encontrada" });
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) return res.status(400).json({ error: "La contraseña actual no es correcta" });
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ ok: true });
};

exports.updateNotificationSettings = async (req, res) => {
  const { nightBeforeReminder, sameDayReminder, reminderTime } = req.body;
  const [setting] = await NotificationSetting.findOrCreate({ where: { userId: req.user.id } });
  if (nightBeforeReminder !== undefined) setting.nightBeforeReminder = nightBeforeReminder;
  if (sameDayReminder !== undefined) setting.sameDayReminder = sameDayReminder;
  if (reminderTime) setting.reminderTime = reminderTime;
  await setting.save();
  res.json({ notificationSetting: setting });
};

// Packs activos del usuario (puede tener varios combinados en su calendario).
exports.myActivePacks = async (req, res) => {
  const userPacks = await UserPack.findAll({
    where: { userId: req.user.id, active: true },
    include: [
      {
        model: SubPack,
        as: "subPack",
        include: [{ model: Pack, as: "pack" }, { model: Routine, as: "routines" }],
      },
    ],
    order: [["activatedAt", "DESC"]],
  });
  const activePacks = userPacks.map((userPack) => {
    const plain = userPack.toJSON();
    if (plain.subPack) {
      plain.subPack.routines = (plain.subPack.routines || [])
        .filter((routine) => routine.isActive !== false)
        .sort((a, b) => Number(a.order) - Number(b.order));
    }
    return plain;
  });
  res.json({ activePacks });
};

exports.myFavorites = async (req, res) => {
  const favorites = await Favorite.findAll({ where: { userId: req.user.id }, order: [["createdAt", "DESC"]] });

  const freeContentIds = favorites.filter((f) => f.contentType === "free_content").map((f) => f.contentId);
  const activityRoutineIds = favorites.filter((f) => f.contentType === "routine").map((f) => f.contentId);

  const [freeContents, routines] = await Promise.all([
    freeContentIds.length ? FreeContent.findAll({ where: { id: freeContentIds } }) : [],
    activityRoutineIds.length ? Routine.findAll({ where: { id: activityRoutineIds, isActive: true } }) : [],
  ]);

  res.json({ freeContents, routines });
};

exports.addFavorite = async (req, res) => {
  const { contentType, contentId } = req.body;
  if (!["free_content", "routine"].includes(contentType) || !contentId) {
    return res.status(400).json({ error: "Datos invalidos" });
  }
  const [favorite] = await Favorite.findOrCreate({
    where: { userId: req.user.id, contentType, contentId },
  });
  res.status(201).json({ favorite });
};

exports.removeFavorite = async (req, res) => {
  await Favorite.destroy({ where: { userId: req.user.id, id: req.params.id } });
  res.status(204).send();
};

// Historial / progreso
exports.myHistory = async (req, res) => {
  const completed = await CompletedWorkout.findAll({
    where: { userId: req.user.id },
    include: [{ model: Routine, as: "routine", include: [{ model: SubPack, as: "subPack" }] }],
    order: [["completedAt", "DESC"]],
  });
  res.json({ completed });
};

exports.completeWorkout = async (req, res) => {
  const { routineId } = req.body;
  if (!routineId) return res.status(400).json({ error: "Falta routineId" });

  const routine = await Routine.findByPk(routineId, {
    include: [{ model: SubPack, as: "subPack" }],
  });
  if (!routine || routine.isActive === false) {
    return res.status(404).json({ error: "Rutina no disponible" });
  }

  // Misma regla de acceso que al reproducir la rutina: pack activo o Dia 1 (preview).
  // Los planes privados siempre requieren el pack activo.
  const activation = await UserPack.findOne({
    where: { userId: req.user.id, subPackId: routine.subPackId, active: true },
  });
  if (!activation) {
    const isPublicPreview = routine.order === 1 && routine.subPack?.isPublished === true;
    if (!isPublicPreview) return res.status(403).json({ error: "No tenés acceso a esta rutina" });
  }

  // Evitamos duplicados infinitos: una rutina se marca como completada una vez por dia.
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);
  const existing = await CompletedWorkout.findOne({
    where: {
      userId: req.user.id,
      routineId: routine.id,
      completedAt: { [Op.gte]: startOfDay, [Op.lt]: endOfDay },
    },
    order: [["completedAt", "DESC"]],
  });
  if (existing) return res.json({ completed: existing, alreadyCompleted: true });

  const record = await CompletedWorkout.create({ userId: req.user.id, routineId: routine.id });
  res.status(201).json({ completed: record });
};

// Comentario de desempeño que la usuaria deja al terminar el entrenamiento.
exports.updateWorkoutComment = async (req, res) => {
  const record = await CompletedWorkout.findOne({ where: { id: req.params.id, userId: req.user.id } });
  if (!record) return res.status(404).json({ error: "Entrenamiento no encontrado" });

  const { comment } = req.body;
  if (comment !== null && comment !== undefined && typeof comment !== "string") {
    return res.status(400).json({ error: "El comentario no es válido" });
  }
  const normalized = typeof comment === "string" ? comment.trim() : "";
  if (normalized.length > 1000) {
    return res.status(400).json({ error: "El comentario no puede superar los 1000 caracteres" });
  }
  record.comment = normalized || null;
  await record.save();
  res.json({ completed: record });
};

// Resumen de progreso (total completados + racha de semanas), calculado en el backend.
exports.progressSummary = async (req, res) => {
  const summary = await getUserProgressSummary(req.user.id);
  res.json(summary);
};

// Siguiente rutina sugerida ("Segui donde dejaste"). Devuelve { routine } o { routine: null }.
exports.nextRoutine = async (req, res) => {
  const routine = await getNextSuggestedRoutine(req.user.id);
  res.json({ routine });
};
