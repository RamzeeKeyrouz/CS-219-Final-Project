
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const path = require("path");
const crypto = require("crypto");

const Session = require("./models/Sessions");
const User = require("./models/User");
const Appointment = require("./models/Appointment");
const Availability = require("./models/Availability");

dotenv.config();

const app = express();

// Session configuration
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

// Weekly availability days
const WEEK_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

// Shared session cookie settings
const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

// Validate email addresses
function isValidEmail(email) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(email.trim());
}

// Hash session tokens
function hashSessionToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

// Read the session cookie from the browser
function getSessionToken(req) {
    const cookies = req.headers.cookie || "";

    const sessionCookie = cookies
        .split(";")
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith("sessionToken="));

    return sessionCookie
        ? decodeURIComponent(sessionCookie.substring("sessionToken=".length))
        : null;
}

// Verify the user's session
async function requireAuth(req, res, next) {
    try {
        const token = getSessionToken(req);

        if (!token) {
            return res.status(401).json({
                message: "Please sign in."
            });
        }

        const tokenHash = hashSessionToken(token);

        const session = await Session.findOne({
            tokenHash,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return res.status(401).json({
                message: "Your session has expired. Please sign in again."
            });
        }

        const user = await User.findById(session.userId);

        if (!user) {
            await Session.deleteOne({ _id: session._id });

            return res.status(401).json({
                message: "User account not found."
            });
        }

        req.user = user;
        req.session = session;

        next();

    } catch (error) {
        console.error("Authentication error:", error);

        res.status(500).json({
            message: "Could not verify your session."
        });
    }
}

// Allow server to read JSON and form information
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Send visitors to the account creation page
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "create_account.html"));
});

// Protect the dashboard
app.get("/dashboard.html", requireAuth, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

// Serve other public files
app.use(express.static(path.join(__dirname, "public")));

// Create account route
app.post("/api/register", async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please enter a valid email."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = new User({
            fullName,
            email: email.toLowerCase().trim(),
            password: hashedPassword
        });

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

// Sign in and create a persistent session
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter your email and password."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // Generate a secure random session token
        const token = crypto.randomBytes(32).toString("hex");

        // Hash the token before storing it
        const tokenHash = hashSessionToken(token);

        const expiresAt = new Date(Date.now() + SESSION_DURATION);

        await Session.create({
            userId: user._id,
            tokenHash,
            expiresAt
        });

        // Send the original token in an HTTP-only cookie
        res.cookie("sessionToken", token, {
            ...SESSION_COOKIE_OPTIONS,
            maxAge: SESSION_DURATION
        });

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

// Get the currently logged-in user
app.get("/api/me", requireAuth, (req, res) => {
    res.json({
        user: {
            id: req.user._id,
            fullName: req.user.fullName,
            email: req.user.email
        }
    });
});

// Sign out and destroy the session
app.post("/api/logout", async (req, res) => {
    try {
        const token = getSessionToken(req);

        if (token) {
            const tokenHash = hashSessionToken(token);

            await Session.deleteOne({ tokenHash });
        }

        res.clearCookie("sessionToken", SESSION_COOKIE_OPTIONS);

        res.json({
            message: "Signed out successfully."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Could not sign out."
        });
    }
});

// Retrieve appointments for the logged-in user
app.get("/api/appointments", requireAuth, async (req, res) => {
    try {
        const status = req.query.status || "upcoming";

        const filter = {
            userId: req.user._id
        };

        if (status !== "all") {
            if (!["upcoming", "cancelled"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid appointment status."
                });
            }

            filter.status = status;
        }

        const appointments = await Appointment.find(filter)
            .sort({ startAt: 1 });

        res.json(appointments);

    } catch (error) {
        console.error("Retrieve appointments error:", error);

        res.status(500).json({
            message: "Could not retrieve appointments."
        });
    }
});

