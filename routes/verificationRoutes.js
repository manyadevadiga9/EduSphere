const express = require("express");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const { body, validationResult } = require("express-validator");

const User = require("../models/User");
const EmailVerification = require("../models/EmailVerification");
const sendVerificationEmail = require("../config/verificationEmail");

const router = express.Router();

const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many OTP requests. Try again later."
    }
});

function hashOTP(email, otp) {
    return crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update("email-verification:" + email + ":" + otp)
        .digest("hex");
}

// GENERATE AND SEND OTP
router.post("/send-otp", otpLimiter, [
    body("email").isEmail().trim()
], async (req, res) => {

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address."
        });
    }

    try {
        const email = req.body.email.trim().toLowerCase();
        const domain = email.split("@").pop();

        if (domain !== "atria.edu") {
            return res.status(400).json({
                success: false,
                message: "Use your official @atria.edu email address."
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered. Please sign in."
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();
        const otpHash = hashOTP(email, otp);
        const now = new Date();

        try {
            await EmailVerification.findOneAndUpdate(
                {
                    email,
                    lastSentAt: {
                        $lte: new Date(Date.now() - 60000)
                    }
                },
                {
                    $set: {
                        otpHash,
                        attempts: 0,
                        expiresAt: new Date(Date.now() + 300000),
                        lastSentAt: now
                    }
                },
                {
                    upsert: true,
                    returnDocument: "after",
                    runValidators: true
                }
            );
        } catch (error) {
            if (error.code === 11000) {
                return res.status(429).json({
                    success: false,
                    message: "Please wait 60 seconds before requesting another OTP."
                });
            }

            throw error;
        }

        try {
            await sendVerificationEmail(email, otp);
        } catch (error) {
            await EmailVerification.deleteOne({
                email,
                otpHash
            });

            return res.status(503).json({
                success: false,
                message: "Unable to send verification email. Try again later."
            });
        }

        return res.json({
            success: true,
            message: "Verification code sent to your official email.",
            expiresIn: 300,
            resendAfter: 60
        });

    } catch (error) {
        console.error("OTP generation failed");

        return res.status(500).json({
            success: false,
            message: "Unable to generate verification code."
        });
    }
});


// VERIFY OTP AND REGISTER MANAGEMENT
router.post("/register-management", otpLimiter, [
    body("name").isString().trim().isLength({ min: 2, max: 100 }),
    body("email").isEmail().trim(),
    body("password").isString().isLength({ min: 8 }).custom(
        value => Buffer.byteLength(value, "utf8") <= 72
    ),
    body("otp").isString().matches(/^[0-9]{6}$/)
], async (req, res) => {

    if (!validationResult(req).isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Invalid registration details."
        });
    }

    try {
        const email = req.body.email.trim().toLowerCase();

        const {
            name,
            password,
            otp
        } = req.body;

        if (email.split("@").pop() !== "atria.edu") {
            return res.status(403).json({
                success: false,
                message: "Official @atria.edu email required."
            });
        }

        if (process.env.DEMO_MODE !== "true") {
            return res.status(403).json({
                success: false,
                message: "Management self-registration is available only in demo mode."
            });
        }

const existing = await User.findOne({ email });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email already registered."
            });
        }

        const verification =
            await EmailVerification.findOneAndUpdate(
                {
                    email,
                    expiresAt: { $gt: new Date() },
                    attempts: { $lt: 5 }
                },
                {
                    $inc: { attempts: 1 }
                },
                {
                    returnDocument: "after"
                }
            ).select("+otpHash");

        if (!verification) {
            return res.status(400).json({
                success: false,
                message: "OTP expired or attempt limit reached. Request a new OTP."
            });
        }

        const actualHash = Buffer.from(
            hashOTP(email, otp), "hex"
        );

        const storedHash = Buffer.from(
            verification.otpHash, "hex"
        );

        if (
            actualHash.length !== storedHash.length ||
            !crypto.timingSafeEqual(actualHash, storedHash)
        ) {
            return res.status(400).json({
                success: false,
                message: "Incorrect verification code."
            });
        }

        const consumed = await EmailVerification.findOneAndDelete({
            _id: verification._id,
            otpHash: verification.otpHash,
            lastSentAt: verification.lastSentAt,
            expiresAt: { $gt: new Date() }
        });

        if (!consumed) {
            return res.status(409).json({
                success: false,
                message: "Verification code already used or expired."
            });
        }

        await User.create({
            name: name.trim(),
            email,
            password,
            role: "management",
            managementType: "faculty",
            approvalStatus: "approved"
        });

        return res.status(201).json({
            success: true,
            message: "Management account created successfully. Please sign in."
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already registered."
            });
        }

        console.error("Management registration failed");

        return res.status(500).json({
            success: false,
            message: "Registration failed. Request a new OTP before retrying."
        });
    }
});

module.exports = router;



