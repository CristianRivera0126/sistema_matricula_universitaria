const { Schema, model } = require("mongoose");

// Historial de solo agregar: estos documentos nunca se editan ni se eliminan
const enrollmentEventSchema = new Schema(
  {
    type: { type: String, enum: ["ENROLLED", "WITHDRAWN"], required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    enrollmentId: { type: Schema.Types.ObjectId, ref: "Enrollment", required: true },
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    // +4 al matricular, -3 al retirar, etc.
    creditsDelta: { type: Number, required: true },
    performedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

enrollmentEventSchema.index({ studentId: 1, occurredAt: -1 });
enrollmentEventSchema.index({ sectionId: 1 });

module.exports = model("EnrollmentEvent", enrollmentEventSchema, "enrollmentEvents");
