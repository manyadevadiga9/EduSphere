require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");
const studentRoutes = require("./routes/studentRoutes");
const authRoutes = require("./routes/authRoutes");
const studentPortalRoutes = require("./routes/studentPortalRoutes");
const accountRoutes = require("./routes/accountRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");
const securityMiddleware = require("./middleware/securityMiddleware");

const app = express();

const PORT = process.env.PORT || 3001;

const cloudDemo = process.env.CLOUD_DEMO === "true";

if (cloudDemo) {
    app.set("trust proxy", 1);
}

if (!cloudDemo) {
    app.use(cors());
}
app.use(express.json({ limit: "100kb" }));

// Security middleware
securityMiddleware(app);

);
}

// Frontend files
app.use(express.static(path.join(__dirname, "public")));

// Health API
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        project: "EduSphere",
        status: "Server is running",
        timestamp: new Date()
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", require("./routes/verificationRoutes"));
app.use("/api/auth", require("./routes/passwordRoutes"));

// Protected student routes
app.use("/api/students", authMiddleware, authorizeRoles("management"), studentRoutes);

app.use("/api/student", authMiddleware, authorizeRoles("student"), studentPortalRoutes);

app.use("/api/accounts", authMiddleware, authorizeRoles("management"), accountRoutes);

app.use("/api/profile", authMiddleware, authorizeRoles("management"), require("./routes/profileRoutes"));

app.use("/api/settings", authMiddleware, authorizeRoles("management", "student"), require("./routes/settingsRoutes"));

app.use("/api/import/students", authMiddleware, authorizeRoles("management"), require("./routes/importRoutes"));

app.use("/api/classrooms", authMiddleware, authorizeRoles("management"), require("./routes/classroomRoutes"));

app.use("/api/subject-marks", authMiddleware, authorizeRoles("management"), require("./routes/subjectMarkRoutes"));
app.use(
    "/api/individual-assessments",
    authMiddleware,
    authorizeRoles("management"),
    require("./routes/individualAssessmentRoutes")
);
app.use(
    "/api/academic-performance",
    authMiddleware,
    authorizeRoles("management"),
    require("./routes/academicPerformanceRoutes")
);




// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

if (process.env.DEMO_MODE !== "true") {
    throw new Error("EduSphere demo requires DEMO_MODE=true.");
}

// Start server
connectDB().then(() => {
    app.listen(PORT, cloudDemo ? "0.0.0.0" : "127.0.0.1", () => {
        console.log("================================");
        console.log("EduSphere Backend Server");
        console.log("MongoDB Connected");
        console.log("JWT Authentication Enabled");
        console.log("Security Middleware Enabled");
        console.log(`Running on http://localhost:${PORT}`);
        console.log("================================");
    });
});
