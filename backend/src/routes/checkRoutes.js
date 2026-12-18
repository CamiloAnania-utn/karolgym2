const router = require("express").Router();
const ctrl = require("../controllers/checkController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.get("/comunidad", wrap(ctrl.community));
router.use(requireAuth);
router.post("/", wrap(ctrl.create));
router.get("/mios", wrap(ctrl.mine));

module.exports = router;
