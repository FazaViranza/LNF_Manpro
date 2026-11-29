const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
const initDatabase = require("./database/initDb");
const foundRoutes = require("./routes/foundRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));
app.get("/", (req, res) => res.json({
  status: "Backend API Lost & Found is running",
  database: `PostgreSQL (${process.env.DB_NAME || "found_reports"})`,
  endpoints: { founds: "/api/founds", founds_classify: "/api/founds/classify", admin: "/api/admin" },
}));
app.use("/api/classify", (req, res, next) => { req.url = "/classify"; foundRoutes(req, res, next); });
app.use("/api/founds", foundRoutes);
app.use("/api/admin", adminRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: `Endpoint ${req.originalUrl} tidak ditemukan.` }));
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err.stack);
  res.status(500).json({ success: false, message: "Terjadi kesalahan internal pada server." });
});
const startServer = async () => {
  try {
    await initDatabase();
    app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
  } catch (error) { console.error("Gagal memulai server:", error.message); }
};
startServer();
module.exports = app;
