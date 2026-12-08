const express = require("express");

const Student = require("../models/Student");
const Classroom = require("../models/Classroom");
const SubjectMark = require("../models/SubjectMark");

const router = express.Router();
const { getAcademicRecords } = require("../utils/academicPerformance");

// ALL STUDENT ACADEMIC RECORDS

router.get("/", async (req, res) => {

    try {

        const data = await getAcademicRecords();

        res.json({
            success: true,
            data
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load academic records."
        });
    }
});

// INDIVIDUAL STUDENT ACADEMIC RECORD

router.get("/:studentId", async (req, res) => {

    try {

        const { studentId } = req.params;

        if (!/^[a-f0-9]{24}$/i.test(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const records = await getAcademicRecords(studentId);

        if (!records.length) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        res.json({
            success: true,
            data: records[0]
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load student academic record."
        });
    }
});

module.exports = router;

