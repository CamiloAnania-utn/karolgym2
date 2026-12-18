const router = require("express").Router();
const ctrl = require("../controllers/accountController");
const weightCtrl = require("../controllers/weightController");
const { requireAuth } = require("../middleware/auth");

router.use(requireAuth);
router.get("/perfil", ctrl.getProfile);
router.put("/perfil", ctrl.updateProfile);
router.put("/notificaciones", ctrl.updateNotificationSettings);
router.get("/packs-activos", ctrl.myActivePacks);
router.get("/favoritos", ctrl.myFavorites);
router.post("/favoritos", ctrl.addFavorite);
router.delete("/favoritos/:id", ctrl.removeFavorite);
router.get("/historial", ctrl.myHistory);
router.post("/historial", ctrl.completeWorkout);
router.get("/progreso", ctrl.progressSummary);
router.get("/siguiente-rutina", ctrl.nextRoutine);
router.get("/rutinas/:routineId/pesos", weightCtrl.listRoutineWeights);
router.post("/rutinas/:routineId/pesos", weightCtrl.createRoutineWeight);
router.post("/rutinas/:routineId/entreno", weightCtrl.finishWorkout);
router.delete("/pesos/:id", weightCtrl.deleteRoutineWeight);

module.exports = router;
