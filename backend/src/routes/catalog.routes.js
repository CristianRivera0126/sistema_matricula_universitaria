const express = require("express");

const router = express.Router();

const catalogController = require("../controllers/catalog.controller");

// el formulario de registro necesita la lista de carreras
router.get("/careers", catalogController.obtenerCarreras);

module.exports = router;