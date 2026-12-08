const mongoose = require("mongoose");

const classroomSchema = new mongoose.Schema({

    department: {
        type: String,
        required: true,
        trim: true,
        uppercase: true
    },

    semester: {
        type: Number,
        required: true,
        min: 1,
        max: 8,
        validate: Number.isInteger
    },

    section: {
        type: String,
        required: true,
        trim: true,
        uppercase: true
    },

    subjectName: {
        type: String,
        required: true,
        trim: true
    },

    subjectCode: {
        type: String,
        required: true,
        trim: true,
        uppercase: true
    },

    academicYear: {
        type: String,
        trim: true
    },

    facultyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    students: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student"
    }],

    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

classroomSchema.index({
    facultyId: 1,
    department: 1,
    semester: 1,
    section: 1,
    subjectCode: 1
}, {
    unique: true
});

module.exports = mongoose.model(
    "Classroom",
    classroomSchema
);

