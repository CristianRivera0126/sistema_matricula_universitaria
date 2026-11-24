const express = require("express");

const router = express.Router();

const authController = require("../controllers/auth.controller");
const { autenticar } = require("../middlewares/auth");

// Rutas públicas
router.post("/registro", authController.registrar);
router.post("/login", authController.iniciarSesion);

// Rutas protegidas: requieren token
router.get("/perfil", autenticar, authController.obtenerPerfil);
router.put("/perfil", autenticar, authController.actualizarPerfil);
router.put("/password", autenticar, authController.cambiarPassword);

module.exports = router;