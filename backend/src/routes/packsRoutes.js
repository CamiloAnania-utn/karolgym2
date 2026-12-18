const router = require("express").Router();
const ctrl = require("../controllers/packsController");
const { attachUserIfPresent, requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.get("/", wrap(ctrl.listPacks));
router.get("/sub-packs/:id", attachUserIfPresent, wrap(ctrl.getSubPack));
router.get("/routines/:id", requireAuth, wrap(ctrl.getRoutine));
router.get("/:slug", wrap(ctrl.getPackBySlug));

module.exports = router;
