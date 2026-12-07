const adminService = require("../services/admin.service");
const { responderOk, responderError } = require("../utils/respuestas");

const listarAsignaturas = async (req, res) => {
  try {
    const asignaturas = await adminService.listarAsignaturas(req.query);

    responderOk(res, asignaturas, "Asignaturas obtenidas correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const crearAsignatura = async (req, res) => {
  try {
    const asignatura = await adminService.crearAsignatura(req.body || {});

    responderOk(res, asignatura, "Asignatura creada correctamente", 201);
  } catch (error) {
    responderError(res, error);
  }
};

const editarAsignatura = async (req, res) => {
  try {
    const asignatura = await adminService.editarAsignatura(req.params.id, req.body || {});

    responderOk(res, asignatura, "Asignatura actualizada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const desactivarAsignatura = async (req, res) => {
  try {
    const asignatura = await adminService.desactivarAsignatura(req.params.id);

    responderOk(res, asignatura, "Asignatura desactivada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const listarSecciones = async (req, res) => {
  try {
    const secciones = await adminService.listarSecciones(req.query);

    responderOk(res, secciones, "Secciones obtenidas correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const crearSeccion = async (req, res) => {
  try {
    const seccion = await adminService.crearSeccion(req.body || {});

    responderOk(res, seccion, "Sección creada correctamente", 201);
  } catch (error) {
    responderError(res, error);
  }
};

const editarSeccion = async (req, res) => {
  try {
    const seccion = await adminService.editarSeccion(req.params.id, req.body || {});

    responderOk(res, seccion, "Sección actualizada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const desactivarSeccion = async (req, res) => {
  try {
    const seccion = await adminService.desactivarSeccion(req.params.id);

    responderOk(res, seccion, "Sección desactivada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  listarAsignaturas,
  crearAsignatura,
  editarAsignatura,
  desactivarAsignatura,
  listarSecciones,
  crearSeccion,
  editarSeccion,
  desactivarSeccion
};