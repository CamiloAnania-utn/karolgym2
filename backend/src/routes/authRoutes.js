const router = require("express").Router();
const ctrl = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

// Publicas (ver lista blanca en server.js)
router.post("/register", wrap(ctrl.register));
router.post("/login", wrap(ctrl.login));
router.get("/setup-status", wrap(ctrl.setupStatus));
router.post("/setup-admin", wrap(ctrl.setupAdmin));

// Requieren sesion
router.get("/me", requireAuth, wrap(ctrl.me));

module.exports = router;
