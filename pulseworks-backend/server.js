
// Load environment variables
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const aiRoutes = require("./routes/aiRoutes");

// Database configuration
const connectDB = require("./config/db");

// CORS configuration
const corsOptions = require("./config/corsOptions");

// Routes
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");

// Error handling middleware
const errorMiddleware = require("./middleware/errorMiddleware");

// Initialize Express
const app = express();

// Request logging middleware
app.use((req, res, next) => {
    console.log(`➡️ ${req.method} ${req.url}`);

    res.on("finish", () => {
        console.log(`⬅️ Status: ${res.statusCode}`);
    });

    next();
});

// Security
app.use(helmet());

// CORS
app.use(cors(corsOptions));

// Parse JSON
app.use(express.json());

// Parse form data
app.use(express.urlencoded({ extended: true }));

// Parse cookies
app.use(cookieParser());

// AI routes
app.use("/api/ai", aiRoutes);

// Home route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to PulseWorks AI Backend!"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "PulseWorks AI API is running"
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Employee routes
app.use("/api/employees", employeeRoutes);

// Project routes
app.use("/api/projects", projectRoutes);

// Task routes
app.use("/api/tasks", taskRoutes);

// Undefined routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Error handling
app.use(errorMiddleware);

// Server and database connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log("-----------------------------------");
            console.log("PulseWorks AI Backend Started");
            console.log("-----------------------------------");
            console.log(`Server: http://localhost:${PORT}`);
            console.log("MongoDB: Connected");
            console.log("Authentication: Ready");
            console.log("Cookie Authentication: Ready");
            console.log("Employee Management: Ready");
            console.log("Project Management: Ready");
            console.log("Task Management: Ready");
            console.log("-----------------------------------");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
