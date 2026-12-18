const router = require("express").Router();
const ctrl = require("../controllers/purchaseController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

router.use(requireAuth);
router.post("/", wrap(ctrl.createPurchase));
router.post("/previsualizar-precio", wrap(ctrl.previewPrice));
router.post("/:id/transferencia-enviada", wrap(ctrl.markTransferSent));
router.get("/mias", wrap(ctrl.myPurchases));

module.exports = router;
