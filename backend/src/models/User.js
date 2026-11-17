const { Schema, model } = require("mongoose");

const userSchema = new Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Solo los estudiantes tienen número de cuenta y carrera
    accountNumber: {
      type: String,
      trim: true,
      required: function () {
        return this.role === "student";
      },
    },
    // Hash de la contraseña. Nunca se devuelve en las consultas
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "admin"], required: true, default: "student" },
    careerId: {
      type: Schema.Types.ObjectId,
      ref: "Career",
      required: function () {
        return this.role === "student";
      },
    },
    // Asignaturas aprobadas (datos de prueba) para validar prerrequisitos
    approvedSubjectIds: [{ type: Schema.Types.ObjectId, ref: "Subject" }],
    phone: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Número de cuenta único, solo cuando existe (los administradores no tienen)
userSchema.index(
  { accountNumber: 1 },
  { unique: true, partialFilterExpression: { accountNumber: { $type: "string" } } }
);

module.exports = model("User", userSchema, "users");
