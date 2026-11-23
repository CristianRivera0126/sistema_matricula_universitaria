const express = require("express");
const cors = require("cors");
const AppError = require("./utils/AppError");
const {responderOk, responderError } = require("./utils/respuestas");
const routes = require("./routes");

const app = express();

app.use(cors());
app.use(express.json());

// Ruta de prueba para comprobar que la API está viva
app.get("/api/health", (req, res) => {
  responderOk(res, null,  "API de matrícula funcionando" );
});

//Todas las rutas de los módulos
app.use("/api",routes)

// Ruta no encontrada
app.use((req, res) => {
  responderError(res,new AppError("Ruta no encontrada", 404));
});

// Manejador de errores
app.use((err, req, res, next) => {
  responderError(res, err);
});

module.exports = app;
