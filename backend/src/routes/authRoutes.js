const router = require("express").Router();
const ctrl = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.post("/register", wrap(ctrl.register));
router.post("/login", wrap(ctrl.login));
router.get("/me", requireAuth, wrap(ctrl.me));

module.exports = router;
