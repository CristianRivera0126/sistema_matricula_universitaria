const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Career = require("../models/Career");
const AppError = require("../utils/AppError");
const Section = require("../models/Section");
const Teacher = require("../models/Teacher");
const Period = require("../models/Period");
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");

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

// "08:30" -> 510
function aMinutos(hora) {
  const partes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);

  if (!partes) {
    throw new AppError(`La hora "${hora}" no es válida, usa el formato HH:MM`, 400);
  }

  return Number(partes[1]) * 60 + Number(partes[2]);
}

// [{ day: 1, start: "08:00", end: "09:30" }] -> bloques en minutos, como los guarda el modelo
function armarHorario(horario) {
  if (!Array.isArray(horario) || horario.length === 0) {
    throw new AppError("El horario debe tener al menos un bloque", 400);
  }

  return horario.map((bloque) => {
    const day = Number(bloque.day);
    if (!Number.isInteger(day) || day < 1 || day > 7) {
      throw new AppError("El día debe ser un número de 1 (lunes) a 7 (domingo)", 400);
    }

    const startMin = aMinutos(bloque.start);
    const endMin = aMinutos(bloque.end);
    if (endMin <= startMin) {
      throw new AppError("La hora de fin debe ser mayor que la de inicio", 400);
    }

    return { day, startMin, endMin };
  });
}

function validarCupo(capacity) {
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new AppError("El cupo debe ser un número entero mayor que 0", 400);
  }
}

async function validarDocente(teacherId) {
  validarId(teacherId, "el docente");

  if (!(await Teacher.exists({ _id: teacherId }))) {
    throw new AppError("El docente indicado no existe", 400);
  }
}

// Secciones del período abierto, también las inactivas
const listarSecciones = async (filtros = {}) => {
  const periodo = await Period.findOne({ status: "open" }).lean();
  const consulta = {};

  if (periodo) {
    consulta.periodId = periodo._id;
  }

  if (filtros.subjectId) {
    validarId(filtros.subjectId, "la asignatura");
    consulta.subjectId = filtros.subjectId;
  }

  return Section.find(consulta)
    .populate("subjectId", "code name credits")
    .populate("teacherId", "firstName lastName")
    .sort({ subjectId: 1, sectionCode: 1 })
    .lean();
};

const crearSeccion = async (datos) => {
  const faltantes = ["subjectId", "teacherId", "sectionCode", "capacity", "schedule"].filter(
    (campo) => datos[campo] === undefined || datos[campo] === ""
  );
  if (faltantes.length > 0) {
    throw new AppError("Faltan campos obligatorios", 400, faltantes);
  }

  validarId(datos.subjectId, "la asignatura");
  await validarDocente(datos.teacherId);
  validarCupo(datos.capacity);

  if (typeof datos.sectionCode !== "string" || datos.sectionCode.trim() === "") {
    throw new AppError("El código de la sección no es válido", 400);
  }

  const asignatura = await Subject.findOne({ _id: datos.subjectId, isActive: true });
  if (!asignatura) {
    throw new AppError("La asignatura no existe o está inactiva", 400);
  }

  const periodo = await Period.findOne({ status: "open" });
  if (!periodo) {
    throw new AppError("No hay un período de matrícula abierto", 409);
  }

  const seccion = await Section.create({
    subjectId: asignatura._id,
    periodId: periodo._id,
    sectionCode: datos.sectionCode.trim(),
    teacherId: datos.teacherId,
    classroom: typeof datos.classroom === "string" ? datos.classroom.trim() : undefined,
    capacity: datos.capacity,
    availableSeats: datos.capacity,
    schedule: armarHorario(datos.schedule),
  });

  return seccion.toObject();
};

const editarSeccion = async (id, datos) => {
  validarId(id, "la sección");

  const seccion = await Section.findById(id).lean();
  if (!seccion) {
    throw new AppError("Sección no encontrada", 404);
  }

  const cambios = {};
  const filtro = { _id: id };

  if (datos.teacherId !== undefined) {
    await validarDocente(datos.teacherId);
    cambios.teacherId = datos.teacherId;
  }

  if (datos.classroom !== undefined) {
    cambios.classroom = String(datos.classroom).trim();
  }

  if (datos.schedule !== undefined) {
    cambios.schedule = armarHorario(datos.schedule);
  }

  if (datos.isActive !== undefined) {
    if (typeof datos.isActive !== "boolean") {
      throw new AppError("El estado debe ser verdadero o falso", 400);
    }
    cambios.isActive = datos.isActive;
  }

  // Los cupos libres se recalculan para no perder a los ya matriculados
  if (datos.capacity !== undefined) {
    validarCupo(datos.capacity);

    const ocupados = seccion.capacity - seccion.availableSeats;
    if (datos.capacity < ocupados) {
      throw new AppError(`No puedes bajar el cupo a ${datos.capacity}: ya hay ${ocupados} estudiantes matriculados`, 409);
    }

    cambios.capacity = datos.capacity;
    cambios.availableSeats = datos.capacity - ocupados;

    // Si alguien se matriculó mientras tanto, la actualización no se aplica
    filtro.capacity = seccion.capacity;
    filtro.availableSeats = seccion.availableSeats;
  }

  if (Object.keys(cambios).length === 0) {
    throw new AppError("No enviaste ningún dato para actualizar", 400);
  }

  const resultado = await Section.updateOne(filtro, { $set: cambios });
  if (resultado.matchedCount === 0) {
    throw new AppError("La sección cambió mientras la editabas, intenta de nuevo", 409);
  }

  return Section.findById(id)
    .populate("subjectId", "code name credits")
    .populate("teacherId", "firstName lastName")
    .lean();
};

