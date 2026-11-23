// Error propio de la aplicación: además del mensaje guarda el código HTTP
// y, opcionalmente, un detalle (por ejemplo, la lista de conflictos).
class AppError extends Error {
  constructor(mensaje, status = 500, detalle = null) {
    super(mensaje);
    this.name = "AppError";
    this.status = status;
    this.detalle = detalle;
  }
}

module.exports = AppError;