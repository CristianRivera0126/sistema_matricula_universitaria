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

const confirmarMatricula = async (req, res) => {
  try {
    const datos = await enrollmentsService.confirmarMatricula(req.usuario);

    responderOk(res, datos, "Matrícula confirmada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const retirarAsignatura = async (req,res) => {
    try {
        const datos = await enrollmentsService.retirarAsignatura(req.usuario, (req.body || {}).sectionId);

        responderOk(res,datos, "Asignatura retirada correctamente");
    } catch (error){
        responderError(res, error);
    }
};

const obtenerHistorial = async (req, res) => {
    try{
        const eventos = await enrollmentsService.obtenerHistorial(req.usuario);

        responderOk(res, eventos, "Historial obtenido correctamente");
    } catch(error){
        responderError(res,error);
    }
};

module.exports = {
  obtenerHistorial,
  retirarAsignatura,  
  confirmarMatricula,
  obtenerMiMatricula,
  agregarSeleccion,
  quitarSeleccion,
  evaluarSeleccion,
};