const express = require("express");
const { body, param, validationResult } = require("express-validator");
const Student = require("../models/Student");

const router = express.Router();

const fields = ["name", "rollNumber", "email", "marks", "isActive", "enrolledAt", "department", "semester", "section", "academicYear"];

const validateStudent = (partial = false) => [
    body("name").optional(partial ? true : false).trim().notEmpty().isString(),
    body("rollNumber").optional(partial ? true : false).trim().notEmpty().isString(),
    body("email").optional(partial ? true : false).isEmail().normalizeEmail(),
    body("department").optional().isString().trim().notEmpty().toUpperCase(),
    body("semester").optional().isInt({ min: 1, max: 8 }).toInt(),
    body("section").optional().isString().trim().notEmpty().toUpperCase(),
    body("academicYear").optional().isString().matches(/^\d{4}-\d{4}$/).custom(value => {
        const [start, end] = value.split("-").map(Number);
        return end === start + 1;
    }),
    body("marks").optional().isArray(),
    body("marks.*.subject").isString().trim().notEmpty(),
    body("marks.*.score").isFloat({ min: 0, max: 100 }).toFloat(),
    body("isActive").optional().isBoolean().toBoolean(),
    body("enrolledAt").optional().isISO8601().toDate()
];

const validateId = param("id").isMongoId();

function validate(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array()
        });
    }
    next();
}

function studentData(req) {
    return Object.fromEntries(
        fields.filter(key => Object.prototype.hasOwnProperty.call(req.body, key))
              .map(key => [key, req.body[key]])
    );
}

function handleError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Roll number or email already exists"
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    console.error(error);
    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
}

// GET ALL STUDENTS
router.get("/", async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
        const search = String(req.query.search || "").slice(0, 100);
        const sort = req.query.sort || "name";

        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const filter = search ? {
            $or: [
                { name: { $regex: safeSearch, $options: "i" } },
                { rollNumber: { $regex: safeSearch, $options: "i" } },
                { email: { $regex: safeSearch, $options: "i" } }
            ]
        } : {};

        const sortOptions = {
            name: { name: 1, _id: 1 },
            marks: { averageMarks: -1, _id: 1 },
            newest: { enrolledAt: -1, _id: 1 }
        };

        const sortBy = Object.hasOwn(sortOptions, sort)
            ? sortOptions[sort] : sortOptions.name;

        const total = await Student.countDocuments(filter);

        const students = await Student.aggregate([
            { $match: filter },
            {
                $addFields: {
                    averageMarks: {
                        $ifNull: [{ $avg: "$marks.score" }, 0]
                    }
                }
            },
            { $sort: sortBy },
            { $skip: (page - 1) * limit },
            { $limit: limit }
        ]);

        res.status(200).json({
            success: true,
            data: students,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        handleError(res, error);
    }
});

// GET ONE STUDENT
router.get("/:id", validateId, validate, async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({ success: true, data: student });
    } catch (error) {
        handleError(res, error);
    }
});

// ADD STUDENT
router.post("/", validateStudent(), validate, async (req, res) => {
    try {
        const student = await Student.create(studentData(req));

        res.status(201).json({
            success: true,
            id: student._id,
            data: student
        });
    } catch (error) {
        handleError(res, error);
    }
});

// FULL UPDATE
router.put("/:id", validateId, validateStudent(), validate, async (req, res) => {
    try {
        const student = await Student.findOneAndReplace(
            { _id: req.params.id },
            studentData(req),
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({ success: true, data: student });
    } catch (error) {
        handleError(res, error);
    }
});

// PARTIAL UPDATE
router.patch("/:id", validateId, validateStudent(true), validate, async (req, res) => {
    try {
        const updates = studentData(req);

        if (!Object.keys(updates).length) {
            return res.status(400).json({
                success: false,
                message: "No valid fields supplied"
            });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.json({ success: true, data: student });
    } catch (error) {
        handleError(res, error);
    }
});

// DELETE STUDENT
router.delete("/:id", validateId, validate, async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        res.status(204).end();
    } catch (error) {
        handleError(res, error);
    }
});

module.exports = router;


