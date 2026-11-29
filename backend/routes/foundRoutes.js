const express = require("express");
const router = express.Router();
const multer = require("multer");
const loggerMiddleware = require("../middlewares/loggerMiddleware");
const rateLimiterMiddleware = require("../middlewares/rateLimitMiddleware");
const foundController = require("../controllers/foundController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(new Error("File harus JPG, PNG, atau WEBP."));
  },
});
const uploadImage = (req, res, next) => upload.single("image")(req, res, err => {
  if (err) return res.status(400).json({ success: false, message: err.code === "LIMIT_FILE_SIZE" ? "Ukuran foto maksimal 5 MB." : err.message });
  next();
});

router.use(loggerMiddleware);
router.post("/", uploadImage, foundController.createFound);
router.get("/", foundController.getAllFounds);
router.get("/:id", foundController.getFoundById);
router.post("/classify", rateLimiterMiddleware, uploadImage, foundController.classifyImage);
module.exports = router;
