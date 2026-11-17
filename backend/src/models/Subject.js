const { Schema, model } = require("mongoose");

const subjectSchema = new Schema(
  {
    // Por ejemplo INF-301
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    credits: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      validate: { validator: Number.isInteger, message: "Los créditos deben ser un número entero" },
    },
    careerIds: [{ type: Schema.Types.ObjectId, ref: "Career" }],
    prerequisiteIds: [{ type: Schema.Types.ObjectId, ref: "Subject" }],
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Búsqueda del catálogo por código o nombre
subjectSchema.index({ code: "text", name: "text" }, { default_language: "spanish" });

module.exports = model("Subject", subjectSchema, "subjects");
