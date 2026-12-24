const router = require("express").Router();
const ctrl = require("../controllers/adminController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.use(requireAuth, requireAdmin);

// Packs
router.get("/packs", wrap(ctrl.listAllPacks));
router.post("/packs", wrap(ctrl.createPack));
router.put("/packs/:id", wrap(ctrl.updatePack));
router.delete("/packs/:id", wrap(ctrl.deletePack));

// SubPacks
router.post("/sub-packs", wrap(ctrl.createSubPack));
router.put("/sub-packs/:id", wrap(ctrl.updateSubPack));
router.delete("/sub-packs/:id", wrap(ctrl.deleteSubPack));

// Rutinas
router.post("/rutinas", wrap(ctrl.createRoutine));
router.put("/rutinas/:id", wrap(ctrl.updateRoutine));
router.delete("/rutinas/:id", wrap(ctrl.deleteRoutine));
router.post("/rutinas/:id/duplicar", wrap(ctrl.duplicateRoutine));

// Duplicar subpack completo (con todas sus rutinas)
router.post("/sub-packs/:id/duplicar", wrap(ctrl.duplicateSubPack));

// Contenido gratuito
router.get("/contenido-gratis", wrap(ctrl.listAllFreeContent));
router.post("/contenido-gratis", wrap(ctrl.createFreeContent));
router.put("/contenido-gratis/:id", wrap(ctrl.updateFreeContent));
router.delete("/contenido-gratis/:id", wrap(ctrl.deleteFreeContent));

// Compras
router.get("/compras", wrap(ctrl.listPurchases));
router.post("/compras/:id/confirmar", wrap(ctrl.confirmPurchase));
router.post("/compras/:id/rechazar", wrap(ctrl.rejectPurchase));

// Usuarios / alumnos
router.get("/usuarios", wrap(ctrl.listUsers));
router.post("/usuarios", wrap(ctrl.createUser));
router.get("/usuarios/:id/plan-personalizado", wrap(ctrl.getPersonalizedPlan));
router.post("/usuarios/:id/plan-personalizado", wrap(ctrl.createPersonalizedPlan));
router.get("/usuarios/:id", wrap(ctrl.getUserDetail));
router.post("/usuarios/toggle-pack", wrap(ctrl.toggleUserPack));

// Personalizados
router.get("/personalizados", wrap(ctrl.listPersonalizedRequests));
router.put("/personalizados/:id", wrap(ctrl.updatePersonalizedRequest));

// Cupones
router.get("/cupones", wrap(ctrl.listCoupons));
router.post("/cupones", wrap(ctrl.createCoupon));
router.put("/cupones/:id", wrap(ctrl.updateCoupon));
router.delete("/cupones/:id", wrap(ctrl.deleteCoupon));

// Pendientes (panel del dashboard)
router.get("/pendientes", wrap(ctrl.getPendientes));

// Estadisticas
router.get("/estadisticas", wrap(ctrl.stats));

module.exports = router;
