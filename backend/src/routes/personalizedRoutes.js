const router = require("express").Router();
const ctrl = require("../controllers/personalizedController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.use(requireAuth);
router.post("/", wrap(ctrl.request));
router.get("/mias", wrap(ctrl.mine));

module.exports = router;
