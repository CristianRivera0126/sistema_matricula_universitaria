const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Ruta de prueba para comprobar que la API está viva
app.get("/api/health", (req, res) => {
  res.json({ ok: true, mensaje: "API de matrícula funcionando" });
});

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({ ok: false, mensaje: "Ruta no encontrada" });
});

// Manejador de errores
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    ok: false,
    mensaje: err.message || "Error interno del servidor",
  });
});

module.exports = app;
