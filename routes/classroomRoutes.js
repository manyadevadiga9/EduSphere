const express = require("express");
const { body, param, validationResult } = require("express-validator");
const Classroom = require("../models/Classroom");
const Student = require("../models/Student");
const SubjectMark = require("../models/SubjectMark");



const router = express.Router();

const classroomValidation = [
    body("department").isString().trim().isLength({ min: 2, max: 50 }),
    body("semester").isInt({ min: 1, max: 8 }).toInt(),
    body("section").isString().trim().isLength({ min: 1, max: 10 }),
    body("subjectName").isString().trim().isLength({ min: 2, max: 100 }),
    body("subjectCode").isString().trim().isLength({ min: 1, max: 30 })
];

function validate(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Invalid classroom details."
        });
    }

    next();
}

function handleError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "This classroom already exists."
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid classroom details."
        });
    }

    console.error("Classroom operation failed:", error.message);

    return res.status(500).json({
        success: false,
        message: "Classroom operation failed."
    });
}

function classroomStudentFilter(classroom) {
    return {
        department: classroom.department,
        semester: classroom.semester,
        section: classroom.section,
        isActive: true
    };
}

// CREATE CLASSROOM
router.post("/", classroomValidation, validate, async (req, res) => {
    try {
        const {
            department,
            semester,
            section,
            subjectName,
            subjectCode
        } = req.body;

        const classroom = await Classroom.create({
            department,
            semester,
            section,
            subjectName,
            subjectCode,
            facultyId: req.user._id,
            students: [],
            isActive: true
        });

        res.status(201).json({
            success: true,
            message: "Classroom created successfully.",
            data: classroom
        });

    } catch (error) {
        handleError(res, error);
    }
});

// VIEW MY CLASSROOMS
router.get("/", async (req, res) => {
    try {
        let classrooms = await Classroom.find({
            facultyId: req.user._id
        }).sort({ createdAt: -1 }).lean();

                

        const data = await Promise.all(
            classrooms.map(async classroom => {
                const studentCount = await Student.countDocuments(
                    classroomStudentFilter(classroom)
                );

                const { students, ...details } = classroom;

                return {
                    ...details,
                    studentCount
                };
            })
        );

        res.json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        handleError(res, error);
    }
});

// VIEW INDIVIDUAL CLASSROOM
router.get("/:id", param("id").isMongoId(), validate, async (req, res) => {
    try {
        const classroom = await Classroom.findOne({
            _id: req.params.id,
            facultyId: req.user._id
        }).lean();

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Classroom not found."
            });
        }

        const students = await Student.find(
            classroomStudentFilter(classroom)
        )
        .select("name rollNumber department semester section academicYear isActive")
        .sort({ rollNumber: 1 })
        .lean();

        res.json({
            success: true,
            data: {
                ...classroom,
                students,
                studentCount: students.length
            }
        });

    } catch (error) {
        handleError(res, error);
    }
});

// UPDATE CLASSROOM
router.put("/:id", param("id").isMongoId(), classroomValidation, validate, async (req, res) => {
    try {
        const {
            department,
            semester,
            section,
            subjectName,
            subjectCode
        } = req.body;

        const ownedClassroom = await Classroom.findOne({
            _id: req.params.id,
            facultyId: req.user._id,
            isActive: true
        }).lean();

        if (!ownedClassroom) {
            return res.status(404).json({
                success: false,
                message: "Active classroom not found."
            });
        }

        const existingMarks = await SubjectMark.exists({
            classroomId: ownedClassroom._id
        });

        if (existingMarks) {
            return res.status(409).json({
                success: false,
                message: "Classroom details cannot be modified after academic marks have been recorded."
            });
        }

        const classroom = await Classroom.findOneAndUpdate(
            {
                _id: req.params.id,
                facultyId: req.user._id,
                isActive: true
            },
            {
                $set: {
                    department,
                    semester,
                    section,
                    subjectName,
                    subjectCode}
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Active classroom not found."
            });
        }

        res.json({
            success: true,
            message: "Classroom updated successfully.",
            data: classroom
        });

    } catch (error) {
        handleError(res, error);
    }
});

// ARCHIVE CLASSROOM
router.patch("/:id/archive", param("id").isMongoId(), validate, async (req, res) => {
    try {
        const classroom = await Classroom.findOneAndUpdate(
            {
                _id: req.params.id,
                facultyId: req.user._id
            },
            {
                $set: { isActive: false }
            },
            {
                returnDocument: "after"
            }
        );

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Classroom not found."
            });
        }

        res.json({
            success: true,
            message: "Classroom archived successfully."
        });

    } catch (error) {
        handleError(res, error);
    }
});

// RESTORE CLASSROOM
router.patch("/:id/restore", param("id").isMongoId(), validate, async (req, res) => {
    try {
        const classroom = await Classroom.findOneAndUpdate(
            {
                _id: req.params.id,
                facultyId: req.user._id
            },
            {
                $set: { isActive: true }
            },
            {
                returnDocument: "after"
            }
        );

        if (!classroom) {
            return res.status(404).json({
                success: false,
                message: "Classroom not found."
            });
        }

        res.json({
            success: true,
            message: "Classroom restored successfully."
        });

    } catch (error) {
        handleError(res, error);
    }
});

module.exports = router;





