const { Op } = require("sequelize");
const slugify = require("slugify");
const bcrypt = require("bcryptjs");
const {
  sequelize, Pack, SubPack, Routine, FreeContent, Purchase, UserPack, User,
  PersonalizedRequest, CompletedWorkout, Favorite, Coupon, NotificationSetting,
} = require("../models");
const { normalizeYouTubeUrl } = require("../utils/youtube");

const LEVELS = ["inicial", "intermedio", "avanzado"];
const REQUEST_STATUSES = ["pendiente", "aprobado", "rechazado", "activo"];
const DISCOUNT_TYPES = ["porcentaje", "fijo"];

function badRequest(res, message, status = 400) {
  return res.status(status).json({ error: message });
}

function withStatus(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseOrder(value, { min = 0 } = {}) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= 9999 ? number : null;
}

function parseBoolean(value) {
  return typeof value === "boolean" ? value : null;
}

// Ejercicios planificados de una rutina: [{ name, sets, videoUrl? }]. Se guardan como JSONB.
// videoUrl es opcional: link de YouTube (normalmente un Short) con la tecnica del ejercicio.
const MAX_ROUTINE_EXERCISES = 40;
const MAX_ROUTINE_SETS = 20;

function parseRoutineExercises(value) {
  if (!Array.isArray(value)) throw withStatus("Los ejercicios deben ser una lista", 400);
  if (value.length > MAX_ROUTINE_EXERCISES) {
    throw withStatus(`La rutina no puede tener más de ${MAX_ROUTINE_EXERCISES} ejercicios`, 400);
  }
  return value.map((item, index) => {
    const name = String(item?.name || "").trim();
    if (!name || name.length > 120) {
      throw withStatus(`El ejercicio ${index + 1} necesita un nombre válido (hasta 120 caracteres)`, 400);
    }
    const sets = Number(item?.sets);
    if (!Number.isInteger(sets) || sets < 1 || sets > MAX_ROUTINE_SETS) {
      throw withStatus(`El ejercicio "${name}" debe tener entre 1 y ${MAX_ROUTINE_SETS} series`, 400);
    }
    const rawVideo = item?.videoUrl === undefined || item?.videoUrl === null ? "" : String(item.videoUrl).trim();
    let videoUrl = null;
    if (rawVideo) {
      videoUrl = normalizeYouTubeUrl(rawVideo);
      if (!videoUrl) {
        throw withStatus(`El video de "${name}" no es un link válido de YouTube`, 400);
      }
    }
    return videoUrl ? { name, sets, videoUrl } : { name, sets };
  });
}

async function nextOrder(Model, where) {
  const max = await Model.max("order", { where });
  return (Number.isFinite(Number(max)) ? Number(max) : 0) + 1;
}

async function assertUniqueRoutineOrder(subPackId, order, excludeId = null) {
  const where = { subPackId, order };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  const existing = await Routine.findOne({ where });
  if (existing) throw withStatus("Ya existe una rutina con ese orden en esta versión", 409);
}

async function assertUniqueSubPackOrder(packId, order, excludeId = null) {
  const where = { packId, order };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  const existing = await SubPack.findOne({ where });
  if (existing) throw withStatus("Ya existe una versión con ese orden en este pack", 409);
}

