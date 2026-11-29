const { Admin, Found } = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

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
  try {
    const { label, category, deskripsi, waktu_ditemukan, gedung_ditemukan, detail_lokasi, tempat_ditemukan, lokasi_penitipan, kontak_penemu, image_url } = req.body;
    if (!label || !category || !tempat_ditemukan) return res.status(400).json({ success: false, message: "Nama, kategori, dan tempat ditemukan wajib diisi." });
    const data = await Found.create({ label, category, deskripsi: deskripsi || null, waktu_ditemukan: waktu_ditemukan || new Date(), gedung_ditemukan: gedung_ditemukan || null, detail_lokasi: detail_lokasi || null, tempat_ditemukan, lokasi_penitipan: lokasi_penitipan || null, kontak_penemu: kontak_penemu || null, image_url: image_url || null, status: lokasi_penitipan ? "approved" : "pending" });
    res.status(201).json({ success: true, data });
  } catch { res.status(500).json({ success: false, message: "Gagal menambahkan barang." }); }
};
const adminUpdateFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    const fields = ["label", "category", "deskripsi", "waktu_ditemukan", "gedung_ditemukan", "detail_lokasi", "tempat_ditemukan", "lokasi_penitipan", "kontak_penemu", "image_url"];
    const patch = {}; fields.forEach(key => { if (req.body[key] !== undefined) patch[key] = req.body[key]; });
    await found.update(patch); res.json({ success: true, data: found });
  } catch { res.status(500).json({ success: false, message: "Gagal memperbarui barang." }); }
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
    await found.destroy(); res.json({ success: true, message: "Barang berhasil dihapus.", deleted_id: Number(req.params.id) });
  } catch { res.status(500).json({ success: false, message: "Gagal menghapus barang." }); }
};
module.exports = { loginAdmin, adminGetAllFounds, adminGetFoundById, adminCreateFound, adminUpdateFound, approveFound, rejectFound, adminDeleteFound };
