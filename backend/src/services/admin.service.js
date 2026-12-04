const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Career = require("../models/Career");
const AppError = require("../utils/AppError");

const CAMPOS_CREAR = ["code", "name", "credits", "description", "careerIds", "prerequisiteIds"];
const CAMPOS_EDITAR = [...CAMPOS_CREAR, "isActive"];

// Se queda solo con los campos permitidos
function solo(datos, campos) {
  return Object.fromEntries(campos.filter((campo) => datos[campo] !== undefined).map((campo) => [campo, datos[campo]]));
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validarId(id, nombre) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`El identificador de ${nombre} no es válido`, 400);
  }
}

// Revisa que las carreras y los prerrequisitos existan
async function validarReferencias(datos, idPropio = null) {
  if (datos.careerIds !== undefined) {
    if (!Array.isArray(datos.careerIds) || !datos.careerIds.every((id) => mongoose.Types.ObjectId.isValid(id))) {
      throw new AppError("Las carreras indicadas no son válidas", 400);
    }
    const ids = [...new Set(datos.careerIds.map(String))];
    const existentes = await Career.countDocuments({ _id: { $in: ids }, isActive: true });
    if (existentes !== ids.length) {
      throw new AppError("Alguna de las carreras indicadas no existe", 400);
    }
  }

  if (datos.prerequisiteIds !== undefined) {
    if (!Array.isArray(datos.prerequisiteIds) || !datos.prerequisiteIds.every((id) => mongoose.Types.ObjectId.isValid(id))) {
      throw new AppError("Los prerrequisitos indicados no son válidos", 400);
    }
    const ids = [...new Set(datos.prerequisiteIds.map(String))];
    if (idPropio && ids.includes(String(idPropio))) {
      throw new AppError("Una asignatura no puede ser prerrequisito de sí misma", 400);
    }
    const existentes = await Subject.countDocuments({ _id: { $in: ids } });
    if (existentes !== ids.length) {
      throw new AppError("Algún prerrequisito indicado no existe", 400);
    }
  }
}

// Lista todas las asignaturas, también las inactivas
const listarAsignaturas = async (filtros = {}) => {
  const consulta = {};

  if (typeof filtros.q === "string" && filtros.q.trim() !== "") {
    const patron = new RegExp(escaparRegex(filtros.q.trim()), "i");
    consulta.$or = [{ code: patron }, { name: patron }];
  }

  return Subject.find(consulta)
    .populate("careerIds", "code name")
    .populate("prerequisiteIds", "code name")
    .sort({ code: 1 })
    .lean();
};

const crearAsignatura = async (datos) => {
  const faltantes = ["code", "name", "credits"].filter((campo) => datos[campo] === undefined || datos[campo] === "");
  if (faltantes.length > 0) {
    throw new AppError("Faltan campos obligatorios", 400, faltantes);
  }

  await validarReferencias(datos);

  const asignatura = await Subject.create(solo(datos, CAMPOS_CREAR));
  return asignatura.toObject();
};

const editarAsignatura = async (id, datos) => {
  validarId(id, "la asignatura");

  const cambios = solo(datos, CAMPOS_EDITAR);
  if (Object.keys(cambios).length === 0) {
    throw new AppError("No enviaste ningún dato para actualizar", 400);
  }

  await validarReferencias(cambios, id);

  const asignatura = await Subject.findByIdAndUpdate(id, cambios, { new: true, runValidators: true }).lean();
  if (!asignatura) {
    throw new AppError("Asignatura no encontrada", 404);
  }

  return asignatura;
};

// RN-12: no se borra, se desactiva
const desactivarAsignatura = async (id) => {
  validarId(id, "la asignatura");

  const asignatura = await Subject.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean();
  if (!asignatura) {
    throw new AppError("Asignatura no encontrada", 404);
  }

  return asignatura;
};

module.exports = {
  listarAsignaturas,
  crearAsignatura,
  editarAsignatura,
  desactivarAsignatura,
};