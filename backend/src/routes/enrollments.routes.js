const express = require("express");

const router = express.Router();

const enrollmentsController = require("../controllers/enrollments.controller");
const { autenticar, requerirRol } = require("../middlewares/auth");

// para estudiantes
router.use(autenticar, requerirRol("student"));

router.get("/me", enrollmentsController.obtenerMiMatricula);

// Selección provisional
router.post("/selection", enrollmentsController.agregarSeleccion);
router.get("/selection/check", enrollmentsController.evaluarSeleccion);
router.delete("/selection/:sectionId", enrollmentsController.quitarSeleccion);

// Confirmación de la selección provisional
router.post("/confirm", enrollmentsController.confirmarMatricula);

module.exports = router;