// ---- Packs ----
exports.createPack = async (req, res) => {
  const { name, description, coverImageUrl, isPublished, order } = req.body;
  const cleanName = String(name || "").trim();
  if (!cleanName || cleanName.length > 120) return badRequest(res, "Ingresá un nombre válido");
  let parsedOrder;
  if (order === undefined || order === null || order === "") parsedOrder = await nextOrder(Pack, {});
  else {
    parsedOrder = parseOrder(order, { min: 0 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 0");
  }
  const published = isPublished === undefined ? false : parseBoolean(isPublished);
  if (published === null) return badRequest(res, "isPublished debe ser verdadero o falso");

  const slug = slugify(cleanName, { lower: true, strict: true });
  const pack = await Pack.create({
    name: cleanName,
    slug,
    description: description || null,
    coverImageUrl: coverImageUrl || null,
    isPublished: published,
    order: parsedOrder,
  });
  res.status(201).json({ pack });
};

exports.updatePack = async (req, res) => {
  const pack = await Pack.findByPk(req.params.id);
  if (!pack) return badRequest(res, "No encontrado", 404);
  const { name, description, coverImageUrl, isPublished, order } = req.body;

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (!cleanName || cleanName.length > 120) return badRequest(res, "Ingresá un nombre válido");
    pack.name = cleanName;
    pack.slug = slugify(cleanName, { lower: true, strict: true });
  }
  if (description !== undefined) pack.description = description || null;
  if (coverImageUrl !== undefined) pack.coverImageUrl = coverImageUrl || null;
  if (isPublished !== undefined) {
    const published = parseBoolean(isPublished);
    if (published === null) return badRequest(res, "isPublished debe ser verdadero o falso");
    pack.isPublished = published;
  }
  if (order !== undefined) {
    const parsedOrder = parseOrder(order, { min: 0 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 0");
    pack.order = parsedOrder;
  }
  await pack.save();
  res.json({ pack });
};

exports.deletePack = async (req, res) => {
  await Pack.destroy({ where: { id: req.params.id } });
  res.status(204).send();
};

exports.listAllPacks = async (req, res) => {
  const packs = await Pack.findAll({
    include: [{
      model: SubPack,
      as: "subPacks",
      include: [{ model: Routine, as: "routines", separate: true, order: [["order", "ASC"]] }],
    }],
    order: [["order", "ASC"], [{ model: SubPack, as: "subPacks" }, "order", "ASC"]],
  });
  res.json({ packs });
};

// ---- SubPacks ----
exports.createSubPack = async (req, res) => {
  const { packId, name, level, daysPerWeek, price, description, objective, isPublished, order } = req.body;
  const cleanName = String(name || "").trim();
  if (!packId || !cleanName) return badRequest(res, "Faltan datos obligatorios");
  if (!LEVELS.includes(level)) return badRequest(res, "El nivel no es válido");
  const days = Number(daysPerWeek);
  if (!Number.isInteger(days) || days < 1 || days > 7) return badRequest(res, "Los días por semana deben ser un entero entre 1 y 7");
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount < 0 || amount > 99999999) return badRequest(res, "Ingresá un precio válido");

  const pack = await Pack.findByPk(packId);
  if (!pack) return badRequest(res, "Pack no encontrado", 404);

  let parsedOrder;
  if (order === undefined || order === null || order === "") parsedOrder = await nextOrder(SubPack, { packId });
  else {
    parsedOrder = parseOrder(order, { min: 1 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 1");
  }
  await assertUniqueSubPackOrder(packId, parsedOrder);

  const published = isPublished === undefined ? false : parseBoolean(isPublished);
  if (published === null) return badRequest(res, "isPublished debe ser verdadero o falso");

  const slug = slugify(cleanName, { lower: true, strict: true });
  const subPack = await SubPack.create({
    packId,
    name: cleanName,
    slug,
    level,
    daysPerWeek: days,
    price: amount,
    description: description || null,
    objective: objective || null,
    isPublished: published,
    order: parsedOrder,
  });
  res.status(201).json({ subPack });
};

exports.updateSubPack = async (req, res) => {
  const subPack = await SubPack.findByPk(req.params.id);
  if (!subPack) return badRequest(res, "No encontrado", 404);
  const fields = ["name", "level", "daysPerWeek", "price", "description", "objective", "isPublished", "order"];

  if (req.body.name !== undefined) {
    const cleanName = String(req.body.name).trim();
    if (!cleanName || cleanName.length > 120) return badRequest(res, "Ingresá un nombre válido");
    subPack.name = cleanName;
    subPack.slug = slugify(cleanName, { lower: true, strict: true });
  }
  if (req.body.level !== undefined) {
    if (!LEVELS.includes(req.body.level)) return badRequest(res, "El nivel no es válido");
    subPack.level = req.body.level;
  }
  if (req.body.daysPerWeek !== undefined) {
    const days = Number(req.body.daysPerWeek);
    if (!Number.isInteger(days) || days < 1 || days > 7) return badRequest(res, "Los días por semana deben ser un entero entre 1 y 7");
    subPack.daysPerWeek = days;
  }
  if (req.body.price !== undefined) {
    const amount = Number(req.body.price);
    if (!Number.isFinite(amount) || amount < 0 || amount > 99999999) return badRequest(res, "Ingresá un precio válido");
    subPack.price = amount;
  }
  if (req.body.description !== undefined) subPack.description = req.body.description || null;
  if (req.body.objective !== undefined) subPack.objective = req.body.objective || null;
  if (req.body.isPublished !== undefined) {
    const published = parseBoolean(req.body.isPublished);
    if (published === null) return badRequest(res, "isPublished debe ser verdadero o falso");
    subPack.isPublished = published;
  }
  if (req.body.order !== undefined) {
    const parsedOrder = parseOrder(req.body.order, { min: 1 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 1");
    if (parsedOrder !== subPack.order) await assertUniqueSubPackOrder(subPack.packId, parsedOrder, subPack.id);
    subPack.order = parsedOrder;
  }
  await subPack.save();
  res.json({ subPack });
};

exports.deleteSubPack = async (req, res) => {
  await SubPack.destroy({ where: { id: req.params.id } });
  res.status(204).send();
};

// ---- Routines (rutina = un video por dia) ----
exports.createRoutine = async (req, res) => {
  const {
    subPackId, title, videoUrl, description, durationMinutes, equipment, level, objective, categories, order,
    exercises,
  } = req.body;
  const cleanTitle = String(title || "").trim();
  if (!subPackId || !cleanTitle) return badRequest(res, "Faltan datos obligatorios");

  const subPack = await SubPack.findByPk(subPackId);
  if (!subPack) return badRequest(res, "Subpack no encontrado", 404);

  let parsedOrder;
  if (order === undefined || order === null || order === "") parsedOrder = await nextOrder(Routine, { subPackId });
  else {
    parsedOrder = parseOrder(order, { min: 1 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 1");
  }
  await assertUniqueRoutineOrder(subPackId, parsedOrder);

  let duration = null;
  if (durationMinutes !== undefined && durationMinutes !== null && durationMinutes !== "") {
    duration = Number(durationMinutes);
    if (!Number.isInteger(duration) || duration < 0 || duration > 1000) return badRequest(res, "La duración debe ser un entero válido");
  }
  if (categories !== undefined && !Array.isArray(categories)) return badRequest(res, "Las categorías deben ser una lista");
  const routineExercises = exercises === undefined ? [] : parseRoutineExercises(exercises);

  const routine = await Routine.create({
    subPackId,
    title: cleanTitle,
    videoUrl: videoUrl || null,
    description: description || null,
    durationMinutes: duration,
    equipment: equipment || null,
    level: level || null,
    objective: objective || null,
    categories: categories || [],
    exercises: routineExercises,
    order: parsedOrder,
  });
  res.status(201).json({ routine });
};

exports.updateRoutine = async (req, res) => {
  const routine = await Routine.findByPk(req.params.id);
  if (!routine) return badRequest(res, "No encontrado", 404);

  if (req.body.title !== undefined) {
    const cleanTitle = String(req.body.title).trim();
    if (!cleanTitle || cleanTitle.length > 160) return badRequest(res, "Ingresá un título válido");
    routine.title = cleanTitle;
  }
  if (req.body.videoUrl !== undefined) routine.videoUrl = req.body.videoUrl || null;
  if (req.body.description !== undefined) routine.description = req.body.description || null;
  if (req.body.durationMinutes !== undefined) {
    if (req.body.durationMinutes === null || req.body.durationMinutes === "") routine.durationMinutes = null;
    else {
      const duration = Number(req.body.durationMinutes);
      if (!Number.isInteger(duration) || duration < 0 || duration > 1000) return badRequest(res, "La duración debe ser un entero válido");
      routine.durationMinutes = duration;
    }
  }
  if (req.body.equipment !== undefined) routine.equipment = req.body.equipment || null;
  if (req.body.level !== undefined) routine.level = req.body.level || null;
  if (req.body.objective !== undefined) routine.objective = req.body.objective || null;
  if (req.body.categories !== undefined) {
    if (!Array.isArray(req.body.categories)) return badRequest(res, "Las categorías deben ser una lista");
    routine.categories = req.body.categories;
  }
  if (req.body.exercises !== undefined) {
    routine.exercises = parseRoutineExercises(req.body.exercises);
  }
  if (req.body.isActive !== undefined) {
    const active = parseBoolean(req.body.isActive);
    if (active === null) return badRequest(res, "isActive debe ser verdadero o falso");
    routine.isActive = active;
  }
  if (req.body.order !== undefined) {
    const parsedOrder = parseOrder(req.body.order, { min: 1 });
    if (parsedOrder === null) return badRequest(res, "El orden debe ser un número entero mayor o igual a 1");
    if (parsedOrder !== routine.order) await assertUniqueRoutineOrder(routine.subPackId, parsedOrder, routine.id);
    routine.order = parsedOrder;
  }
  await routine.save();
  res.json({ routine });
};

exports.deleteRoutine = async (req, res) => {
  await Routine.destroy({ where: { id: req.params.id } });
  res.status(204).send();
};

// ---- Duplicar ----
exports.duplicateSubPack = async (req, res) => {
  const subPack = await SubPack.findByPk(req.params.id, { include: [{ model: Routine, as: "routines" }] });
  if (!subPack) return badRequest(res, "No encontrado", 404);

  const order = await nextOrder(SubPack, { packId: subPack.packId });
  const copy = await SubPack.create({
    packId: subPack.packId,
    name: `${subPack.name} (copia)`,
    slug: slugify(`${subPack.name} copia`, { lower: true, strict: true }),
    level: subPack.level,
    daysPerWeek: subPack.daysPerWeek,
    price: subPack.price,
    description: subPack.description,
    objective: subPack.objective,
    isPublished: false,
    order,
  });

  if (subPack.routines?.length) {
    // Las rutinas copiadas conservan su order dentro del NUEVO subpack (es unico alli).
    await Routine.bulkCreate(subPack.routines.map((r) => ({
      subPackId: copy.id,
      title: r.title,
      videoUrl: r.videoUrl,
      description: r.description,
      durationMinutes: r.durationMinutes,
      equipment: r.equipment,
      level: r.level,
      objective: r.objective,
      categories: r.categories,
      exercises: r.exercises,
      order: r.order,
    })));
  }

  res.status(201).json({ subPack: copy });
};

exports.duplicateRoutine = async (req, res) => {
  const routine = await Routine.findByPk(req.params.id);
  if (!routine) return badRequest(res, "No encontrado", 404);

  // No puede heredar el mismo order: se agrega al final del subpack.
  const order = await nextOrder(Routine, { subPackId: routine.subPackId });
  const copy = await Routine.create({
    subPackId: routine.subPackId,
    title: `${routine.title} (copia)`,
    videoUrl: routine.videoUrl,
    description: routine.description,
    durationMinutes: routine.durationMinutes,
    equipment: routine.equipment,
    level: routine.level,
    objective: routine.objective,
    categories: routine.categories,
    exercises: routine.exercises,
    isActive: routine.isActive,
    order,
  });

  res.status(201).json({ routine: copy });
};

// ---- Contenido gratuito ----
function freeContentFields(body, { partial = false } = {}) {
  const fields = {};
  if (!partial || body.title !== undefined) {
    const title = String(body.title || "").trim();
    if (!title || title.length > 160) return { error: "Ingresá un título válido" };
    fields.title = title;
  }
  if (!partial || body.category !== undefined) {
    const category = String(body.category || "").trim();
    if (!category || category.length > 60) return { error: "Ingresá una categoría válida" };
    fields.category = category;
  }
  if (!partial || body.videoUrl !== undefined) {
    const rawVideo = String(body.videoUrl || "").trim();
    if (!rawVideo) {
      if (!partial) return { error: "Ingresá la URL del video de YouTube Shorts" };
      fields.videoUrl = null;
    } else {
      const videoUrl = normalizeYouTubeUrl(rawVideo);
      if (!videoUrl) return { error: "La URL del video debe ser un link válido de YouTube" };
      fields.videoUrl = videoUrl;
    }
  }
  if (body.thumbnailUrl !== undefined) fields.thumbnailUrl = body.thumbnailUrl || null;
  if (body.description !== undefined) fields.description = body.description || null;
  if (body.durationMinutes !== undefined) {
    if (body.durationMinutes === null || body.durationMinutes === "") fields.durationMinutes = null;
    else {
      const duration = Number(body.durationMinutes);
      if (!Number.isInteger(duration) || duration < 0 || duration > 1000) return { error: "La duración debe ser un entero válido" };
      fields.durationMinutes = duration;
    }
  }
  return { fields };
}

exports.createFreeContent = async (req, res) => {
  const { fields, error } = freeContentFields(req.body);
  if (error) return badRequest(res, error);
  // El contenido gratuito se publica al guardarse: no hay estado borrador en el panel.
  const item = await FreeContent.create({ ...fields, isPublished: true });
  res.status(201).json({ item });
};

exports.updateFreeContent = async (req, res) => {
  const item = await FreeContent.findByPk(req.params.id);
  if (!item) return badRequest(res, "No encontrado", 404);
  const { fields, error } = freeContentFields(req.body, { partial: true });
  if (error) return badRequest(res, error);
  Object.assign(item, fields, { isPublished: true });
  await item.save();
  res.json({ item });
};

exports.deleteFreeContent = async (req, res) => {
  await FreeContent.destroy({ where: { id: req.params.id } });
  res.status(204).send();
};

exports.listAllFreeContent = async (req, res) => {
  const items = await FreeContent.findAll({ order: [["createdAt", "DESC"]] });
  res.json({ items });
};

// ---- Compras / activacion de packs ----
// Query compartida: la usan listPurchases y getPendientes para no duplicar logica.
function purchasesQuery(where) {
  return Purchase.findAll({
    where,
    include: [
      { model: User, as: "user", attributes: ["id", "name", "email"] },
      { model: SubPack, as: "subPack" },
      { model: Coupon, as: "coupon", attributes: ["id", "code"] },
    ],
    order: [["createdAt", "DESC"]],
  });
}

exports.listPurchases = async (req, res) => {
  const { status } = req.query;
  const purchases = await purchasesQuery(status ? { status } : {});
  res.json({ purchases });
};

// Confirmar pago (manual, ej. transferencia verificada) -> activa el pack para el usuario.
exports.confirmPurchase = async (req, res) => {
  const purchase = await sequelize.transaction(async (transaction) => {
    const found = await Purchase.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!found) throw withStatus("No encontrada", 404);
    if (found.status === "confirmado") throw withStatus("La compra ya estaba confirmada", 409);
    if (found.status === "rechazado") throw withStatus("No se puede confirmar una compra rechazada", 409);

    found.status = "confirmado";
    found.confirmedAt = new Date();
    await found.save({ transaction });

    const [userPack] = await UserPack.findOrCreate({
      where: { userId: found.userId, subPackId: found.subPackId },
      defaults: { purchaseId: found.id, active: true, activatedAt: new Date() },
      transaction,
    });
    if (!userPack.active || userPack.purchaseId !== found.id) {
      userPack.active = true;
      userPack.activatedAt = new Date();
      userPack.purchaseId = found.id;
      await userPack.save({ transaction });
    }
    return found;
  });

  res.json({ purchase });
};

exports.rejectPurchase = async (req, res) => {
  const purchase = await sequelize.transaction(async (transaction) => {
    const found = await Purchase.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!found) throw withStatus("No encontrada", 404);
    if (found.status === "confirmado") throw withStatus("No se puede rechazar una compra confirmada", 409);
    if (found.status === "rechazado") throw withStatus("La compra ya estaba rechazada", 409);

    found.status = "rechazado";
    await found.save({ transaction });

    // Si la compra habia consumido un cupon, se libera el uso.
    if (found.couponId) {
      await Coupon.decrement("usesCount", {
        by: 1,
        where: { id: found.couponId, usesCount: { [Op.gt]: 0 } },
        transaction,
      });
    }
    return found;
  });

  res.json({ purchase });
};

// ---- Usuarios / alumnos ----
// Karol crea la cuenta de una clienta con contraseña temporal desde el panel.
exports.createUser = async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPhone = String(phone || "").trim();
  if (!cleanName || cleanName.length > 120) return badRequest(res, "Ingresá un nombre válido");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 160) {
    return badRequest(res, "Ingresá un email válido");
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 100) {
    return badRequest(res, "La contraseña debe tener entre 6 y 100 caracteres");
  }
  if (cleanPhone.length > 40) return badRequest(res, "El teléfono es demasiado largo");

  const existing = await User.findOne({ where: { email: cleanEmail } });
  if (existing) return badRequest(res, "Ese email ya tiene una cuenta", 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    role: "user",
    phone: cleanPhone || null,
  });
  await NotificationSetting.create({ userId: user.id });

  res.status(201).json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone, createdAt: user.createdAt },
  });
};

