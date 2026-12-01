const mongoose = require("mongoose");
const appointmentSchema = new mongoose.Schema({
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  hostEmail: { type: String, required: true, lowercase: true, index: true },
  guestName: { type: String, required: true, trim: true },
  guestEmail: { type: String, required: true, lowercase: true, trim: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  time: { type: String, required: true }, // HH:mm (24-hour)
  duration: { type: Number, default: 30 },
  notes: { type: String, default: "" },
  status: { type: String, enum: ["booked", "cancelled"], default: "booked" }
}, { timestamps: true });
appointmentSchema.index({ hostId: 1, date: 1, time: 1, status: 1 });
module.exports = mongoose.model("Appointment", appointmentSchema);
