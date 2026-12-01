const mongoose = require("mongoose");
const availabilitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  duration: { type: Number, default: 30 },
  days: [{ day: { type: Number, required: true }, enabled: { type: Boolean, default: false }, start: { type: String, default: "09:00" }, end: { type: String, default: "17:00" } }]
}, { timestamps: true });
module.exports = mongoose.model("Availability", availabilitySchema);