exports.listUsers = async (req, res) => {
  const users = await User.findAll({
    attributes: ["id", "name", "email", "role", "phone", "createdAt"],
    order: [["createdAt", "DESC"]],
  });
  res.json({ users });
};

exports.getUserDetail = async (req, res) => {
  const user = await User.findByPk(req.params.id, {
    attributes: ["id", "name", "email", "role", "phone", "createdAt"],
  });
  if (!user) return badRequest(res, "No encontrado", 404);

  const [activePacks, completedWorkouts, requests, personalizedPack] = await Promise.all([
    UserPack.findAll({
      where: { userId: user.id, active: true },
      include: [{ model: SubPack, as: "subPack", include: [{ model: Pack, as: "pack" }] }],
    }),
    CompletedWorkout.count({ where: { userId: user.id } }),
    PersonalizedRequest.findAll({ where: { userId: user.id }, order: [["createdAt", "DESC"]] }),
    findPersonalizedPlan(user.id),
  ]);

  res.json({ user, activePacks, completedWorkoutsCount: completedWorkouts, personalizedRequests: requests, personalizedPack });
};

// Dar de baja/alta manual de un pack para un usuario (soporte).
exports.toggleUserPack = async (req, res) => {
  const { userId, subPackId, active } = req.body;
  if (!userId || !subPackId) return badRequest(res, "Faltan usuaria o pack");
  const [user, subPack] = await Promise.all([User.findByPk(userId), SubPack.findByPk(subPackId)]);
  if (!user || !subPack) return badRequest(res, "Usuaria o pack no encontrado", 404);

  const [userPack] = await UserPack.findOrCreate({ where: { userId, subPackId } });
  if (active !== undefined && typeof active !== "boolean") return badRequest(res, "active debe ser verdadero o falso");
  userPack.active = active !== undefined ? active : !userPack.active;
  if (userPack.active) userPack.activatedAt = new Date();
  await userPack.save();
  res.json({ userPack });
};

