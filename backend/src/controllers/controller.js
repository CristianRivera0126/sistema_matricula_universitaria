const authService = require("../services/service");
const { responderOk, responderError } = require("../utils/respuestas");

const registrar = async (req, res) => {
  try {
    const usuario = await authService.registrar(req.body || {});

    responderOk(res, usuario, "Cuenta creada correctamente", 201);
  } catch (error) {
    responderError(res, error);
  }
};

module.exports = {
  registrar,
};