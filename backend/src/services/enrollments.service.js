const mongoose = require("mongoose");
const Enrollment = require("../models/Enrollment");
const Period = require("../models/Period");
const Section = require("../models/Section");
const AppError = require("../utils/AppError");
const rules = require("./rules.service");

// Datos de la asignatura que necesitan las reglas
const ASIGNATURA_PARA_REGLAS = { path: "subjectId", select: "code name credits prerequisiteIds" };

// Período con la matrícula abierta. Si no hay, es un conflicto con la regla RN-02
async function obtenerPeriodoAbierto() {
  const periodo = await Period.findOne({ status: "open" }).lean();

  if (!periodo) {
    throw new AppError("El período de matrícula está cerrado", 409);
  }

  return periodo;
}

function validarIdSeccion(sectionId) {
  if (typeof sectionId !== "string" || !mongoose.Types.ObjectId.isValid(sectionId)) {
    throw new AppError("El identificador de la sección no es válido", 400);
  }
}

// Código del comprobante
function generarCodigo() {
  const id = new mongoose.Types.ObjectId().toHexString();
  const numero = parseInt(id.slice(-6), 16) % 1000000;

  return `MAT-${new Date().getFullYear()}-${String(numero).padStart(6, "0")}`;
}

// Matrícula del estudiante en el período, con las secciones separadas por estado
async function cargarContexto(idEstudiante, periodo) {
  const matricula = await Enrollment.findOne({ studentId: idEstudiante, periodId: periodo._id }).lean();

  const items = matricula ? matricula.items.filter((item) => item.status !== "withdrawn") : [];

  const secciones = await Section.find({ _id: { $in: items.map((item) => item.sectionId) } })
    .populate(ASIGNATURA_PARA_REGLAS)
    .lean();

  const porId = new Map(secciones.map((seccion) => [String(seccion._id), seccion]));

  const seccionesConEstado = (estado) =>
    items
      .filter((item) => item.status === estado)
      .map((item) => porId.get(String(item.sectionId)))
      .filter(Boolean);

  return {
    matricula,
    confirmadas: seccionesConEstado("confirmed"),
    seleccionadas: seccionesConEstado("selected"),
  };
}

// RF-09: la matrícula del estudiante en el período abierto
const obtenerMiMatricula = async (usuario) => {
  const periodo = await obtenerPeriodoAbierto();

  const matricula = await Enrollment.findOne({ studentId: usuario._id, periodId: periodo._id })
    .populate("items.subjectId", "code name credits")
    .populate({
      path: "items.sectionId",
      select: "sectionCode classroom schedule availableSeats teacherId",
      populate: { path: "teacherId", select: "firstName lastName" },
    })
    .lean();

  return {
    periodo: {
      _id: periodo._id,
      name: periodo.name,
      maxCredits: periodo.maxCredits,
      enrollmentEnd: periodo.enrollmentEnd,
      withdrawalDeadline: periodo.withdrawalDeadline,
    },
    matricula,
  };
};

// RF-06: agrega una sección a la selección provisional
const agregarSeleccion = async (usuario, sectionId) => {
  validarIdSeccion(sectionId);

  const periodo = await obtenerPeriodoAbierto();

  const seccion = await Section.findById(sectionId).populate(ASIGNATURA_PARA_REGLAS).lean();
  if (!seccion) {
    throw new AppError("Sección no encontrada", 404);
  }

  const noDisponible = rules.reglaSeccionDisponible(seccion, periodo);
  if (noDisponible) {
    throw new AppError(noDisponible, 409);
  }

  const { matricula, confirmadas, seleccionadas } = await cargarContexto(usuario._id, periodo);

  const duplicado = rules.reglaDuplicado(seccion, [...confirmadas, ...seleccionadas]);
  if (duplicado) {
    throw new AppError(duplicado, 409);
  }

  const item = {
    sectionId: seccion._id,
    subjectId: seccion.subjectId._id,
    credits: seccion.subjectId.credits,
    status: "selected",
  };

  if (matricula) {
    await Enrollment.updateOne({ _id: matricula._id }, { $push: { items: item } });
  } else {
    await Enrollment.create({
      code: generarCodigo(),
      studentId: usuario._id,
      periodId: periodo._id,
      items: [item],
    });
  }

  return obtenerMiMatricula(usuario);
};

// RF-06: quita una sección de la selección provisional.
const quitarSeleccion = async (usuario, sectionId) => {
  validarIdSeccion(sectionId);

  const periodo = await obtenerPeriodoAbierto();
  const idSeccion = new mongoose.Types.ObjectId(sectionId);

  const resultado = await Enrollment.updateOne(
    {
      studentId: usuario._id,
      periodId: periodo._id,
      items: { $elemMatch: { sectionId: idSeccion, status: "selected" } },
    },
    { $pull: { items: { sectionId: idSeccion, status: "selected" } } }
  );

  if (resultado.modifiedCount === 0) {
    throw new AppError("Esa sección no está en tu selección provisional", 404);
  }

  return obtenerMiMatricula(usuario);
};

// RF-06: revisa la selección provisional contra todas las reglas
const evaluarSeleccion = async (usuario) => {
  const periodo = await obtenerPeriodoAbierto();
  const { confirmadas, seleccionadas } = await cargarContexto(usuario._id, periodo);

  const { conflictos, resumen } = rules.evaluarSeleccion({ periodo, usuario, confirmadas, seleccionadas });

  return {
    valida: seleccionadas.length > 0 && conflictos.length === 0,
    conflictos,
    resumen,
  };
};

module.exports = {
  obtenerMiMatricula,
  agregarSeleccion,
  quitarSeleccion,
  evaluarSeleccion,
};