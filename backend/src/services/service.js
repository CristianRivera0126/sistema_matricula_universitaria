const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Career = require("../models/Career");
const AppError = require("../utils/AppError");

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// La contraseña debe tener mínimo 8 caracteres, con letras y números
function validarPassword(password) {
  const valida =
    typeof password === "string" &&
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password);

  if (!valida) {
    throw new AppError("La contraseña debe tener al menos 8 caracteres, con letras y números", 400);
  }
}

// Devuelve el usuario sin el hash de la contraseña
function datosPublicos(usuario) {
  const datos = usuario.toObject ? usuario.toObject() : { ...usuario };
  delete datos.passwordHash;
  delete datos.__v;
  return datos;
}

// RF-01: registro de un estudiante
const registrar = async (datos) => {
  const { firstName, lastName, email, accountNumber, careerId, password } = datos;

  // 1. Todos los campos son obligatorios y deben ser texto
  const campos = { firstName, lastName, email, accountNumber, careerId, password };
  const faltantes = Object.entries(campos)
    .filter(([, valor]) => typeof valor !== "string" || valor.trim() === "")
    .map(([nombre]) => nombre);

  if (faltantes.length > 0) {
    throw new AppError("Faltan campos obligatorios", 400, faltantes);
  }

  // 2. Formato del correo y de la contraseña
  const correo = email.trim().toLowerCase();
  if (!REGEX_CORREO.test(correo)) {
    throw new AppError("El correo no tiene un formato válido", 400);
  }
  validarPassword(password);

  // 3. La carrera debe existir y estar activa
  if (!mongoose.Types.ObjectId.isValid(careerId)) {
    throw new AppError("La carrera seleccionada no es válida", 400);
  }
  const carrera = await Career.findOne({ _id: careerId, isActive: true });
  if (!carrera) {
    throw new AppError("La carrera seleccionada no existe", 400);
  }

  // 4. El correo y el número de cuenta no pueden estar repetidos
  const cuenta = accountNumber.trim();
  if (await User.findOne({ email: correo })) {
    throw new AppError("Este correo ya está registrado", 409);
  }
  if (await User.findOne({ accountNumber: cuenta })) {
    throw new AppError("Este número de cuenta ya está registrado", 409);
  }

  // 5. Se guarda el hash, nunca la contraseña. El rol siempre es student
  const passwordHash = await bcrypt.hash(password, 10);

  const usuario = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: correo,
    accountNumber: cuenta,
    careerId: carrera._id,
    passwordHash,
    role: "student",
  });

  return datosPublicos(usuario);
};

module.exports = {
  registrar,
  validarPassword,
  datosPublicos,
};