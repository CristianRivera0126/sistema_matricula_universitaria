const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("Falta la variable MONGO_URI en el archivo .env");
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log("MongoDB conectado:", mongoose.connection.name);
}

module.exports = connectDB;
