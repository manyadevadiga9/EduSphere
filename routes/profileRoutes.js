const express = require("express");
const User = require("../models/User");

const router = express.Router();

// GET MANAGEMENT PROFILE
router.get("/", async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("name email role createdAt updatedAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        res.json({
            success: true,
            data: user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to load profile"
        });
    }
});

// UPDATE MANAGEMENT PROFILE
router.patch("/", async (req, res) => {
    try {
        const { name } = req.body;

        if (
            typeof name !== "string" ||
            name.trim().length < 2 ||
            name.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid full name"
            });
        }

        const user = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                role: "management"
            },
            {
                $set: {
                    name: name.trim()
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        ).select("name email role createdAt updatedAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Management account not found"
            });
        }

        res.json({
            success: true,
            message: "Profile updated successfully",
            data: user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Profile update failed"
        });
    }
});

module.exports = router;
