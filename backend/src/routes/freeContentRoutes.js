const router = require("express").Router();
const ctrl = require("../controllers/freeContentController");
const { attachUserIfPresent } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.get("/", wrap(ctrl.list));
router.get("/:id", attachUserIfPresent, wrap(ctrl.get));

module.exports = router;
