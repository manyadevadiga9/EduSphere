const express = require("express");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");

const router = express.Router();

function generateTokens(user) {
    const token = jwt.sign(
        { id: user._id, type: "access", tokenVersion: user.tokenVersion ?? 0 },
        process.env.JWT_SECRET,
        { expiresIn: "7d", algorithm: "HS256" }
    );

    const refreshToken = jwt.sign(
        { id: user._id, type: "refresh", tokenVersion: user.tokenVersion ?? 0 },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "30d", algorithm: "HS256" }
    );

    return { token, refreshToken };
}

function validate(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Invalid input"
        });
    }

    next();
}

// REGISTER
router.post("/register", [
    body("name").isString().trim().notEmpty(),
    body("email").isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8 }).custom(
        value => Buffer.byteLength(value, "utf8") <= 72
    )
], validate, async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const user = await User.create({
            name, email, password
        });

        res.status(201).json({
            success: true,
            message: "Registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                studentId: user.studentId
            },
            ...generateTokens(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// LOGIN
router.post("/login", [
    body("email").isEmail().normalizeEmail(),
    body("password").isString().notEmpty().custom(
        value => Buffer.byteLength(value, "utf8") <= 72
    )
], validate, async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email })
            .select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        res.json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                studentId: user.studentId
            },
            ...generateTokens(user)
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

// REFRESH TOKEN
router.post("/refresh", async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token required"
            });
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET,
            { algorithms: ["HS256"] }
        );

        if (decoded.type !== "refresh") {
            return res.status(401).json({
                success: false,
                message: "Invalid token type"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please sign in again."
            });
        }

        res.json({
            success: true,
            ...generateTokens(user)
        });

    } catch (error) {
        res.status(401).json({
            success: false,
            message: "Invalid or expired refresh token"
        });
    }
});

module.exports = router;