// ---- Plan personalizado privado (uno por clienta) ----
// Un solo pack privado por clienta (ownerUserId tiene índice único) con un subpack
// interno no publicado y todas las rutinas asignadas a lo largo del tiempo; cada
// rutina se habilita o deshabilita con isActive sin borrar su historial.
function findPersonalizedPlan(userId, transaction = null) {
  return Pack.findOne({
    where: { ownerUserId: userId, isPersonalized: true },
    include: [{
      model: SubPack,
      as: "subPacks",
      separate: true,
      order: [["order", "ASC"]],
      include: [{ model: Routine, as: "routines", separate: true, order: [["order", "ASC"]] }],
    }],
    order: [["order", "ASC"]],
    transaction,
  });
}

function normalizePersonalizedLevel(value) {
  const text = String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (text.includes("avanz")) return "avanzado";
  if (text.includes("interm") || text.includes("medio")) return "intermedio";
  return "inicial";
}

function parsePersonalizedDays(value) {
  const days = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isInteger(days) && days >= 1 && days <= 7 ? days : 3;
}

function personalizedSubPackFields(user, formData) {
  const data = formData && typeof formData === "object" ? formData : {};
  const objective = String(data.objetivo || "").trim().slice(0, 255);
  const description = String(data.comentarios || "").trim().slice(0, 1000);
  return {
    name: "Rutinas personalizadas",
    slug: `personalizado-${String(user.id).slice(0, 8)}`,
    level: normalizePersonalizedLevel(data.nivel),
    daysPerWeek: parsePersonalizedDays(data.diasDisponibles),
    price: 0,
    description: description || null,
    objective: objective || null,
    isPublished: false,
    order: 1,
  };
}

