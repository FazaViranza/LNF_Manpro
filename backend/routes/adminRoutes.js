const express = require("express");
const router = express.Router();
const multer = require("multer");
const loggerMiddleware = require("../middlewares/loggerMiddleware");
const { verifyAdminToken } = require("../middlewares/authMiddleware");
const adminController = require("../controllers/adminController");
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
router.post("/auth/login", adminController.loginAdmin);
router.use(verifyAdminToken);
router.get("/founds", adminController.adminGetAllFounds);
router.get("/founds/:id", adminController.adminGetFoundById);
router.post("/founds", uploadImage, adminController.adminCreateFound);
router.put("/founds/:id", uploadImage, adminController.adminUpdateFound);
router.patch("/founds/:id/approve", adminController.approveFound);
router.patch("/founds/:id/reject", adminController.rejectFound);
router.delete("/founds/:id", adminController.adminDeleteFound);
module.exports = router;
