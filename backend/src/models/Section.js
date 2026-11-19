const { Schema, model } = require("mongoose");

// Horario normalizado: día (1 = lunes ... 7 = domingo) y minutos desde la medianoche
// Por ejemplo 08:00 = 480 y 09:30 = 570
const scheduleSchema = new Schema(
  {
    day: { type: Number, required: true, min: 1, max: 7 },
    startMin: { type: Number, required: true, min: 0, max: 1439 },
    endMin: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
      validate: {
        validator: function (value) {
          return value > this.startMin;
        },
        message: "La hora de fin debe ser mayor que la de inicio",
      },
    },
  },
  { _id: false }
);

const sectionSchema = new Schema(
  {
    subjectId: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    // Por ejemplo 0800
    sectionCode: { type: String, required: true, trim: true },
    teacherId: {type: Schema.Types.ObjectId, ref: "Teacher", required: true},
    classroom: { type: String, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    // Cupos libres. Se descuenta de forma atómica al confirmar la matrícula
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (value) {
          return value <= this.capacity;
        },
        message: "Los cupos disponibles no pueden superar el cupo máximo",
      },
    },
    schedule: { type: [scheduleSchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

sectionSchema.index({ subjectId: 1, periodId: 1, sectionCode: 1 }, { unique: true });
sectionSchema.index({ periodId: 1, isActive: 1 });

module.exports = model("Section", sectionSchema, "sections");
