const Career = require("../models/Career");

// Carreras activas, ordenadas por nombre
const obtenerCarreras = async () => {
  return Career.find({ isActive: true })
    .select("code name")
    .sort({ name: 1 })
    .lean();
};

module.exports = {
  obtenerCarreras,
};