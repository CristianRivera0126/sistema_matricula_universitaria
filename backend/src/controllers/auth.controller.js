const authService = require("../services/auth.service");
const { responderOk, responderError } = require("../utils/respuestas");

const registrar = async (req, res) => {
  try {
    const usuario = await authService.registrar(req.body || {});

    responderOk(res, usuario, "Usuario Creado Correctamente", 201);
  } catch (error) {
    responderError(res, error);
  }
};

const iniciarSesion = async (req, res) => {
  try {
    const resultado = await authService.iniciarSesion(req.body || {});

    responderOk(res, resultado, "Inicio de sesión correcto");
  } catch (error) {
    responderError(res, error);
  }
};

const obtenerPerfil = async (req, res) => {
  try {
    const perfil = await authService.obtenerPerfil(req.usuario._id);

    responderOk(res, perfil, "Perfil obtenido correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const actualizarPerfil = async (req, res) => {
  try {
    const perfil = await authService.actualizarPerfil(req.usuario._id, req.body || {});

    responderOk(res, perfil, "Perfil actualizado correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

const cambiarPassword = async (req, res) => {
  try {
    await authService.cambiarPassword(req.usuario._id, req.body || {});

    responderOk(res, null, "Contraseña actualizada correctamente");
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  registrar,
  iniciarSesion,
  cambiarPassword,
  obtenerPerfil,
  actualizarPerfil,
};