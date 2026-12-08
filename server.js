
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const path = require("path");

const User = require("./models/User");
const Appointment = require("./models/Appointment");
const Availability = require("./models/Availability");

dotenv.config();

const app = express();

// Allow server to read JSON and form information
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve your HTML files from the public folder
app.use(express.static(path.join(__dirname, "public")));

//automatically send to create_account.html when clicking root link
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "create_account.html"));
});

// Create account route
app.post("/api/register", async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        // Check that all fields are filled in
        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        // Validate email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email."
            });
        }

        // Validate password
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            });
        }

        // Check whether email already exists
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        // Hash password before saving
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        const newUser = new User({
            fullName,
            email: email.toLowerCase().trim(),
            password: hashedPassword
        });

        // Save account to MongoDB
        await newUser.save();

        res.status(201).json({
            message: "Account created successfully!"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error creating account."
        });
    }
});

// Sign in route
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter your email and password."
            });
        }

        // Find user by email
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Compare entered password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        res.json({
            message: "Login successful!",
            redirect: "/dashboard.html"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server error signing in."
        });
    }
});

// Retrieve all appointments for a user
app.get("/api/appointments", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Valid userId required." });
    }

    const appointments = await Appointment.find({
      userId,
      status: "upcoming"
    }).sort({ startAt: 1 });

    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not retrieve appointments." });
  }
});

// Create a new appointment
app.post("/api/appointments", async (req, res) => {
  try {
    const {
      userId,
      guestName,
      guestEmail,
      title,
      startAt,
      endAt
    } = req.body;

    if (
      !userId ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !guestName ||
      !guestEmail ||
      !startAt ||
      !endAt
    ) {
      return res.status(400).json({
        message: "Please provide all required appointment information."
      });
    }

    const start = new Date(startAt);
    const end = new Date(endAt);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return res.status(400).json({
        message: "Please provide valid appointment times."
      });
    }

    const userExists = await User.findById(userId);

    if (!userExists) {
      return res.status(404).json({ message: "User not found." });
    }

    // Check for overlapping appointments
    const conflict = await Appointment.findOne({
      userId,
      status: "upcoming",
      startAt: { $lt: end },
      endAt: { $gt: start }
    });

    if (conflict) {
      return res.status(409).json({
        message: "This time slot is already booked."
      });
    }

    const appointment = await Appointment.create({
      userId,
      guestName,
      guestEmail,
      title: title || "Appointment",
      startAt: start,
      endAt: end
    });

    res.status(201).json({
      message: "Appointment created successfully!",
      appointment
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not create appointment."
    });
  }
});

// Cancel an appointment
app.put("/api/appointments/:id/cancel", async (req, res) => {
  try {
    const { userId } = req.body;
    const { id } = req.params;

    if (
      !userId ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      return res.status(400).json({ message: "Invalid user or appointment ID." });
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, userId, status: "upcoming" },
      { status: "cancelled" },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found."
      });
    }

    res.json({
      message: "Appointment cancelled successfully!",
      appointment
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not cancel appointment."
    });
  }
});

// Retrieve availability
app.get("/api/availability", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Valid userId required." });
    }

    let availability = await Availability.findOne({ userId });

    if (!availability) {
      const days = [
        "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday", "Sunday"
      ];

      availability = await Availability.create({
        userId,
        schedule: days.map(day => ({
          day,
          enabled: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].includes(day),
          startTime: "09:00",
          endTime: "17:00"
        }))
      });
    }

    res.json(availability);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not retrieve availability."
    });
  }
});

// Save availability
app.put("/api/availability", async (req, res) => {
  try {
    const { userId, schedule, timezone } = req.body;

    if (
      !userId ||
      !mongoose.Types.ObjectId.isValid(userId) ||
      !Array.isArray(schedule)
    ) {
      return res.status(400).json({
        message: "Valid userId and schedule are required."
      });
    }

    const validDays = [
      "Monday", "Tuesday", "Wednesday",
      "Thursday", "Friday", "Saturday", "Sunday"
    ];

    if (
      schedule.length !== 7 ||
      !validDays.every(day => schedule.some(item => item.day === day))
    ) {
      return res.status(400).json({
        message: "A complete weekly schedule is required."
      });
    }

    for (const day of schedule) {
      if (
        typeof day.enabled !== "boolean" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(day.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(day.endTime) ||
        (day.enabled && day.endTime <= day.startTime)
      ) {
        return res.status(400).json({
          message: "Invalid availability times."
        });
      }
    }

    const availability = await Availability.findOneAndUpdate(
      { userId },
      {
        userId,
        schedule,
        timezone: timezone || "America/New_York"
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    res.json({
      message: "Availability saved successfully!",
      availability
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not save availability."
    });
  }
});


// Connect to MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("Finally Connected to MongoDB:)");

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, "0.0.0.0",() => {
            console.log(`Server running at port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("MongoDB connection failed:", error);
    });
