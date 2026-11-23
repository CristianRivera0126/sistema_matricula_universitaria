const User = require("../models/User");
const AppError = require("../utils/AppError");
const { verificarToken } = require("../utils/token");

// Comprueba que la petición trae un token válido y deja al usuario en req.usuario
async function autenticar(req, res, next) {
  try {
    const cabecera = req.headers.authorization || "";

    if (!cabecera.startsWith("Bearer ")) {
      throw new AppError("Debes iniciar sesión", 401);
    }

    const token = cabecera.slice(7).trim();

    let datos;
    try {
      datos = verificarToken(token);
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        throw new AppError("Tu sesión expiró, inicia sesión de nuevo", 401);
      }
      throw new AppError("Sesión inválida", 401);
    }

    // El usuario debe seguir existiendo y estar activo
    const usuario = await User.findById(datos.id).lean();

    if (!usuario || !usuario.isActive) {
      throw new AppError("Sesión inválida", 401);
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}

// Permite el paso solo a los roles indicados
function requerirRol(...roles) {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(new AppError("Debes iniciar sesión", 401));
    }

    if (!roles.includes(req.usuario.role)) {
      return next(new AppError("No tienes permiso para realizar esta acción", 403));
    }

    next();
  };
}

module.exports = { autenticar, requerirRol };