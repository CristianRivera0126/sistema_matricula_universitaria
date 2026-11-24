const express = require("express");

const router = express.Router();

const catalogController = require("../controllers/catalog.controller");
const { autenticar } = require("../middlewares/auth");

// el formulario de registro necesita la lista de carreras
router.get("/careers", catalogController.obtenerCarreras);

// requieren token
router.get("/subjects", autenticar, catalogController.obtenerAsignaturas);
router.get("/subjects/:id", autenticar, catalogController.obtenerAsignaturaPorId);

module.exports = router;