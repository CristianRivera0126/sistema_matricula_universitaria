const mongoose = require("mongoose");
const Enrollment = require("../models/Enrollment");
const EnrollmentEvent = require("../models/EnrollmentEvent");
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

// Código del comprobante, por ejemplo MAT-2026-004217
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

// RF-09: la matrícula del estudiante en el período abierto (o null si aún no tiene)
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

// RF-06: agrega una sección a la selección provisional. No reserva cupo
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

  const aprobadas = new Set((usuario.approvedSubjectIds || []).map(String));
  const yaAprobada = rules.reglaYaAprobada(seccion, aprobadas);
  if(yaAprobada) {
    throw new AppError(yaAprobada,409);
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

// RF-06: quita una sección de la selección provisional. Las confirmadas se retiran, no se quitan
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

// RF-06: revisa la selección provisional contra todas las reglas, sin modificar nada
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

// RN-11: descuenta un cupo de forma atómica. Solo se aplica si todavía queda al menos uno
async function descontarCupo(idSeccion) {
  const seccion = await Section.findOneAndUpdate(
    { _id: idSeccion, isActive: true, availableSeats: { $gt: 0 } },
    { $inc: { availableSeats: -1 } },
    { new: true }
  );

  return seccion !== null;
}

// Devuelve los cupos ya descontados, sin superar el cupo máximo de cada sección
async function devolverCupos(idsSecciones) {
  for (const idSeccion of idsSecciones) {
    await Section.updateOne(
      { _id: idSeccion, $expr: { $lt: ["$availableSeats", "$capacity"] } },
      { $inc: { availableSeats: 1 } }
    );
  }
}

// RF-07: confirma la selección provisional
// 1. Evalúa las reglas. Si hay conflictos, responde 409 con la lista y no cambia nada
// 2. Descuenta los cupos (es lo único que modifica datos antes de guardar)
// 3. Guarda la matrícula y registra los eventos. Si algo falla, devuelve los cupos
const confirmarMatricula = async (usuario) => {
  const periodo = await obtenerPeriodoAbierto();
  const { matricula, confirmadas, seleccionadas } = await cargarContexto(usuario._id, periodo);

  if (seleccionadas.length === 0) {
    throw new AppError("No tienes asignaturas en tu selección para confirmar", 400);
  }

  const { conflictos, resumen } = rules.evaluarSeleccion({ periodo, usuario, confirmadas, seleccionadas });

  if (conflictos.length > 0) {
    throw new AppError("No se pudo confirmar la matrícula", 409, conflictos);
  }

  // Cupos: si una sección se llenó mientras tanto, se devuelven las anteriores
  const descontadas = [];

  for (const seccion of seleccionadas) {
    const logrado = await descontarCupo(seccion._id);

    if (!logrado) {
      await devolverCupos(descontadas);
      throw new AppError(
        "La sección ya no tiene cupos disponibles",
        409,
        [{ sectionId: seccion._id, subjectCode: seccion.subjectId.code, regla: "RN-11", mensaje: "La sección ya no tiene cupos disponibles" }]
      );
    }

    descontadas.push(seccion._id);
  }

  const idsSeleccionadas = seleccionadas.map((seccion) => seccion._id);
  const ahora = new Date();

  try {
    // Solo cambian los items que siguen en "selected": si dos confirmaciones llegan juntas,
    // la segunda no encuentra nada que cambiar y se revierte
    const resultado = await Enrollment.updateOne(
      { _id: matricula._id },
      {
        $set: {
          "items.$[item].status": "confirmed",
          "items.$[item].confirmedAt": ahora,
          totalCredits: resumen.creditosTotales,
        },
      },
      { arrayFilters: [{ "item.status": "selected", "item.sectionId": { $in: idsSeleccionadas } }] }
    );

    if (resultado.modifiedCount === 0) {
      throw new AppError("Tu selección ya fue confirmada", 409);
    }

    await EnrollmentEvent.insertMany(
      seleccionadas.map((seccion) => ({
        type: "ENROLLED",
        studentId: usuario._id,
        enrollmentId: matricula._id,
        periodId: periodo._id,
        sectionId: seccion._id,
        subjectId: seccion.subjectId._id,
        creditsDelta: seccion.subjectId.credits,
        performedBy: usuario._id,
        occurredAt: ahora,
      }))
    );

  } catch (error) {
    // Se deshace lo que se alcanzó a hacer: cupos y estado de los items
    await devolverCupos(descontadas);

    await Enrollment.updateOne(
      { _id: matricula._id },
      {
        $set: {
          "items.$[item].status": "selected",
          totalCredits: resumen.creditosConfirmados,
        },
        $unset: { "items.$[item].confirmedAt": "" },
      },
      { arrayFilters: [{ "item.confirmedAt": ahora, "item.sectionId": { $in: idsSeleccionadas } }] }
    );

    throw error;
  }

  return obtenerMiMatricula(usuario);
};

// RF-10: retira una asignatura confirmada, dentro de la fecha límite
// 1. Verifica la fecha límite (RN-08) y que la asignatura esté confirmada
// 2. Marca el item como retirado y descuenta sus créditos
// 3. Devuelve el cupo a la sección y registra el evento WITHDRAWN
const retirarAsignatura = async (usuario, sectionId) => {
  validarIdSeccion(sectionId);

  const periodo = await obtenerPeriodoAbierto();

  const fueraDePlazo = rules.reglaFechaRetiro(periodo);
  if (fueraDePlazo) {
    throw new AppError(fueraDePlazo, 409);
  }

  const idSeccion = new mongoose.Types.ObjectId(sectionId);

  const matricula = await Enrollment.findOne({ studentId: usuario._id, periodId: periodo._id }).lean();
  const item = matricula
    ? matricula.items.find((i) => String(i.sectionId) === sectionId && i.status === "confirmed")
    : null;

  if (!item) {
    throw new AppError("No estás matriculado en esa sección", 404);
  }

  const ahora = new Date();

  // Solo cambia si el item sigue confirmado
  const resultado = await Enrollment.updateOne(
    { _id: matricula._id, items: { $elemMatch: { sectionId: idSeccion, status: "confirmed" } } },
    {
      $set: { "items.$.status": "withdrawn", "items.$.withdrawnAt": ahora },
      $inc: { totalCredits: -item.credits },
    }
  );

  if (resultado.modifiedCount === 0) {
    throw new AppError("Esa asignatura ya fue retirada", 409);
  }

  try {
    await devolverCupos([idSeccion]);

    await EnrollmentEvent.create({
      type: "WITHDRAWN",
      studentId: usuario._id,
      enrollmentId: matricula._id,
      periodId: periodo._id,
      sectionId: idSeccion,
      subjectId: item.subjectId,
      creditsDelta: -item.credits,
      performedBy: usuario._id,
      occurredAt: ahora,
    });

  } catch (error) {
    // Se deja la asignatura como estaba
    await Enrollment.updateOne(
      { _id: matricula._id, items: { $elemMatch: { sectionId: idSeccion, status: "withdrawn" } } },
      {
        $set: { "items.$.status": "confirmed" },
        $unset: { "items.$.withdrawnAt": "" },
        $inc: { totalCredits: item.credits },
      }
    );

    throw error;
  }

  return obtenerMiMatricula(usuario);
};

//RF-14: Historial de matriculas y retiros del estudiante
const obtenerHistorial = async (usuario) => {
    return EnrollmentEvent.find({ studentId: usuario._id})
    .populate("subjectId", "code name")
    .populate("sectionId","sectionCode")
    .populate("periodId", "name")
    .sort({occurredAt: -1})
    .lean();
}

module.exports = {
  obtenerHistorial,
  retirarAsignatura,
  confirmarMatricula,
  obtenerMiMatricula,
  agregarSeleccion,
  quitarSeleccion,
  evaluarSeleccion,
};