const { Admin, Found } = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const saveAdminImage = async (file) => {
  if (!file) return null;
  const dir = path.join(__dirname, "../public/uploads");
  await fs.promises.mkdir(dir, { recursive: true });
  const ext = ({ "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" })[file.mimetype];
  if (!ext) throw new Error("Format gambar harus JPG, PNG, atau WEBP.");
  const filename = crypto.randomUUID() + ext;
  await fs.promises.writeFile(path.join(dir, filename), file.buffer);
  return "/uploads/" + filename;
};
const removeAdminImage = (imageUrl) => {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  fs.promises.unlink(path.join(__dirname, "../public", imageUrl.replace(/^\//, ""))).catch(() => {});
};

const loginAdmin = async (req, res) => {
  try {
    const { nama_admin, password } = req.body;
    if (!nama_admin || !password) return res.status(400).json({ success: false, message: "Nama admin dan password wajib diisi." });
    const admin = await Admin.findOne({ where: { nama_admin } });
    if (!admin || !(await bcrypt.compare(password, admin.password))) return res.status(401).json({ success: false, message: "Nama admin atau password salah." });
    const token = jwt.sign({ id: admin.id, nama_admin: admin.nama_admin }, process.env.JWT_SECRET, { expiresIn: "1d" });
    res.json({ success: true, message: "Login admin berhasil.", token, admin: { id: admin.id, nama_admin: admin.nama_admin } });
  } catch (error) {
    console.error("Error loginAdmin:", error.message);
    res.status(500).json({ success: false, message: "Gagal login admin." });
  }
};
const adminGetAllFounds = async (req, res) => {
  try { const founds = await Found.findAll({ order: [["created_at", "DESC"]] }); res.json({ success: true, count: founds.length, data: founds }); }
  catch { res.status(500).json({ success: false, message: "Gagal mengambil data laporan." }); }
};
const adminGetFoundById = async (req, res) => {
  try { const found = await Found.findByPk(req.params.id); if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." }); res.json({ success: true, data: found }); }
  catch { res.status(500).json({ success: false, message: "Gagal mengambil detail laporan." }); }
};
const adminCreateFound = async (req, res) => {
  let imageUrl;
  try {
    const { label, category, deskripsi, waktu_ditemukan, gedung_ditemukan, detail_lokasi, tempat_ditemukan, lokasi_penitipan, kontak_penemu } = req.body;
    if (!label?.trim() || !category?.trim() || !gedung_ditemukan?.trim() || !detail_lokasi?.trim()) return res.status(400).json({ success: false, message: "Nama, kategori, gedung, dan detail lokasi wajib diisi." });
    imageUrl = await saveAdminImage(req.file);
    const foundPlace = tempat_ditemukan || `${gedung_ditemukan.trim()} — ${detail_lokasi.trim()}`;
    const data = await Found.create({
      label: label.trim(), category: category.trim(), deskripsi: deskripsi || null,
      waktu_ditemukan: waktu_ditemukan || new Date(), gedung_ditemukan: gedung_ditemukan.trim(),
      detail_lokasi: detail_lokasi.trim(), tempat_ditemukan: foundPlace,
      lokasi_penitipan: lokasi_penitipan || null, kontak_penemu: kontak_penemu || null,
      image_url: imageUrl, status: "approved",
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    if (imageUrl) removeAdminImage(imageUrl);
    console.error("Error adminCreateFound:", error.message);
    res.status(500).json({ success: false, message: "Gagal menambahkan barang." });
  }
};
const adminUpdateFound = async (req, res) => {
  let newImageUrl;
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    const fields = ["label", "category", "deskripsi", "waktu_ditemukan", "gedung_ditemukan", "detail_lokasi", "tempat_ditemukan", "lokasi_penitipan", "kontak_penemu"];
    const patch = {}; fields.forEach(key => { if (req.body[key] !== undefined) patch[key] = req.body[key]; });
    if (req.file) {
      newImageUrl = await saveAdminImage(req.file);
      patch.image_url = newImageUrl;
    }
    await found.update(patch);
    if (newImageUrl) removeAdminImage(found.previous("image_url"));
    res.json({ success: true, data: found });
  } catch (error) {
    if (newImageUrl) removeAdminImage(newImageUrl);
    console.error("Error adminUpdateFound:", error.message);
    res.status(500).json({ success: false, message: "Gagal memperbarui barang." });
  }
};
const approveFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    if (!found.gedung_ditemukan || !found.detail_lokasi) return res.status(400).json({ success: false, message: "Laporan belum memiliki gedung dan detail lokasi dari penemu." });
    await found.update({ status: "approved" });
    res.json({ success: true, message: "Laporan disetujui dan tampil di katalog.", data: found });
  } catch { res.status(500).json({ success: false, message: "Gagal menyetujui laporan." }); }
};
const rejectFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    await found.update({ status: "rejected" });
    res.json({ success: true, message: "Laporan ditolak.", data: found });
  } catch { res.status(500).json({ success: false, message: "Gagal menolak laporan." }); }
};
const adminDeleteFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    const image = found.image_url;
    await found.destroy(); removeAdminImage(image);
    res.json({ success: true, message: "Barang berhasil dihapus.", deleted_id: Number(req.params.id) });
  } catch { res.status(500).json({ success: false, message: "Gagal menghapus barang." }); }
};
module.exports = { loginAdmin, adminGetAllFounds, adminGetFoundById, adminCreateFound, adminUpdateFound, approveFound, rejectFound, adminDeleteFound };
