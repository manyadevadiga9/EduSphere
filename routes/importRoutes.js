const express = require("express");
const { isEmail } = require("validator");
const Student = require("../models/Student");

const router = express.Router();

router.post("/", async (req, res) => {
    try {
        const {
            department,
            semester,
            section,
            academicYear,
            students
        } = req.body;

        const departments = [
            "ISE", "CSE", "AIML", "ECE",
            "EEE", "ME", "CIVIL"
        ];

        if (
            typeof department !== "string" ||
            !departments.includes(department) ||
            !Number.isInteger(semester) ||
            semester < 1 || semester > 8 ||
            typeof section !== "string" ||
            !/^[A-D]$/.test(section) ||
            typeof academicYear !== "string" ||
            !/^\d{4}-\d{4}$/.test(academicYear) ||
            !Array.isArray(students) ||
            students.length === 0 ||
            students.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid classroom or student import details."
            });
        }

        const [start, end] = academicYear.split("-").map(Number);

        if (end !== start + 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid academic year."
            });
        }

        const results = {
            imported: 0,
            duplicates: 0,
            invalid: 0,
            failed: 0,
            details: []
        };

        for (let i = 0; i < students.length; i++) {

            const row = students[i] || {};

            const name = typeof row.name === "string"
                ? row.name.trim() : "";

            const rollNumber = typeof row.rollNumber === "string"
                ? row.rollNumber.trim().toUpperCase() : "";

            const email = typeof row.email === "string"
                ? row.email.trim().toLowerCase() : "";

            if (
                !name ||
                name.length > 100 ||
                !/^[A-Z0-9]{5,20}$/.test(rollNumber) ||
                !isEmail(email)
            ) {
                results.invalid++;

                results.details.push({
                    row: i + 2,
                    rollNumber,
                    status: "Invalid",
                    message: "Invalid name, USN or email."
                });

                continue;
            }

            try {
                const existing = await Student.findOne({
                    $or: [{ rollNumber }, { email }]
                });

                if (existing) {
                    results.duplicates++;

                    results.details.push({
                        row: i + 2,
                        rollNumber,
                        status: "Duplicate",
                        message: "USN or email already exists."
                    });

                    continue;
                }

                await Student.create({
                    name,
                    rollNumber,
                    email,
                    department,
                    semester,
                    section,
                    academicYear,
                    marks: [],
                    isActive: true
                });

                results.imported++;

                results.details.push({
                    row: i + 2,
                    rollNumber,
                    status: "Imported"
                });

            } catch (error) {

                if (error.code === 11000) {
                    results.duplicates++;
                } else {
                    results.failed++;
                }

                results.details.push({
                    row: i + 2,
                    rollNumber,
                    status: error.code === 11000
                        ? "Duplicate" : "Failed",
                    message: "Student record could not be imported."
                });
            }
        }

        res.json({
            success: true,
            message: "Student import processed.",
            data: results
        });

    } catch (error) {
        console.error("Student import failed:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to complete student import."
        });
    }
});

module.exports = router;
