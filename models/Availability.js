
const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    schedule: [
      {
        day: {
          type: String,
          required: true
        },

        enabled: {
          type: Boolean,
          default: false
        },

        startTime: {
          type: String,
          default: "09:00"
        },

        endTime: {
          type: String,
          default: "17:00"
        }
      }
    ],

    timezone: {
      type: String,
      default: "America/New_York"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Availability", availabilitySchema);
