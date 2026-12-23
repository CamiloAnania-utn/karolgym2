const router = require("express").Router();
const ctrl = require("../controllers/accountController");
const weightCtrl = require("../controllers/weightController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.use(requireAuth);
router.get("/perfil", wrap(ctrl.getProfile));
router.put("/perfil", wrap(ctrl.updateProfile));
router.put("/password", wrap(ctrl.changePassword));
router.put("/notificaciones", wrap(ctrl.updateNotificationSettings));
router.get("/packs-activos", wrap(ctrl.myActivePacks));
router.get("/favoritos", wrap(ctrl.myFavorites));
router.post("/favoritos", wrap(ctrl.addFavorite));
router.delete("/favoritos/:id", wrap(ctrl.removeFavorite));
router.get("/historial", wrap(ctrl.myHistory));
router.post("/historial", wrap(ctrl.completeWorkout));
router.put("/historial/:id/comentario", wrap(ctrl.updateWorkoutComment));
router.get("/progreso", wrap(ctrl.progressSummary));
router.get("/siguiente-rutina", wrap(ctrl.nextRoutine));
router.get("/rutinas/:routineId/pesos", wrap(weightCtrl.listRoutineWeights));
router.post("/rutinas/:routineId/pesos", wrap(weightCtrl.createRoutineWeight));
router.post("/rutinas/:routineId/entreno", wrap(weightCtrl.finishWorkout));
router.delete("/pesos/:id", wrap(weightCtrl.deleteRoutineWeight));

module.exports = router;
