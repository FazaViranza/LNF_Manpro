const { Found } = require("../models");
const { Op } = require("sequelize");
const FormData = require("form-data");
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const saveUploadedImage = async (file) => {
  const dir = path.join(__dirname, "../public/uploads");
  await fs.promises.mkdir(dir, { recursive: true });
  const ext = ({ "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" })[file.mimetype];
  if (!ext) throw new Error("Format gambar harus JPG, PNG, atau WEBP.");
  const filename = crypto.randomUUID() + ext;
  await fs.promises.writeFile(path.join(dir, filename), file.buffer);
  return "/uploads/" + filename;
};

const createFound = async (req, res) => {
  let imageUrl;
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Foto barang wajib diunggah." });
    const { label, category, deskripsi, waktu_ditemukan, gedung_ditemukan, detail_lokasi, tempat_ditemukan, kontak_penemu } = req.body;
    if (!label?.trim() || !category?.trim() || !gedung_ditemukan?.trim() || !detail_lokasi?.trim() || !kontak_penemu?.trim()) {
      return res.status(400).json({ success: false, message: "Nama, kategori, gedung, detail lokasi, dan kontak wajib diisi." });
    }
    const normalizedContact = kontak_penemu.trim().replace(/[\\s-]/g, "");
    if (!/^(?:08\\d{8,11}|628\\d{8,11}|\\+628\\d{8,11})$/.test(normalizedContact)) {
      return res.status(400).json({ success: false, message: "Nomor kontak tidak valid. Gunakan format 08..., 628..., atau +628... ." });
    }
    const foundDate = waktu_ditemukan ? new Date(waktu_ditemukan) : null;
    if (!foundDate || Number.isNaN(foundDate.getTime()) || foundDate.getTime() < Math.floor(Date.now() / 60000) * 60000) {
      return res.status(400).json({ success: false, message: "Waktu ditemukan tidak boleh lebih awal dari waktu sekarang." });
    }
    const building = gedung_ditemukan.trim();
    const detail = detail_lokasi.trim();
    const foundPlace = `${building} — ${detail}`;
    imageUrl = await saveUploadedImage(req.file);
    const newFound = await Found.create({
      label: label.trim(), category: category.trim(), deskripsi: deskripsi || null,
      image_url: imageUrl, status: "pending",
      waktu_ditemukan: foundDate,
      gedung_ditemukan: building, detail_lokasi: detail, tempat_ditemukan: foundPlace,
      lokasi_penitipan: null, kontak_penemu: kontak_penemu.trim(),
    });
    return res.status(201).json({ success: true, message: "Laporan terkirim dan menunggu verifikasi admin.", data: newFound });
  } catch (error) {
    if (imageUrl) fs.promises.unlink(path.join(__dirname, "../public", imageUrl.replace(/^\//, ""))).catch(() => {});
    console.error("Error createFound:", error.message);
    return res.status(500).json({ success: false, message: "Gagal menyimpan laporan barang temuan.", error: error.message });
  }
};

const getAllFounds = async (req, res) => {
  try {
    const { category, search } = req.query;
    const where = { status: "approved" };
    if (category) where.category = category;
    if (search) where[Op.or] = [
      { label: { [Op.iLike]: `%${search}%` } },
      { category: { [Op.iLike]: `%${search}%` } },
      { deskripsi: { [Op.iLike]: `%${search}%` } },
      { tempat_ditemukan: { [Op.iLike]: `%${search}%` } },
      { gedung_ditemukan: { [Op.iLike]: `%${search}%` } },
      { detail_lokasi: { [Op.iLike]: `%${search}%` } },
    ];
    const founds = await Found.findAll({ where, attributes: { exclude: ["kontak_penemu"] }, order: [["waktu_ditemukan", "DESC"]] });
    res.json({ success: true, count: founds.length, data: founds });
  } catch (error) {
    console.error("Error getAllFounds:", error.message);
    res.status(500).json({ success: false, message: "Gagal mengambil data barang temuan." });
  }
};

const getFoundById = async (req, res) => {
  try {
    const found = await Found.findOne({ where: { id: req.params.id, status: "approved" }, attributes: { exclude: ["kontak_penemu"] } });
    if (!found) return res.status(404).json({ success: false, message: "Barang tidak ditemukan." });
    res.json({ success: true, data: found });
  } catch (error) {
    res.status(500).json({ success: false, message: "Gagal mengambil detail barang temuan." });
  }
};

const classifyImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: "Harap unggah berkas gambar." });
    const formData = new FormData();
    formData.append("file", req.file.buffer, { filename: req.file.originalname || "image.jpg", contentType: req.file.mimetype || "image/jpeg" });
    const aiUrl = process.env.AI_SERVICE_URL || "http://localhost:8000/predict";
    const aiResponse = await axios.post(aiUrl, formData, { headers: formData.getHeaders(), timeout: 30000 });
    const aiData = aiResponse.data;
    const rejected = aiData.is_rejected === true || (Array.isArray(aiData.predictions) && aiData.predictions.some(p => p.is_rejected)) || aiData.moderation?.is_safe === false;
    if (rejected) return res.json({ success: false, is_rejected: true, rejection_reason: aiData.rejection_reason || aiData.moderation?.reason || "Gambar ditolak oleh sistem AI.", predictions: null });
    res.json(aiData);
  } catch (error) {
    if (error.response) return res.status(error.response.status).json({ success: false, error: "Gagal diproses oleh AI Service", detail: error.response.data?.detail || null });
    res.status(500).json({ success: false, error: "Gagal terhubung ke layanan AI Service", detail: error.message });
  }
};

module.exports = { createFound, getAllFounds, getFoundById, classifyImage };