async function ensurePersonalizedPlan(user, request, transaction) {
  let pack = await Pack.findOne({ where: { ownerUserId: user.id, isPersonalized: true }, transaction });
  let created = false;

  if (!pack) {
    const base = slugify(String(user.name || ""), { lower: true, strict: true }) || "clienta";
    let slug = `personalizado-${base}-${String(user.id).slice(0, 8)}`;
    let suffix = 1;
    while (await Pack.findOne({ where: { slug }, transaction })) {
      slug = `personalizado-${base}-${String(user.id).slice(0, 8)}-${suffix}`;
      suffix += 1;
    }
    const maxOrder = await Pack.max("order", { transaction });
    const order = (Number.isFinite(Number(maxOrder)) ? Number(maxOrder) : 0) + 1;
    pack = await Pack.create({
      name: String(user.name || "").trim().slice(0, 120) || "Plan personalizado",
      slug,
      description: `Plan personalizado de ${user.name}`,
      isPublished: false,
      isPersonalized: true,
      ownerUserId: user.id,
      order,
    }, { transaction });
    created = true;
  }

  let subPack = await SubPack.findOne({
    where: { packId: pack.id },
    order: [["order", "ASC"]],
    transaction,
  });
  if (!subPack) {
    subPack = await SubPack.create({
      packId: pack.id,
      ...personalizedSubPackFields(user, request?.formData),
    }, { transaction });
  }

  const [userPack] = await UserPack.findOrCreate({
    where: { userId: user.id, subPackId: subPack.id },
    defaults: { active: true, activatedAt: new Date() },
    transaction,
  });
  if (!userPack.active) {
    userPack.active = true;
    userPack.activatedAt = new Date();
    await userPack.save({ transaction });
  }

  return { pack, subPack, created };
}

