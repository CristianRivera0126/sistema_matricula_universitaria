const { Schema, model } = require("mongoose");

// Cada asignatura dentro de la matrícula del estudiante
const itemSchema = new Schema(
  {
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    credits: { type: Number, required: true, min: 1 },
    // selected = selección provisional, confirmed = matriculada, withdrawn = retirada
    status: { type: String, enum: ["selected", "confirmed", "withdrawn"], default: "selected" },
    confirmedAt: { type: Date },
    withdrawnAt: { type: Date },
  },
  { _id: false }
);

// Una matrícula por estudiante y período
const enrollmentSchema = new Schema(
  {
    // Código del comprobante, por ejemplo MAT-2026-000124
    code: { type: String, required: true, unique: true, trim: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    items: { type: [itemSchema], default: [] },
    // Suma de créditos de los items confirmados. Se recalcula en cada cambio
    totalCredits: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

enrollmentSchema.index({ studentId: 1, periodId: 1 }, { unique: true });
enrollmentSchema.index({ "items.sectionId": 1 });

module.exports = model("Enrollment", enrollmentSchema, "enrollments");
