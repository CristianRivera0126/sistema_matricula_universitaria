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

const obtenerAsignaturas = async (req, res) => {
  try {
    const asignaturas = await catalogService.obtenerAsignaturas(req.usuario, req.query);

    responderOk(res, asignaturas, "Asignaturas obtenidas correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const obtenerAsignaturaPorId = async (req, res) => {
  try {
    const asignatura = await catalogService.obtenerAsignaturaPorId(req.params.id);

    responderOk(res, asignatura, "Asignatura obtenida correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  obtenerCarreras,
  obtenerAsignaturas,
  obtenerAsignaturaPorId,
};