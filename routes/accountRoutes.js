const express = require("express");
const User = require("../models/User");
const Student = require("../models/Student");

const router = express.Router();

// VIEW REGISTERED STUDENT ACCOUNTS
router.get("/", async (req, res) => {
    try {
        const users = await User.find({ role: "student" })
            .select("name email role studentId approvalStatus createdAt")
            .populate("studentId", "name rollNumber email")
            .sort({ createdAt: -1 });

        const data = users.map(user => ({
            ...user.toObject(),
            approvalStatus: user.studentId
                ? "approved"
                : user.approvalStatus === "rejected"
                    ? "rejected"
                    : "pending"
        }));

        res.json({
            success: true,
            data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve accounts"
        });
    }
});

// APPROVE AND LINK STUDENT ACCOUNT
router.post("/link", async (req, res) => {
    try {
        const { email, rollNumber } = req.body;

        if (typeof email !== "string" ||
            typeof rollNumber !== "string") {
            return res.status(400).json({
                success: false,
                message: "Valid email and USN required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
            role: "student"
        });

        const student = await Student.findOne({
            rollNumber: rollNumber.trim().toUpperCase()
        });

        if (!user || !student) {
            return res.status(404).json({
                success: false,
                message: "Student or account not found"
            });
        }

        if (user.email !== student.email) {
            return res.status(400).json({
                success: false,
                message: "Student email does not match"
            });
        }

        const existing = await User.findOne({
            studentId: student._id,
            _id: { $ne: user._id }
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Student record already linked"
            });
        }

        if (user.studentId &&
            String(user.studentId) !== String(student._id)) {
            return res.status(409).json({
                success: false,
                message: "Revoke the existing link before changing it"
            });
        }

        user.studentId = student._id;
        user.approvalStatus = "approved";
        await user.save();

        res.json({
            success: true,
            message: "Student account approved successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Account approval failed"
        });
    }
});

// REJECT STUDENT REGISTRATION
router.post("/:id/reject", async (req, res) => {
    try {
        const user = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: "student",
                studentId: null
            },
            {
                $set: {
                    approvalStatus: "rejected"
                },
                $inc: {
                    tokenVersion: 1
                }
            },
            { returnDocument: "after" }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Pending account not found"
            });
        }

        res.json({
            success: true,
            message: "Student registration rejected"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Account rejection failed"
        });
    }
});

// REVOKE STUDENT ACADEMIC ACCESS
router.post("/:id/revoke", async (req, res) => {
    try {
        const user = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: "student",
                studentId: { $ne: null }
            },
            {
                $set: {
                    studentId: null,
                    approvalStatus: "pending"
                },
                $inc: {
                    tokenVersion: 1
                }
            },
            { returnDocument: "after" }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Approved account not found"
            });
        }

        res.json({
            success: true,
            message: "Student academic access revoked"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Access revocation failed"
        });
    }
});

module.exports = router;
