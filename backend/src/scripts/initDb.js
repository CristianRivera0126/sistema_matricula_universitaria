// Crea las colecciones y los índices en MongoDB (se puede ejecutar varias veces)
require("dotenv").config();
const mongoose = require("mongoose");
const models = require("../models");

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Falta la variable MONGODB_URI en el archivo .env");
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  console.log("Conectado a:", mongoose.connection.name);

  for (const Model of Object.values(models)) {
    await Model.init(); // crea la colección y sus índices
    await Model.syncIndexes(); // deja los índices iguales a los del modelo
    console.log("Colección lista:", Model.collection.name);
  }

  await mongoose.disconnect();
  console.log("Listo. Colecciones e índices creados.");
}

main().catch((error) => {
  console.error("Error:", error.message);
  process.exit(1);
});
