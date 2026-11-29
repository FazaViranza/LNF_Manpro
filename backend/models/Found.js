const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Found = sequelize.define("Found", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  label: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: true } },
  category: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: true } },
  deskripsi: { type: DataTypes.TEXT, allowNull: true },
  image_url: { type: DataTypes.STRING(500), allowNull: true },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pending" },
  waktu_ditemukan: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  gedung_ditemukan: { type: DataTypes.STRING(100), allowNull: true },
  detail_lokasi: { type: DataTypes.STRING(255), allowNull: true },
  tempat_ditemukan: { type: DataTypes.STRING(255), allowNull: false, validate: { notEmpty: true } },
  lokasi_penitipan: { type: DataTypes.STRING(255), allowNull: true },
  kontak_penemu: { type: DataTypes.STRING(100), allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: "founds",
  timestamps: true,
  createdAt: "created_at",
  updatedAt: false,
});
module.exports = Found;
