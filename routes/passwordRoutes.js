const express = require("express");
const crypto = require("crypto");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const sendResetEmail = require("../config/email");

const router = express.Router();
const rateLimit = require("express-rate-limit");

const recoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many recovery attempts. Try again after 15 minutes."
    }
});

router.use(recoveryLimiter);

router.post("/forgot-password", [
    body("email").isEmail().normalizeEmail()
], async (req, res) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address"
        });
    }

    const genericResponse = {
        success: true,
        message: "If the account exists, a password reset link will be sent."
    };

    try {
        const user = await User.findOne({
            email: req.body.email
        });

        if (!user) {
            return res.json(genericResponse);
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordExpires = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await user.save();

        const resetLink =
            process.env.APP_URL +
            "/reset-password.html?token=" +
            resetToken;

        try {
            await sendResetEmail(user.email, resetLink);
        } catch (error) {
            console.error("Password recovery email delivery failed");
        }

        return res.json(genericResponse);

    } catch (error) {
        console.error("Password recovery request failed");

        return res.status(500).json({
            success: false,
            message: "Unable to process request. Try again later."
        });
    }
});


router.post("/reset-password", [
    body("token").isString().matches(/^[a-f0-9]{64}$/),
    body("password").isString().isLength({ min: 8, max: 72 })
], async (req, res) => {

    const errors = validationResult(req);

    if (!errors.isEmpty() || Buffer.byteLength(req.body.password || "", "utf8") > 72) {
        return res.status(400).json({
            success: false,
            message: "Invalid token or password. Use at least 8 characters and at most 72 bytes."
        });
    }

    try {
        const bcrypt = require("bcryptjs");

        const hashedToken = crypto
            .createHash("sha256")
            .update(req.body.token)
            .digest("hex");

        const hashedPassword = await bcrypt.hash(
            req.body.password, 12
        );

        const user = await User.findOneAndUpdate(
            {
                resetPasswordToken: hashedToken,
                resetPasswordExpires: { $gt: new Date() }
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

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Reset link is invalid or has expired."
            });
        }

        return res.json({
            success: true,
            message: "Password reset successfully. Please sign in."
        });

    } catch (error) {
        console.error("Password reset failed");

        return res.status(500).json({
            success: false,
            message: "Unable to reset password."
        });
    }
});

module.exports = router;


