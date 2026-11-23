// Carga los datos de demostración en MongoDB.
// Se puede ejecutar varias veces: primero vacía las colecciones y luego las vuelve a llenar.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const {
  User,
  Career,
  Subject,
  Period,
  Teacher,
  Section,
  Enrollment,
  EnrollmentEvent,
} = require("../models");

// Contraseñas de demostración
const CLAVE_ADMIN = "Admin123!";
const CLAVE_ESTUDIANTE = "Estudiante123!";

// Convierte "08:30" en minutos desde la medianoche (510)
function aMinutos(hora) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

// Fecha relativa a hoy: positivo = futuro, negativo = pasado
function enDias(dias) {
  return new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
}

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("Falta la variable MONGO_URI en el archivo .env");
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log("Conectado a:", mongoose.connection.name);

  // 1. Limpiar todas las colecciones
  for (const Modelo of [EnrollmentEvent, Enrollment, Section, Subject, Teacher, Period, Career, User]) {
    await Modelo.deleteMany({});
  }
  console.log("Colecciones vaciadas");

  // 2. Carreras
  const carrerasCreadas = await Career.insertMany([
    { code: "INF", name: "Ingeniería en Sistemas" },
    { code: "IND", name: "Ingeniería Industrial" },
    { code: "ADM", name: "Administración de Empresas" },
    { code: "CON", name: "Contaduría Pública" },
  ]);
  const carrera = {};
  carrerasCreadas.forEach((c) => (carrera[c.code] = c._id));

  // 3. Docentes
  const docentesCreados = await Teacher.insertMany([
    { firstName: "Marta", lastName: "Reyes", email: "docente1@universidad.edu", department: "Ingeniería en Sistemas" },
    { firstName: "Luis", lastName: "Pineda", email: "docente2@universidad.edu", department: "Ingeniería en Sistemas" },
    { firstName: "Carmen", lastName: "Flores", email: "docente3@universidad.edu", department: "Ingeniería en Sistemas" },
    { firstName: "Jorge", lastName: "Banegas", email: "docente4@universidad.edu", department: "Matemática" },
    { firstName: "Sandra", lastName: "Mejía", email: "docente5@universidad.edu", department: "Ingeniería Industrial" },
  ]);
  const docente = {};
  docentesCreados.forEach((d) => (docente[d.email] = d._id));

  // 4. Período abierto, con fechas relativas a hoy
  const anio = new Date().getFullYear();
  const periodo = await Period.create({
    name: `II período ${anio}`,
    startDate: enDias(-14),
    endDate: enDias(90),
    enrollmentStart: enDias(-7),
    enrollmentEnd: enDias(30),
    withdrawalDeadline: enDias(45),
    maxCredits: 18,
    status: "open",
  });

  // 5. Asignaturas
  const datosAsignaturas = [
    { code: "INF-101", name: "Fundamentos de Programación", credits: 4, carreras: ["INF"] },
    { code: "INF-201", name: "Programación Web I", credits: 4, carreras: ["INF"], prerrequisitos: ["INF-101"] },
    { code: "INF-301", name: "Programación Web II", credits: 4, carreras: ["INF"], prerrequisitos: ["INF-201"] },
    { code: "INF-230", name: "Bases de Datos I", credits: 4, carreras: ["INF"], prerrequisitos: ["INF-101"] },
    { code: "INF-322", name: "Bases de Datos II", credits: 4, carreras: ["INF"], prerrequisitos: ["INF-230"] },
    { code: "INF-340", name: "Redes de Computadoras", credits: 3, carreras: ["INF"] },
    { code: "INF-350", name: "Ingeniería de Software", credits: 3, carreras: ["INF"] },
    { code: "MAT-101", name: "Matemática I", credits: 4, carreras: ["INF", "IND"] },
    { code: "MAT-210", name: "Matemática Discreta", credits: 3, carreras: ["INF", "IND"] },
    { code: "IND-110", name: "Introducción a la Ingeniería Industrial", credits: 3, carreras: ["IND"] },
    { code: "ADM-101", name: "Administración General", credits: 3, carreras: ["ADM", "CON"] },
  ];

  const asignaturasCreadas = await Subject.insertMany(
    datosAsignaturas.map((a) => ({
      code: a.code,
      name: a.name,
      credits: a.credits,
      careerIds: a.carreras.map((c) => carrera[c]),
    }))
  );
  const asignatura = {};
  asignaturasCreadas.forEach((a) => (asignatura[a.code] = a._id));

  //Se asignan prerrequisitos
  for (const a of datosAsignaturas) {
    if (a.prerrequisitos) {
      await Subject.updateOne(
        { _id: asignatura[a.code] },
        { prerequisiteIds: a.prerrequisitos.map((p) => asignatura[p]) }
      );
    }
  }

  // 6. Secciones. Días: 1 = lunes ... 7 = domingo
  // [asignatura, sección, docente, aula, cupo máximo, cupos libres, días, inicio, fin]
  const datosSecciones = [
    ["INF-301", "0800", "docente1", "B-204", 40, 10, [1, 3], "08:00", "09:30"],
    ["INF-322", "1000", "docente2", "Lab-3", 35, 4, [2, 4], "10:00", "11:30"],
    ["INF-340", "1000", "docente3", "A-110", 35, 2, [2, 4], "10:00", "11:30"], // choca con INF-322
    ["INF-350", "1300", "docente1", "B-101", 35, 12, [1, 5], "13:00", "14:30"],
    ["MAT-210", "1500", "docente4", "C-301", 30, 0, [2, 4], "15:00", "16:30"], // sin cupo
    ["MAT-101", "0700", "docente4", "C-201", 40, 1, [2, 4], "07:00", "08:30"], // último cupo
    ["INF-101", "0700", "docente2", "Lab-1", 40, 25, [1, 3], "07:00", "08:30"],
    ["INF-101", "1400", "docente5", "Lab-2", 40, 40, [2, 4], "14:00", "15:30"],
    ["INF-201", "0930", "docente3", "Lab-1", 40, 20, [1, 3], "09:30", "11:00"], // empieza cuando termina INF-301
    ["INF-230", "1130", "docente2", "Lab-3", 40, 20, [2, 4], "11:30", "13:00"], // empieza cuando termina INF-322
    ["IND-110", "0830", "docente5", "D-102", 40, 30, [2, 4], "08:30", "10:00"],
    ["ADM-101", "1600", "docente5", "D-205", 40, 30, [1, 3], "16:00", "17:30"],
  ];

  await Section.insertMany(
    datosSecciones.map(([codigo, seccion, doc, aula, cupo, libres, dias, inicio, fin]) => ({
      subjectId: asignatura[codigo],
      periodId: periodo._id,
      sectionCode: seccion,
      teacherId: docente[`${doc}@universidad.edu`],
      classroom: aula,
      capacity: cupo,
      availableSeats: libres,
      schedule: dias.map((dia) => ({ day: dia, startMin: aMinutos(inicio), endMin: aMinutos(fin) })),
    }))
  );

  // 7. Usuarios. Cada contraseña se convierte en hash una sola vez
  const hashAdmin = await bcrypt.hash(CLAVE_ADMIN, 10);
  const hashEstudiante = await bcrypt.hash(CLAVE_ESTUDIANTE, 10);

  await User.insertMany([
    {
      firstName: "Administrador",
      lastName: "Académico",
      email: "admin@universidad.edu",
      passwordHash: hashAdmin,
      role: "admin",
    },
    {
      // Puede matricular INF-301 e INF-322 (tiene los prerrequisitos aprobados)
      firstName: "Ana",
      lastName: "Martínez",
      email: "ana.martinez@universidad.edu",
      accountNumber: "20241001",
      passwordHash: hashEstudiante,
      role: "student",
      careerId: carrera.INF,
      approvedSubjectIds: [asignatura["INF-101"], asignatura["INF-201"], asignatura["INF-230"]],
    },
    {
      // Sin asignaturas aprobadas
      firstName: "Carlos",
      lastName: "López",
      email: "carlos.lopez@universidad.edu",
      accountNumber: "20241002",
      passwordHash: hashEstudiante,
      role: "student",
      careerId: carrera.INF,
    },
    {
      // De otra carrera
      firstName: "Sofía",
      lastName: "Hernández",
      email: "sofia.hernandez@universidad.edu",
      accountNumber: "20241003",
      passwordHash: hashEstudiante,
      role: "student",
      careerId: carrera.IND,
      approvedSubjectIds: [asignatura["MAT-101"]],
    },
  ]);

  // 8. Resumen
  console.log("\nDatos creados:");
  for (const Modelo of [Career, Teacher, Period, Subject, Section, User]) {
    console.log(`  ${Modelo.collection.name}: ${await Modelo.countDocuments()}`);
  }

  console.log("\nCredenciales de demostración:");
  console.log(`  Administrador: admin@universidad.edu / ${CLAVE_ADMIN}`);
  console.log(`  Estudiantes:   ana.martinez@universidad.edu, carlos.lopez@universidad.edu, sofia.hernandez@universidad.edu / ${CLAVE_ESTUDIANTE}`);

  await mongoose.disconnect();
  console.log("\nSeed completado.");
}

main().catch(async (error) => {
  console.error("Error en el seed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});