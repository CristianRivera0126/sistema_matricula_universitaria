const jwt = require("jsonwebtoken");

// Crea un token con el id y el rol del usuario
function generarToken(usuario) {
  if (!process.env.JWT_SECRET) {
    throw new Error("Falta la variable JWT_SECRET en el archivo .env");
  }

  return jwt.sign(
    { id: String(usuario._id), role: usuario.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

// Verifica el token y devuelve su contenido
function verificarToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { generarToken, verificarToken };