// Create a new appointment
app.post("/api/appointments", requireAuth, async (req, res) => {
    try {
        const {
            guestName,
            guestEmail,
            title,
            startAt,
            endAt
        } = req.body;

        if (!guestName || !guestEmail || !startAt || !endAt) {
            return res.status(400).json({
                message: "Please complete all required appointment fields."
            });
        }

        if (!isValidEmail(guestEmail)) {
            return res.status(400).json({
                message: "Please enter a valid guest email."
            });
        }

        if (
            guestName.trim().length > 100 ||
            guestEmail.trim().length > 254 ||
            (title && title.trim().length > 150)
        ) {
            return res.status(400).json({
                message: "One or more fields are too long."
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

        // Check for an existing overlapping appointment
        const conflict = await Appointment.findOne({
            userId: req.user._id,
            status: "upcoming",
            startAt: { $lt: end },
            endAt: { $gt: start }
        });

        if (conflict) {
            return res.status(409).json({
                message: "This time conflicts with another appointment."
            });
        }

        const appointment = await Appointment.create({
            userId: req.user._id,
            guestName: guestName.trim(),
            guestEmail: guestEmail.trim().toLowerCase(),
            title: title ? title.trim() : "Appointment",
            startAt: start,
            endAt: end,
            status: "upcoming"
        });

        res.status(201).json({
            message: "Appointment created successfully!",
            appointment
        });

    } catch (error) {
        console.error("Create appointment error:", error);

        res.status(500).json({
            message: "Could not create appointment."
        });
    }
});

// Cancel an appointment
app.put("/api/appointments/:id/cancel", requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID."
            });
        }

        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: id,
                userId: req.user._id,
                status: "upcoming"
            },
            {
                status: "cancelled"
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found or already cancelled."
            });
        }

        res.json({
            message: "Appointment cancelled successfully!",
            appointment
        });

    } catch (error) {
        console.error("Cancel appointment error:", error);

        res.status(500).json({
            message: "Could not cancel appointment."
        });
    }
});

// Retrieve dashboard statistics
app.get("/api/appointments/stats", requireAuth, async (req, res) => {
    try {
        const now = new Date();

        // Start of the current UTC day
        const todayStart = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate()
        ));

        const tomorrowStart = new Date(todayStart);
        tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

        // Start of the current UTC week (Monday)
        const weekStart = new Date(todayStart);
        const weekday = weekStart.getUTCDay();

        weekStart.setUTCDate(
            weekStart.getUTCDate() - (weekday === 0 ? 6 : weekday - 1)
        );

        const nextWeekStart = new Date(weekStart);
        nextWeekStart.setUTCDate(nextWeekStart.getUTCDate() + 7);

        const userId = req.user._id;

        const [todayCount, weekAppointments] = await Promise.all([
            Appointment.countDocuments({
                userId,
                status: "upcoming",
                startAt: { $gte: todayStart, $lt: tomorrowStart }
            }),

            Appointment.find({
                userId,
                status: "upcoming",
                startAt: { $gte: weekStart, $lt: nextWeekStart }
            })
        ]);

        const totalMinutes = weekAppointments.reduce(
            (total, appointment) => {
                return total + (
                    (appointment.endAt - appointment.startAt) / 60000
                );
            },
            0
        );

        res.json({
            today: todayCount,
            thisWeek: weekAppointments.length,
            hoursBooked: Math.round(totalMinutes / 60 * 100) / 100
        });

    } catch (error) {
        console.error("Statistics error:", error);

        res.status(500).json({
            message: "Could not retrieve dashboard statistics."
        });
    }
});

// Retrieve availability
app.get("/api/availability", async (req, res) => {
    try {
        const { userId } = req.query;

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Valid userId required."
            });
        }

        let availability = await Availability.findOne({ userId });

        if (!availability) {
            availability = await Availability.create({
                userId,
                schedule: WEEK_DAYS.map(day => ({
                    day,
                    enabled: [
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday"
                    ].includes(day),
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

        if (
            schedule.length !== 7 ||
            !WEEK_DAYS.every(day =>
                schedule.some(item => item.day === day)
            )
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

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running at port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("MongoDB connection failed:", error);
    });
