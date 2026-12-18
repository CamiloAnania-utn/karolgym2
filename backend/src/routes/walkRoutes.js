const router = require("express").Router();
const ctrl = require("../controllers/walkController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.use(requireAuth);
router.post("/", wrap(ctrl.start));
router.put("/:id", wrap(ctrl.update));
router.get("/", wrap(ctrl.myWalks));

module.exports = router;
