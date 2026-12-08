
const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    guestName: {
      type: String,
      required: true,
      trim: true
    },

    guestEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    title: {
      type: String,
      default: "Appointment"
    },

    startAt: {
      type: Date,
      required: true
    },

    endAt: {
      type: Date,
      required: true
    },

    status: {
      type: String,
      enum: ["upcoming", "cancelled"],
      default: "upcoming"
    }
  },
  {
    timestamps: true
  }
);

appointmentSchema.index({
  userId: 1,
  startAt: 1,
  endAt: 1
});

module.exports = mongoose.model("Appointment", appointmentSchema);
