const express = require("express");
const mongoose = require("mongoose");

const Student = require("../models/Student");
const Classroom = require("../models/Classroom");
const SubjectMark = require("../models/SubjectMark");

const { calculateAssessment } = require("../utils/assessment");

const router = express.Router();

async function getStudentClassrooms(student, facultyId) {

    if (
        !student.department ||
        !student.semester ||
        !student.section 
    ) {
        return [];
    }

    return Classroom.find({
        department: student.department,
        semester: student.semester,
        section: student.section,
        facultyId,
        isActive: true
    }).sort({ subjectCode: 1 }).lean();
}

// GET INDIVIDUAL STUDENT ASSESSMENTS

router.get("/:studentId", async (req, res) => {

    try {

        const { studentId } = req.params;

        if (!mongoose.isValidObjectId(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const student = await Student.findOne({
            _id: studentId,
            isActive: true
        }).lean();

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Active student not found."
            });
        }

        const classrooms = await getStudentClassrooms(
            student, req.user._id
        );

        const marks = await SubjectMark.find({
            studentId,
            facultyId: req.user._id,
            classroomId: {
                $in: classrooms.map(item => item._id)
            }
        }).lean();

        const markMap = new Map(
            marks.map(mark => [
                String(mark.classroomId), mark
            ])
        );

        const data = classrooms.map(classroom => {

            const mark = markMap.get(String(classroom._id));

            return {
                classroomId: classroom._id,
                subjectName: classroom.subjectName,
                subjectCode: classroom.subjectCode,
                ia1: mark?.ia1 ?? null,
                ia2: mark?.ia2 ?? null,
                assignment: mark?.assignment ?? null,
                score: mark?.score ?? null
            };
        });

        res.json({
            success: true,
            student: {
                id: student._id,
                name: student.name,
                rollNumber: student.rollNumber,
                department: student.department,
                semester: student.semester,
                section: student.section,
                academicYear: student.academicYear
            },
            data
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load student assessments."
        });
    }
});

// SAVE INDIVIDUAL STUDENT ASSESSMENTS

router.put("/:studentId", async (req, res) => {

    try {

        const { studentId } = req.params;
        const { marks } = req.body;

        if (
            !mongoose.isValidObjectId(studentId) ||
            !Array.isArray(marks) ||
            !marks.length ||
            marks.length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assessment submission."
            });
        }

        const student = await Student.findOne({
            _id: studentId,
            isActive: true
        }).lean();

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Active student not found."
            });
        }

        const classrooms = await getStudentClassrooms(
            student, req.user._id
        );

        const allowed = new Set(
            classrooms.map(item => String(item._id))
        );

        const submitted = new Set();
        const operations = [];

        for (const mark of marks) {

            if (
                !mark ||
                typeof mark.classroomId !== "string" ||
                !mongoose.isValidObjectId(mark.classroomId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid classroom ID."
                });
            }

            const classroomId = mark.classroomId.toLowerCase();

            if (!allowed.has(classroomId)) {
                return res.status(403).json({
                    success: false,
                    message: "Classroom access denied."
                });
            }

            if (submitted.has(classroomId)) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate classroom."
                });
            }

            submitted.add(classroomId);

            let assessment;

            try {

                const fields = ["ia1", "ia2", "assignment"];

                if (!fields.every(field =>
                    Object.prototype.hasOwnProperty.call(mark, field)
                )) {
                    throw new Error("All assessment fields are required.");
                }

                assessment = calculateAssessment(mark);

            } catch (error) {

                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            const existingMark = await SubjectMark.findOne({
                studentId,
                classroomId,
                facultyId: req.user._id
            }).lean();

            const legacyTotal =
                typeof existingMark?.score === "number" &&
                ["ia1", "ia2", "assignment"].some(
                    field => existingMark[field] == null
                );

            if (legacyTotal && assessment.score === null) {

                return res.status(409).json({
                    success: false,
                    message: "Enter all three assessments before replacing an existing legacy total."
                });
            }

            operations.push({
                updateOne: {
                    filter: {
                        studentId,
                        classroomId,
                        facultyId: req.user._id
                    },
                    update: {
                        $set: {
                            ia1: assessment.ia1,
                            ia2: assessment.ia2,
                            assignment: assessment.assignment,
                            score: assessment.score
                        }
                    },
                    upsert: true
                }
            });
        }

        await SubjectMark.bulkWrite(operations);

        res.json({
            success: true,
            message: "Student assessments saved successfully.",
            saved: operations.length
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to complete marks submission. Reload before retrying."
        });
    }
});

module.exports = router;


