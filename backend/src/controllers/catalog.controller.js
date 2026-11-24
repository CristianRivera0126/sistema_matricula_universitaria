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

const obtenerDocentes = async (req, res) => {
  try {
    const docentes = await catalogService.obtenerDocentes();

    responderOk(res, docentes, "Docentes obtenidos correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const obtenerPeriodoActual = async (req, res) => {
  try {
    const periodo = await catalogService.obtenerPeriodoActual();

    responderOk(res, periodo, "Período obtenido correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const obtenerSecciones = async (req, res) => {
  try {
    const secciones = await catalogService.obtenerSecciones(req.query);

    responderOk(res, secciones, "Secciones obtenidas correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  obtenerDocentes,
  obtenerPeriodoActual,
  obtenerSecciones,
  obtenerCarreras,
  obtenerAsignaturas,
  obtenerAsignaturaPorId,
};