// RN-12: no se borra, se desactiva
const desactivarSeccion = async (id) => {
  validarId(id, "la sección");

  const seccion = await Section.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean();
  if (!seccion) {
    throw new AppError("Sección no encontrada", 404);
  }

  return seccion;
};

const listarPeriodos = async () => {
  return Period.find().sort({ startDate: -1 }).lean();
};

// Abre o cierra un período. Solo puede haber uno abierto a la vez
const cambiarEstadoPeriodo = async (id, estado) => {
  validarId(id, "el período");

  if (!["open", "closed"].includes(estado)) {
    throw new AppError("El estado debe ser open o closed", 400);
  }

  const periodo = await Period.findById(id);
  if (!periodo) {
    throw new AppError("Período no encontrado", 404);
  }

  if (periodo.status === estado) {
    throw new AppError(`El período ya está ${estado === "open" ? "abierto" : "cerrado"}`, 409);
  }

  if (estado === "open") {
    const abierto = await Period.findOne({ status: "open" });
    if (abierto) {
      throw new AppError(`Ya hay un período abierto: ${abierto.name}`, 409);
    }
  }

  periodo.status = estado;
  await periodo.save();

  return periodo.toObject();
};

const listarEstudiantes = async (filtros = {}) => {
  const consulta = { role: "student" };

  if (typeof filtros.q === "string" && filtros.q.trim() !== "") {
    const patron = new RegExp(escaparRegex(filtros.q.trim()), "i");
    consulta.$or = [{ firstName: patron }, { lastName: patron }, { email: patron }, { accountNumber: patron }];
  }

  return User.find(consulta)
    .select("-passwordHash")
    .populate("careerId", "code name")
    .sort({ lastName: 1, firstName: 1 })
    .lean();
};

// Matrículas del período abierto, con el resumen de cada estudiante
const listarMatriculas = async () => {
  const periodo = await Period.findOne({ status: "open" }).lean();
  if (!periodo) {
    return [];
  }

  const matriculas = await Enrollment.find({ periodId: periodo._id })
    .populate("studentId", "firstName lastName email accountNumber")
    .populate("items.subjectId", "code name")
    .sort({ createdAt: -1 })
    .lean();

  return matriculas.map((matricula) => {
    const confirmadas = matricula.items.filter((item) => item.status === "confirmed");

    return {
      _id: matricula._id,
      code: matricula.code,
      student: matricula.studentId,
      totalCredits: matricula.totalCredits,
      confirmadas: confirmadas.length,
      seleccionadas: matricula.items.filter((item) => item.status === "selected").length,
      asignaturas: confirmadas.map((item) => (item.subjectId ? item.subjectId.code : null)),
    };
  });
};

// Ocupación de cupos de cada sección del período abierto
const reporteOcupacion = async () => {
  const secciones = await listarSecciones();

  return secciones.map((seccion) => {
    const ocupados = seccion.capacity - seccion.availableSeats;

    return {
      sectionId: seccion._id,
      subjectCode: seccion.subjectId ? seccion.subjectId.code : null,
      subjectName: seccion.subjectId ? seccion.subjectId.name : null,
      sectionCode: seccion.sectionCode,
      teacher: seccion.teacherId ? `${seccion.teacherId.firstName} ${seccion.teacherId.lastName}` : null,
      capacity: seccion.capacity,
      ocupados,
      availableSeats: seccion.availableSeats,
      porcentaje: Math.round((ocupados * 100) / seccion.capacity),
      isActive: seccion.isActive,
    };
  });
};

module.exports = {
  listarAsignaturas,
  crearAsignatura,
  editarAsignatura,
  desactivarAsignatura,
  listarSecciones,
  crearSeccion,
  editarSeccion,
  desactivarSeccion,
  listarPeriodos,
  cambiarEstadoPeriodo,
  listarEstudiantes,
  listarMatriculas,
  reporteOcupacion
};