const mongoose = require("mongoose");
const Career = require("../models/Career");
const Subject = require("../models/Subject");
const Teacher = require("../models/Teacher");
const Period = require("../models/Period");
const Section = require("../models/Section");
const AppError = require("../utils/AppError");

// Carreras activas, ordenadas por nombre.
const obtenerCarreras = async () => {
  return Career.find({ isActive: true })
    .select("code name")
    .sort({ name: 1 })
    .lean();
};

// Escapa los caracteres especiales para usar el texto de búsqueda en una expresión regular
function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// RF-04: asignaturas activas.
// Si es estudiante y no manda careerId, se filtra por su propia carrera
const obtenerAsignaturas = async (usuario, filtros = {}) => {
  const consulta = { isActive: true };

  let careerId = filtros.careerId;
  if (!careerId && usuario.role === "student") {
    careerId = usuario.careerId;
  }

  if (careerId) {
    if (!mongoose.Types.ObjectId.isValid(careerId)) {
      throw new AppError("La carrera indicada no es válida", 400);
    }
    consulta.careerIds = careerId;
  }

  if (typeof filtros.q === "string" && filtros.q.trim() !== "") {
    const patron = new RegExp(escaparRegex(filtros.q.trim()), "i");
    consulta.$or = [{ code: patron }, { name: patron }];
  }

  return Subject.find(consulta)
    .populate("prerequisiteIds", "code name")
    .sort({ code: 1 })
    .lean();
};

// RF-04: detalle de una asignatura, con carreras y prerrequisitos
const obtenerAsignaturaPorId = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("El identificador de la asignatura no es válido", 400);
  }

  const asignatura = await Subject.findOne({ _id: id, isActive: true })
    .populate("careerIds", "code name")
    .populate("prerequisiteIds", "code name")
    .lean();

  if (!asignatura) {
    throw new AppError("Asignatura no encontrada", 404);
  }

  return asignatura;
};

// Docentes activos
const obtenerDocentes = async () => {
  return Teacher.find({ isActive: true })
    .select("firstName lastName email department")
    .sort({ lastName: 1, firstName: 1 })
    .lean();
};

// Período con la matrícula abierta
const obtenerPeriodoActual = async () => {
  const periodo = await Period.findOne({ status: "open" }).lean();

  if (!periodo) {
    throw new AppError("No hay un período de matrícula abierto", 404);
  }

  return periodo;
};

// RF-05: secciones activas del período abierto, con cupos, horario y docente
const obtenerSecciones = async (filtros = {}) => {
  const periodo = await obtenerPeriodoActual();

  const consulta = { periodId: periodo._id, isActive: true };

  if (filtros.subjectId) {
    if (!mongoose.Types.ObjectId.isValid(filtros.subjectId)) {
      throw new AppError("La asignatura indicada no es válida", 400);
    }
    consulta.subjectId = filtros.subjectId;
  }

  return Section.find(consulta)
    .populate("subjectId", "code name credits")
    .populate("teacherId", "firstName lastName")
    .sort({ sectionCode: 1 })
    .lean();
};

module.exports = {
  obtenerDocentes,
  obtenerPeriodoActual,
  obtenerSecciones,
  obtenerCarreras,
  obtenerAsignaturas,
  obtenerAsignaturaPorId,
};