const express = require("express");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");

const router = express.Router();

const passwordLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts. Try again after 15 minutes."
    }
});

router.post("/change-password", passwordLimiter, async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required."
            });
        }

        if (
            !currentPassword ||
            Buffer.byteLength(currentPassword, "utf8") > 72 ||
            newPassword.length < 8 ||
            Buffer.byteLength(newPassword, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Use a valid current password and a new password of at least 8 characters and at most 72 bytes."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New passwords do not match."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must differ from current password."
            });
        }

        const user = await User.findOne({
            _id: req.user._id,
            role: req.user.role
        }).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found."
            });
        }

        const valid = await user.comparePassword(
            currentPassword
        );

        if (!valid) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword, 12
        );

        const updated = await User.findOneAndUpdate(
            {
                _id: user._id,
                role: req.user.role,
                password: user.password
            },
            {
                $set: {
                    password: hashedPassword
                },
                $unset: {
                    resetPasswordToken: "",
                    resetPasswordExpires: ""
                },
                $inc: {
                    tokenVersion: 1
                }
            }
        );

        if (!updated) {
            return res.status(409).json({
                success: false,
                message: "Account changed. Please sign in again."
            });
        }

        return res.json({
            success: true,
            message: "Password changed successfully. Please sign in again."
        });

    } catch (error) {
        console.error("Password change failed");

        return res.status(500).json({
            success: false,
            message: "Unable to change password."
        });
    }
});

module.exports = router;

