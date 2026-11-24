const catalogService = require("../services/catalog.service");
const { responderOk, responderError } = require("../utils/respuestas");

const obtenerCarreras = async (req, res) => {
  try {
    const carreras = await catalogService.obtenerCarreras();

    responderOk(res, carreras, "Carreras obtenidas correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  obtenerCarreras,
};