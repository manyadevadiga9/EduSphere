const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    rollNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    department: {
        type: String,
        trim: true,
        uppercase: true
    },

    semester: {
        type: Number,
        min: 1,
        max: 8,
        validate: Number.isInteger
    },

    section: {
        type: String,
        trim: true,
        uppercase: true
    },

    academicYear: {
        type: String,
        trim: true,
        match: /^\d{4}-\d{4}$/
    },

    marks: [{
        subject: {
            type: String,
            required: true
        },
        score: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        }
    }],
    enrolledAt: {
        type: Date,
        default: Date.now
    },
    isActive: {
        type: Boolean,
        default: true
    }
});

studentSchema.index({
    department: 1,
    semester: 1,
    section: 1,
    academicYear: 1,
    isActive: 1
});

module.exports = mongoose.model("Student", studentSchema);


