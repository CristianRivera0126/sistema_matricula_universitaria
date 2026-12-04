const express = require("express");

const router = express.Router();

const authController = require("../controllers/auth.controller");
const { autenticar, requerirRol } = require("../middlewares/auth");

// Rutas públicas
router.post("/login", authController.iniciarSesion);

// Solo un admin puede crear usuarios
router.post("/registro", autenticar, requerirRol("admin"), authController.registrar);

// Rutas protegidas: requieren token
router.get("/perfil", autenticar, authController.obtenerPerfil);
router.put("/perfil", autenticar, authController.actualizarPerfil);
router.put("/password", autenticar, authController.cambiarPassword);

module.exports = router; 