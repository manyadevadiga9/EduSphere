const express = require("express");
const mongoose = require("mongoose");

const Classroom = require("../models/Classroom");
const Student = require("../models/Student");
const SubjectMark = require("../models/SubjectMark");


const router = express.Router();
const { calculateAssessment } = require("../utils/assessment");

function studentFilter(classroom) {
    return {
        department: classroom.department,
        semester: classroom.semester,
        section: classroom.section,
        isActive: true
    };
}

// GET CLASSROOM MARKS
router.get("/:classroomId", async (req, res) => {
    try {
        const { classroomId } = req.params;

        if (!mongoose.isValidObjectId(classroomId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid classroom ID."
            });
        }

        const classroom = await Classroom.findOne({
            _id: classroomId,
            facultyId: req.user._id
        }).lean();

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Classroom not found."
            });
        }

        const students = await Student.find(
            studentFilter(classroom)
        )
        .select("name rollNumber")
        .sort({ rollNumber: 1 })
        .lean();

        const marks = await SubjectMark.find({
            classroomId,
            facultyId: req.user._id,
            studentId: {
                $in: students.map(student => student._id)
            }
        }).lean();

        const markMap = new Map(
            marks.map(mark => [
                String(mark.studentId), mark
            ])
        );

        const data = students.map(student => ({
            studentId: student._id,
            name: student.name,
            rollNumber: student.rollNumber,
            ia1: markMap.get(String(student._id))?.ia1 ?? null,
            ia2: markMap.get(String(student._id))?.ia2 ?? null,
            assignment: markMap.get(String(student._id))?.assignment ?? null,
            score: markMap.get(String(student._id))?.score ?? null
        }));

        const entered = data.filter(
            student => student.score !== null
        );

        const average = entered.length
            ? entered.reduce(
                (sum, student) => sum + student.score, 0
              ) / entered.length
            : null;

        res.json({
            success: true,
            data,
            isActive: classroom.isActive,
            statistics: {
                totalStudents: students.length,
                marksEntered: entered.length,
                pendingMarks: students.length - entered.length,
                average
            }
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load classroom marks."
        });
    }
});

// SAVE CLASSROOM MARKS
router.put("/:classroomId", async (req, res) => {
    try {
        const { classroomId } = req.params;
        const { marks } = req.body;

        if (
            !mongoose.isValidObjectId(classroomId) ||
            !Array.isArray(marks) ||
            marks.length === 0 ||
            marks.length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid marks submission."
            });
        }

        const classroom = await Classroom.findOne({
            _id: classroomId,
            facultyId: req.user._id,
            isActive: true
        }).lean();

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Active classroom not found."
            });
        }

        const students = await Student.find(
            studentFilter(classroom)
        ).select("_id").lean();

        const allowedStudents = new Set(
            students.map(student => String(student._id))
        );

        const submittedStudents = new Set();
        const operations = [];

        for (const mark of marks) {

            if (
                !mark ||
                typeof mark.studentId !== "string" ||
                !mongoose.isValidObjectId(mark.studentId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid student ID."
                });
            }

            const studentId = mark.studentId.toLowerCase();

            if (!allowedStudents.has(studentId)) {
                return res.status(403).json({
                    success: false,
                    message: "Student does not belong to this classroom."
                });
            }

            if (submittedStudents.has(studentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Duplicate student in marks submission."
                });
            }

            submittedStudents.add(studentId);

            let assessment;

            try {
                const fields = ["ia1", "ia2", "assignment"];

                if (!fields.every(field =>
                    Object.prototype.hasOwnProperty.call(mark, field)
                )) {
                    throw new Error("All assessment fields must be supplied.");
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
                        classroomId,
                        studentId,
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
            message: "Subject marks saved successfully.",
            saved: operations.length
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to complete marks submission. Reload marks before retrying."
        });
    }
});

module.exports = router;





