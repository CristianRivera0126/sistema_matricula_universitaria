// Reglas de negocio de la matrícula (docs/04-reglas-de-negocio.md)
// conflicto, o null si se cumple.

// RN-02: la sección debe estar activa y el período abierto, dentro de las fechas de matrícula
function reglaSeccionDisponible(seccion, periodo, ahora = new Date()) {
  if (!seccion || !seccion.isActive) {
    return "La sección no está disponible";
  }

  const periodoAbierto =
    periodo &&
    periodo.status === "open" &&
    ahora >= new Date(periodo.enrollmentStart) &&
    ahora <= new Date(periodo.enrollmentEnd);

  if (!periodoAbierto || String(seccion.periodId) !== String(periodo._id)) {
    return "La sección no está disponible o el período de matrícula está cerrado";
  }

  return null;
}

// RN-01: no se repite la misma asignatura.
function reglaDuplicado(seccion, otras) {
  const repetida = otras.find((otra) => String(otra.subjectId._id) === String(seccion.subjectId._id));

  if (!repetida) {
    return null;
  }

  return String(repetida._id) === String(seccion._id)
    ? "Ya estás matriculado en esta sección"
    : `Ya tienes la asignatura ${seccion.subjectId.code} en otra sección`;
}

// RN-06: todos los prerrequisitos deben estar aprobados
function reglaPrerrequisitos(seccion, aprobadas) {
  const faltantes = (seccion.subjectId.prerequisiteIds || []).filter((id) => !aprobadas.has(String(id)));

  return faltantes.length > 0 ? "No cumples los prerrequisitos de esta asignatura" : null;
}

// RN-13: no se permite matricular una asignatura aprobada nuevamente
function reglaYaAprobada(seccion, aprobadas){
  return aprobadas.has(String(seccion.subjectId._id))
  ? `Ya aprobaste la asignatura ${seccion.subjectId.code}`
    : null;
}

// RN-05: dos bloques chocan si son del mismo día y cada uno empieza antes de que termine el otro
function hayChoque(seccionA, seccionB) {
  return seccionA.schedule.some((a) =>
    seccionB.schedule.some((b) => a.day === b.day && a.startMin < b.endMin && b.startMin < a.endMin)
  );
}

function reglaChoqueHorario(seccion, otras) {
  const choca = otras.find((otra) => hayChoque(seccion, otra));

  return choca ? `La sección choca con el horario de ${choca.subjectId.code}` : null;
}

// RN-04: debe quedar al menos un cupo
function reglaCupo(seccion) {
  return seccion.availableSeats > 0 ? null : "La sección ya no tiene cupos disponibles";
}

// RN-03: la suma de créditos no puede superar el máximo del período
function reglaCreditos(creditosTotales, periodo) {
  return creditosTotales > periodo.maxCredits
    ? `Superarías el máximo de ${periodo.maxCredits} créditos del período`
    : null;
}

// RN-08: el retiro es posible hasta la fecha limite del periodo
function reglaFechaRetiro(periodo, ahora = new Date()){
    return ahora <= new Date(periodo.whitdrawalDeadline) ? null : "El plazo de retiro termino";
}

// RF-06: revisa toda la selección provisional sin modificar nada y devuelve todos los conflictos
function evaluarSeleccion({ periodo, usuario, confirmadas, seleccionadas, ahora = new Date() }) {
  const conflictos = [];
  const aprobadas = new Set((usuario.approvedSubjectIds || []).map(String));

  const agregar = (seccion, regla, mensaje) => {
    conflictos.push({
      sectionId: seccion ? seccion._id : null,
      subjectCode: seccion ? seccion.subjectId.code : null,
      regla,
      mensaje,
    });
  };

  seleccionadas.forEach((seccion, indice) => {
    // Cada sección se compara con las ya matriculadas
    const otras = [...confirmadas, ...seleccionadas.slice(0, indice)];

    const revisiones = [
      ["RN-02", reglaSeccionDisponible(seccion, periodo, ahora)],
      ["RN-01", reglaDuplicado(seccion, otras)],
      ["RN-13", reglaYaAprobada(seccion, aprobadas)],
      ["RN-06", reglaPrerrequisitos(seccion, aprobadas)],
      ["RN-05", reglaChoqueHorario(seccion, otras)],
      ["RN-04", reglaCupo(seccion)],
    ];

    for (const [regla, mensaje] of revisiones) {
      if (mensaje) {
        agregar(seccion, regla, mensaje);
      }
    }
  });

  const sumar = (secciones) => secciones.reduce((total, s) => total + s.subjectId.credits, 0);
  const creditosConfirmados = sumar(confirmadas);
  const creditosSeleccionados = sumar(seleccionadas);

  const errorCreditos = reglaCreditos(creditosConfirmados + creditosSeleccionados, periodo);
  if (errorCreditos) {
    agregar(null, "RN-03", errorCreditos);
  }

  return {
    conflictos,
    resumen: {
      creditosConfirmados,
      creditosSeleccionados,
      creditosTotales: creditosConfirmados + creditosSeleccionados,
      maximoCreditos: periodo.maxCredits,
    },
  };
}

module.exports = {
  reglaSeccionDisponible,
  reglaDuplicado,
  reglaPrerrequisitos,
  reglaYaAprobada,
  reglaChoqueHorario,
  reglaCupo,
  reglaCreditos,
  reglaFechaRetiro,
  evaluarSeleccion,
};