const express = require("express");

const router = express.Router();

const adminController = require("../controllers/admin.controller");
const { autenticar, requerirRol } = require("../middlewares/auth");

// Todas son solo para administradores
router.use(autenticar, requerirRol("admin"));

// Asignaturas
router.get("/subjects", adminController.listarAsignaturas);
router.post("/subjects", adminController.crearAsignatura);
router.put("/subjects/:id", adminController.editarAsignatura);
router.delete("/subjects/:id", adminController.desactivarAsignatura);

// Secciones
router.get("/sections", adminController.listarSecciones);
router.post("/sections", adminController.crearSeccion);
router.put("/sections/:id", adminController.editarSeccion);
router.delete("/sections/:id", adminController.desactivarSeccion);

module.exports = router;