exports.getPersonalizedPlan = async (req, res) => {
  const user = await User.findByPk(req.params.id, { attributes: ["id", "name", "email", "role"] });
  if (!user) return badRequest(res, "Usuaria no encontrada", 404);
  const plan = await findPersonalizedPlan(user.id);
  res.json({ plan });
};

exports.createPersonalizedPlan = async (req, res) => {
  const { requestId } = req.body || {};
  const user = await User.findByPk(req.params.id, { attributes: ["id", "name", "email", "role"] });
  if (!user) return badRequest(res, "Usuaria no encontrada", 404);

  const result = await sequelize.transaction(async (transaction) => {
    let request = null;
    if (requestId) {
      request = await PersonalizedRequest.findOne({
        where: { id: requestId, userId: user.id },
        transaction,
      });
      if (!request) throw withStatus("La solicitud no pertenece a esta clienta", 404);
      if (!["aprobado", "activo"].includes(request.status)) {
        throw withStatus("Primero aprobá la solicitud para asignar el plan personalizado", 409);
      }
    }
    const prepared = await ensurePersonalizedPlan(user, request, transaction);
    if (request && request.status !== "activo") {
      request.status = "activo";
      await request.save({ transaction });
    }
    return prepared;
  });

  const plan = await findPersonalizedPlan(user.id);
  res.status(result.created ? 201 : 200).json({ plan, created: result.created });
};

