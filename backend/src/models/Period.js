const { Schema, model } = require("mongoose");

const periodSchema = new Schema(
  {
    // Por ejemplo "II período 2026"
    name: { type: String, required: true, unique: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    enrollmentStart: { type: Date, required: true },
    enrollmentEnd: { type: Date, required: true },
    withdrawalDeadline: { type: Date, required: true },
    maxCredits: { type: Number, default: 18, min: 1 },
    status: { type: String, enum: ["planned", "open", "closed"], default: "planned" },
  },
  { timestamps: true }
);

// A lo sumo un período abierto a la vez
periodSchema.index({ status: 1 }, { unique: true, partialFilterExpression: { status: "open" } });

module.exports = model("Period", periodSchema, "periods");
