const express = require("express");

const router = express.Router();

const authController = require("../controllers/controller");

// Rutas públicas
router.post("/registro", authController.registrar);

module.exports = router;