// ---- Personalizados 1:1 ----
// Query compartida: la usan listPersonalizedRequests y getPendientes.
function personalizedRequestsQuery(where = {}) {
  return PersonalizedRequest.findAll({
    where,
    include: [{ model: User, as: "user", attributes: ["id", "name", "email"] }],
    order: [["createdAt", "DESC"]],
  });
}

exports.listPersonalizedRequests = async (req, res) => {
  const requests = await personalizedRequestsQuery();
  res.json({ requests });
};

// Pendientes para el panel del dashboard (compras por confirmar + personalizados sin responder).
exports.getPendientes = async (req, res) => {
  const [pendingPurchases, pendingPersonalizedRequests] = await Promise.all([
    purchasesQuery({ status: "pendiente" }),
    personalizedRequestsQuery({ status: "pendiente" }),
  ]);
  res.json({ pendingPurchases, pendingPersonalizedRequests });
};

exports.updatePersonalizedRequest = async (req, res) => {
  const request = await PersonalizedRequest.findByPk(req.params.id);
  if (!request) return badRequest(res, "No encontrada", 404);
  const { status, adminNotes } = req.body;
  if (status !== undefined) {
    if (!REQUEST_STATUSES.includes(status)) return badRequest(res, "Estado no válido");
    request.status = status;
  }
  if (adminNotes !== undefined) request.adminNotes = adminNotes || null;
  await request.save();
  res.json({ request });
};

