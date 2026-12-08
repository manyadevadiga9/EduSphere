const mongoose = require("mongoose");

const emailVerificationSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        unique: true
    },

    otpHash: {
        type: String,
        required: true,
        select: false
    },

    attempts: {
        type: Number,
        default: 0
    },

    expiresAt: {
        type: Date,
        required: true,
        expires: 0
    },

    lastSentAt: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "EmailVerification",
    emailVerificationSchema
);
