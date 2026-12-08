const express = require("express");

const Student = require("../models/Student");
const Classroom = require("../models/Classroom");

const { getAcademicRecords } =
    require("../utils/academicPerformance");

const router = express.Router();

// STUDENT ACCOUNT STATUS

router.get("/account", (req, res) => {

    res.json({
        success: true,
        data: {
            name: req.user.name,
            email: req.user.email,
            approvalStatus: req.user.approvalStatus,
            isLinked: Boolean(req.user.studentId)
        }
    });
});

// VERIFY APPROVED STUDENT ACCOUNT

async function requireStudentRecord(req, res, next) {

    try {

        if (
            req.user.role !== "student" ||
            req.user.approvalStatus !== "approved" ||
            !req.user.studentId
        ) {
            return res.status(403).json({
                success: false,
                message: "Your academic account is not approved."
            });
        }

        const student = await Student.findOne({
            _id: req.user.studentId,
            isActive: true
        }).lean();

        if (
            !student ||
            student.email.toLowerCase() !==
                req.user.email.toLowerCase()
        ) {
            return res.status(403).json({
                success: false,
                message: "Your academic record is unavailable. Contact management."
            });
        }

        req.student = student;
        next();

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to verify student account."
        });
    }
}

router.use(requireStudentRecord);

// SHARED ACADEMIC RECORDS

async function personalAcademicRecord(req) {

    const records = await getAcademicRecords(req.student._id);

    const record = records[0];

    if (!record || !record.isActive ||
        record.email.toLowerCase() !== req.user.email.toLowerCase()) {
        throw new Error("Academic record unavailable.");
    }

    const classrooms = await Classroom.find({
        _id: {
            $in: record.assessments.map(
                item => item.classroomId
            )
        },
        isActive: true
    })
    .select("facultyId")
    .populate("facultyId", "name")
    .lean();

    const facultyMap = new Map(
        classrooms.map(classroom => [
            String(classroom._id),
            classroom.facultyId?.name || "Faculty"
        ])
    );

    const subjects = record.assessments.map(item => ({
        ...item,
        faculty: facultyMap.get(
            String(item.classroomId)
        ) || "Faculty"
    }));

    const scores = record.evaluatedMarks.map(
        item => item.score
    );

    return {

        profile: {
            name: record.name,
            email: record.email,
            rollNumber: record.rollNumber,
            department: record.department,
            semester: record.semester,
            section: record.section,
            academicYear: record.academicYear,
            enrolledAt: record.enrolledAt,
            isActive: record.isActive
        },

        subjects,

        legacyMarks: record.legacyMarks,

        duplicateSubjects: record.duplicateSubjects,

        statistics: {
            totalSubjects: record.totalSubjects,
            evaluatedSubjects: record.evaluatedSubjects,

            pendingSubjects: new Set(
                subjects.filter(item =>
                    item.score === null &&
                    !item.duplicateSubject
                ).map(item => item.subjectCode)
            ).size,

            conflictingSubjects:
                record.duplicateSubjects.length,

            averageMarks: record.academicAverage,

            highestMarks: scores.length
                ? Math.max(...scores)
                : null,

            lowestMarks: scores.length
                ? Math.min(...scores)
                : null
        }
    };
}

// STUDENT PROFILE

router.get("/profile", (req, res) => {

    const student = req.student;

    res.json({
        success: true,
        data: {
            name: student.name,
            email: student.email,
            rollNumber: student.rollNumber,
            department: student.department,
            semester: student.semester,
            section: student.section,
            academicYear: student.academicYear,
            enrolledAt: student.enrolledAt,
            isActive: student.isActive
        }
    });
});

// STUDENT DASHBOARD

router.get("/dashboard", async (req, res) => {

    try {

        const data = await personalAcademicRecord(req);

        res.json({
            success: true,
            data
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to load student dashboard."
        });
    }
});

// MY SUBJECTS

router.get("/subjects", async (req, res) => {

    try {

        const record = await personalAcademicRecord(req);

        res.json({
            success: true,
            data: record.subjects,
            statistics: record.statistics
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to load enrolled subjects."
        });
    }
});

// MY MARKS

router.get("/marks", async (req, res) => {

    try {

        const record = await personalAcademicRecord(req);

        res.json({
            success: true,
            data: record.subjects,
            legacyMarks: record.legacyMarks,
            statistics: record.statistics
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to load academic marks."
        });
    }
});

module.exports = router;