// ---- Cupones ----
function couponFields(body, { partial = false } = {}) {
  const fields = {};
  if (!partial || body.code !== undefined) {
    if (typeof body.code !== "string" || !body.code.trim() || body.code.trim().length > 50) {
      return { error: "Ingresá un código de cupón válido" };
    }
    fields.code = body.code.trim();
  }
  if (!partial || body.discountType !== undefined) {
    if (!DISCOUNT_TYPES.includes(body.discountType)) return { error: "El tipo de descuento no es válido" };
    fields.discountType = body.discountType;
  }
  if (!partial || body.discountValue !== undefined) {
    const value = Number(body.discountValue);
    if (!Number.isFinite(value) || value < 0) return { error: "Ingresá un valor de descuento válido" };
    if (fields.discountType === "porcentaje" && value > 100) return { error: "El porcentaje no puede superar 100" };
    fields.discountValue = value;
  }
  if (body.maxUses !== undefined) {
    if (body.maxUses === null || body.maxUses === "") fields.maxUses = null;
    else {
      const maxUses = Number(body.maxUses);
      if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1000000) return { error: "Los usos máximos deben ser un entero positivo" };
      fields.maxUses = maxUses;
    }
  }
  if (body.validUntil !== undefined) {
    if (body.validUntil === null || body.validUntil === "") fields.validUntil = null;
    else {
      const date = new Date(body.validUntil);
      if (Number.isNaN(date.getTime())) return { error: "La fecha de vencimiento no es válida" };
      fields.validUntil = date;
    }
  }
  if (body.active !== undefined) {
    const active = parseBoolean(body.active);
    if (active === null) return { error: "active debe ser verdadero o falso" };
    fields.active = active;
  }
  return { fields };
}

exports.listCoupons = async (req, res) => {
  const items = await Coupon.findAll({ order: [["createdAt", "DESC"]] });
  res.json({ items });
};

exports.createCoupon = async (req, res) => {
  const { fields, error } = couponFields(req.body);
  if (error) return badRequest(res, error);
  const existing = await Coupon.findOne({ where: { code: fields.code } });
  if (existing) return badRequest(res, "Ya existe un cupón con ese código", 409);
  const coupon = await Coupon.create({
    code: fields.code,
    discountType: fields.discountType,
    discountValue: fields.discountValue,
    maxUses: fields.maxUses ?? null,
    validUntil: fields.validUntil ?? null,
    active: fields.active ?? true,
  });
  res.status(201).json({ coupon });
};

exports.updateCoupon = async (req, res) => {
  const coupon = await Coupon.findByPk(req.params.id);
  if (!coupon) return badRequest(res, "No encontrado", 404);
  const { fields, error } = couponFields(req.body, { partial: true });
  if (error) return badRequest(res, error);
  if (fields.code && fields.code !== coupon.code) {
    const existing = await Coupon.findOne({ where: { code: fields.code, id: { [Op.ne]: coupon.id } } });
    if (existing) return badRequest(res, "Ya existe un cupón con ese código", 409);
  }
  const mergedType = fields.discountType ?? coupon.discountType;
  const mergedValue = fields.discountValue ?? Number(coupon.discountValue);
  if (mergedType === "porcentaje" && mergedValue > 100) return badRequest(res, "El porcentaje no puede superar 100");
  // Lista blanca de campos: nunca se toca usesCount ni columnas internas desde req.body.
  Object.assign(coupon, fields);
  await coupon.save();
  res.json({ coupon });
};

exports.deleteCoupon = async (req, res) => {
  await Coupon.destroy({ where: { id: req.params.id } });
  res.status(204).send();
};

// ---- Estadisticas basicas ----
exports.stats = async (req, res) => {
  const [totalUsers, totalPurchasesConfirmed, totalRevenueRow, totalFavorites, totalCompleted] = await Promise.all([
    User.count(),
    Purchase.count({ where: { status: "confirmado" } }),
    Purchase.sum("amount", { where: { status: "confirmado" } }),
    Favorite.count(),
    CompletedWorkout.count(),
  ]);

  res.json({
    totalUsers,
    totalPurchasesConfirmed,
    totalRevenue: totalRevenueRow || 0,
    totalFavorites,
    totalCompletedWorkouts: totalCompleted,
  });
};
