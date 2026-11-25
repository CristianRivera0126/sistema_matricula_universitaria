const enrollmentsService = require("../services/enrollments.service");
const { responderOk, responderError } = require("../utils/respuestas");

const obtenerMiMatricula = async (req, res) => {
  try {
    const datos = await enrollmentsService.obtenerMiMatricula(req.usuario);

    responderOk(res, datos, "Matrícula obtenida correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const agregarSeleccion = async (req, res) => {
  try {
    const datos = await enrollmentsService.agregarSeleccion(req.usuario, (req.body || {}).sectionId);

    responderOk(res, datos, "Sección agregada a tu selección", 201);
  } catch (error) {
    responderError(res, error);
  }
};

const quitarSeleccion = async (req, res) => {
  try {
    const datos = await enrollmentsService.quitarSeleccion(req.usuario, req.params.sectionId);

    responderOk(res, datos, "Sección quitada de tu selección");
  } catch (error) {
    responderError(res, error);
  }
};

const evaluarSeleccion = async (req, res) => {
  try {
    const resultado = await enrollmentsService.evaluarSeleccion(req.usuario);

    responderOk(res, resultado, "Selección revisada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  obtenerMiMatricula,
  agregarSeleccion,
  quitarSeleccion,
  evaluarSeleccion,
};