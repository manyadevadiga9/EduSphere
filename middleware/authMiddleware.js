const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please login."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        if (decoded.type !== "access") {
            return res.status(401).json({
                success: false,
                message: "Invalid token type"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please sign in again."
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

module.exports = authMiddleware;

