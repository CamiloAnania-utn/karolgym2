require("dotenv").config();
const bcrypt = require("bcryptjs");
const {
  sequelize, User, SubPack, Routine, UserPack, NotificationSetting, CompletedWorkout, RoutineWeightLog,
} = require("../models");

const DAYS_AGO = (days, hour = 18) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const DEMO_USERS = [
  { name: "Lucía Fernández", email: "lucia@demo.karolgym.com", phone: "+54 9 11 5555 0101", packs: ["inicial-2-dias"] },
  { name: "Martina López", email: "martina@demo.karolgym.com", phone: "+54 9 11 5555 0102", packs: ["inicial-3-dias"] },
  { name: "Sofía García", email: "sofia@demo.karolgym.com", phone: "+54 9 11 5555 0103", packs: ["inicial-2-dias", "base-3-dias"] },
  { name: "Camila Rodríguez", email: "camila@demo.karolgym.com", phone: "+54 9 11 5555 0104", packs: ["base-3-dias"] },
  { name: "Valentina Díaz", email: "valentina@demo.karolgym.com", phone: "+54 9 11 5555 0105", packs: [] },
];

async function seedDemoUsers() {
  const passwordHash = await bcrypt.hash("Demo1234!", 10);
  const subPacks = await SubPack.findAll({ where: { slug: DEMO_USERS.flatMap((user) => user.packs) } });
  const subPackBySlug = new Map(subPacks.map((subPack) => [subPack.slug, subPack]));

  for (const [userIndex, demo] of DEMO_USERS.entries()) {
    const [user] = await User.findOrCreate({
      where: { email: demo.email },
      defaults: { name: demo.name, phone: demo.phone, passwordHash, role: "user", createdAt: DAYS_AGO(40 - userIndex * 4) },
    });
    await NotificationSetting.findOrCreate({ where: { userId: user.id } });

    for (const slug of demo.packs) {
      const subPack = subPackBySlug.get(slug);
      if (!subPack) continue;
      const [userPack] = await UserPack.findOrCreate({
        where: { userId: user.id, subPackId: subPack.id },
        defaults: { active: true, activatedAt: DAYS_AGO(21) },
      });
      if (!userPack.active) {
        userPack.active = true;
        userPack.activatedAt = DAYS_AGO(21);
        await userPack.save();
      }

      const routine = await Routine.findOne({ where: { subPackId: subPack.id }, order: [["order", "ASC"]] });
      if (!routine) continue;
      for (const [offset, days] of [9, 3, 1].entries()) {
        await CompletedWorkout.findOrCreate({
          where: { userId: user.id, routineId: routine.id, completedAt: DAYS_AGO(days + userIndex, 18 + offset) },
        });
      }

      if (slug.includes("inicial")) {
        const records = [
          { exerciseName: "Sentadilla", previous: 16 + userIndex * 2, current: 18 + userIndex * 2, repetitions: 12 },
          { exerciseName: "Peso muerto", previous: 24 + userIndex * 2, current: 26 + userIndex * 2, repetitions: 10 },
          { exerciseName: "Press militar", previous: 8 + userIndex, current: 9 + userIndex, repetitions: 12 },
        ];
        for (const record of records) {
          for (const [period, days] of [["previous", 8], ["current", 1]]) {
            await RoutineWeightLog.findOrCreate({
              where: {
                userId: user.id,
                routineId: routine.id,
                exerciseName: record.exerciseName,
                weightKg: record[period],
                repetitions: record.repetitions,
                performedAt: DAYS_AGO(days),
              },
            });
          }
        }
      }
    }
  }

  console.log("✅ Datos demo de usuarias cargados sin borrar datos existentes");
  console.log("   Acceso demo: cualquier email @demo.karolgym.com / Demo1234!");
}

seedDemoUsers()
  .catch((error) => {
    console.error("❌ Error al cargar usuarias demo:", error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
