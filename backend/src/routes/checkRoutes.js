const router = require("express").Router();
const multer = require("multer");
const ctrl = require("../controllers/checkController");
const { requireAuth } = require("../middleware/auth");
const wrap = require("../middleware/asyncHandler");

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 10, fieldSize: 10 * 1024 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(new Error("La foto debe ser JPG, PNG, WebP o GIF"));
    }
    cb(null, true);
  },
});

function receiveCheckPhoto(req, res, next) {
  uploadPhoto.single("photo")(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "La foto no puede superar los 8 MB" });
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({ error: "Solo podés subir una foto por check" });
      }
      return res.status(400).json({ error: "No pudimos recibir la foto" });
    }
    if (err.message === "La foto debe ser JPG, PNG, WebP o GIF") {
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).json({ error: "No pudimos recibir la foto" });
  });
}

router.get("/comunidad", wrap(ctrl.community));
router.use(requireAuth);
router.post("/", receiveCheckPhoto, wrap(ctrl.create));
router.get("/mios", wrap(ctrl.mine));
router.get("/:id/photo", wrap(ctrl.photo));

module.exports = router;
