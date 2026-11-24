const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Career = require("../models/Career");
const AppError = require("../utils/AppError");
const { generarToken } = require("../utils/token");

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

// RF-02: inicio de sesión
const iniciarSesion = async (datos) => {
  const { email, password } = datos;

  // 1. Deben llegar los dos datos, como texto
  if (typeof email !== "string" || typeof password !== "string" || email.trim() === "" || password === "") {
    throw new AppError("Debes enviar el correo y la contraseña", 400);
  }

  // 2. Se busca al usuario pidiendo el hash, que el modelo oculta por defecto
  const usuario = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");

  // Mismo mensaje en todos los fallos, para no revelar qué correos existen
  const mensajeFallo = "Correo o contraseña incorrectos";

  if (!usuario || !usuario.isActive) {
    throw new AppError(mensajeFallo, 401);
  }

  // 3. Se compara la contraseña con el hash guardado
  const coincide = await bcrypt.compare(password, usuario.passwordHash);
  if (!coincide) {
    throw new AppError(mensajeFallo, 401);
  }

  // 4. Todo bien: se genera el token y se devuelve junto con los datos del usuario
  const token = generarToken(usuario);

  return { token, usuario: datosPublicos(usuario) };
};

// RF-03: consultar el perfil del usuario que inició sesión
const obtenerPerfil = async (idUsuario) => {
  const usuario = await User.findById(idUsuario).populate("careerId", "name code");

  if (!usuario) {
    throw new AppError("Usuario no encontrado", 404);
  }

  return datosPublicos(usuario);
};

// RF-03: actualizar el perfil. Solo se pueden cambiar estos campos
const actualizarPerfil = async (idUsuario, datos) => {
  const cambios = {};

  for (const campo of ["firstName", "lastName"]) {
    if (datos[campo] !== undefined) {
      if (typeof datos[campo] !== "string" || datos[campo].trim() === "") {
        throw new AppError(`El campo ${campo} no puede estar vacío`, 400);
      }
      cambios[campo] = datos[campo].trim();
    }
  }

  if (datos.phone !== undefined) {
    if (typeof datos.phone !== "string") {
      throw new AppError("El teléfono debe ser texto", 400);
    }
    cambios.phone = datos.phone.trim();
  }

  if (Object.keys(cambios).length === 0) {
    throw new AppError("No enviaste ningún dato para actualizar", 400);
  }

  const usuario = await User.findByIdAndUpdate(idUsuario, cambios, {
    new: true,
    runValidators: true,
  }).populate("careerId", "name code");

  if (!usuario) {
    throw new AppError("Usuario no encontrado", 404);
  }

  return datosPublicos(usuario);
};

// RF-03: cambio de contraseña del usuario que inició sesión
const cambiarPassword = async (idUsuario, datos) => {
  const { currentPassword, newPassword } = datos;

  if (typeof currentPassword !== "string" || typeof newPassword !== "string" || currentPassword === "") {
    throw new AppError("Debes enviar la contraseña actual y la nueva", 400);
  }

  validarPassword(newPassword);

  if (currentPassword === newPassword) {
    throw new AppError("La nueva contraseña debe ser diferente a la actual", 400);
  }

  const usuario = await User.findById(idUsuario).select("+passwordHash");

  if (!usuario) {
    throw new AppError("Usuario no encontrado", 404);
  }

  // Se usa 400 y no 401 para que el frontend no cierre la sesión por error
  const coincide = await bcrypt.compare(currentPassword, usuario.passwordHash);
  if (!coincide) {
    throw new AppError("La contraseña actual es incorrecta", 400);
  }

  usuario.passwordHash = await bcrypt.hash(newPassword, 10);
  await usuario.save();
};

module.exports = {
  registrar,
  iniciarSesion,
  cambiarPassword,
  obtenerPerfil,
  actualizarPerfil,
  validarPassword,
  datosPublicos,
};