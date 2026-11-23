const AppError = require("./AppError");

// Respuesta de éxito
function responderOk(res, datos = null, mensaje = "Operación realizada correctamente", status = 200) {
  const cuerpo = { ok: true, mensaje };

  if (datos !== null && datos !== undefined) {
    cuerpo.datos = datos;
    if (Array.isArray(datos)) {
      cuerpo.total = datos.length;
    }
  }

  return res.status(status).json(cuerpo);
}

// Respuesta de error
function responderError(res, error) {
  // Error lanzado a propósito
  if (error instanceof AppError) {
    const cuerpo = { ok: false, mensaje: error.message };
    if (error.detalle) {
      cuerpo.error = error.detalle;
    }
    return res.status(error.status).json(cuerpo);
  }

  // El cuerpo de la petición no es un JSON válido
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, mensaje: "El cuerpo de la petición no es un JSON válido" });
  }

  // Falló una validación del modelo de Mongoose
  if (error.name === "ValidationError") {
    return res.status(400).json({
      ok: false,
      mensaje: "Datos inválidos",
      error: Object.values(error.errors).map((e) => e.message),
    });
  }

  // Un identificador con formato incorrecto
  if (error.name === "CastError") {
    return res.status(400).json({ ok: false, mensaje: `Valor inválido para el campo ${error.path}` });
  }

  // Valor duplicado en un índice único
  if (error.code === 11000) {
    return res.status(409).json({
      ok: false,
      mensaje: "Ya existe un registro con ese valor",
      error: Object.keys(error.keyPattern || {}),
    });
  }

  // Cualquier otro error
  console.error(error);
  return res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
}

module.exports = { responderOk, responderError };