const { Admin, Found } = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const loginAdmin = async (req, res) => {
  try {
    const { nama_admin, password } = req.body;
    if (!nama_admin || !password) return res.status(400).json({ success: false, message: "Nama admin dan password wajib diisi." });
    const admin = await Admin.findOne({ where: { nama_admin } });
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ success: false, message: "Nama admin atau password salah." });
    }
    const token = jwt.sign({ id: admin.id, nama_admin: admin.nama_admin }, process.env.JWT_SECRET, { expiresIn: "1d" });
    res.json({ success: true, message: "Login admin berhasil.", token, admin: { id: admin.id, nama_admin: admin.nama_admin } });
  } catch (error) {
    console.error("Error loginAdmin:", error.message);
    res.status(500).json({ success: false, message: "Gagal login admin." });
  }
};

const adminGetAllFounds = async (req, res) => {
  try {
    const founds = await Found.findAll({ order: [["created_at", "DESC"]] });
    res.json({ success: true, count: founds.length, data: founds });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal mengambil data laporan." }); }
};

const adminGetFoundById = async (req, res) => {
  const found = await Found.findByPk(req.params.id);
  if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
  res.json({ success: true, data: found });
};

const adminCreateFound = async (req, res) => {
  try {
    const { label, category, deskripsi, waktu_ditemukan, tempat_ditemukan, lokasi_penitipan, kontak_penemu, image_url } = req.body;
    if (!label || !category || !tempat_ditemukan) return res.status(400).json({ success: false, message: "Nama, kategori, dan tempat ditemukan wajib diisi." });
    const data = await Found.create({ label, category, deskripsi: deskripsi || null, waktu_ditemukan: waktu_ditemukan || new Date(), tempat_ditemukan, lokasi_penitipan: lokasi_penitipan || null, kontak_penemu: kontak_penemu || null, image_url: image_url || null, status: lokasi_penitipan ? "approved" : "pending" });
    res.status(201).json({ success: true, data });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal menambahkan barang." }); }
};

const adminUpdateFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    const fields = ["label", "category", "deskripsi", "waktu_ditemukan", "tempat_ditemukan", "lokasi_penitipan", "kontak_penemu", "image_url"];
    const patch = {};
    fields.forEach(key => { if (req.body[key] !== undefined) patch[key] = req.body[key]; });
    await found.update(patch);
    res.json({ success: true, data: found });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal memperbarui barang." }); }
};

const approveFound = async (req, res) => {
  try {
    const lokasi = (req.body.lokasi_penitipan || "").trim();
    if (!lokasi) return res.status(400).json({ success: false, message: "Lokasi penitipan wajib ditentukan sebelum menyetujui laporan." });
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    await found.update({ status: "approved", lokasi_penitipan: lokasi });
    res.json({ success: true, message: "Laporan disetujui dan tampil di katalog.", data: found });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal menyetujui laporan." }); }
};

const rejectFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    await found.update({ status: "rejected", lokasi_penitipan: null });
    res.json({ success: true, message: "Laporan ditolak.", data: found });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal menolak laporan." }); }
};

const adminDeleteFound = async (req, res) => {
  try {
    const found = await Found.findByPk(req.params.id);
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    await found.destroy();
    res.json({ success: true, message: "Barang berhasil dihapus.", deleted_id: Number(req.params.id) });
  } catch (error) { res.status(500).json({ success: false, message: "Gagal menghapus barang." }); }
};

module.exports = { loginAdmin, adminGetAllFounds, adminGetFoundById, adminCreateFound, adminUpdateFound, approveFound, rejectFound, adminDeleteFound };
