const mongoose = require("mongoose");

const subjectMarkSchema = new mongoose.Schema({

    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true
    },

    classroomId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Classroom",
        required: true
    },

    facultyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    ia1: {
        type: Number,
        min: 0,
        max: 40,
        default: null
    },

    ia2: {
        type: Number,
        min: 0,
        max: 40,
        default: null
    },

    assignment: {
        type: Number,
        min: 0,
        max: 20,
        default: null
    },

    score: {
        type: Number,
        min: 0,
        max: 100,
        default: null
    }

}, {
    timestamps: true
});

subjectMarkSchema.index({
    classroomId: 1,
    studentId: 1
}, {
    unique: true
});

module.exports = mongoose.model(
    "SubjectMark",
    subjectMarkSchema
);
