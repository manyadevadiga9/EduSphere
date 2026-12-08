const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");

const securityMiddleware = (app) => {

    app.use(helmet());

    app.use("/api", rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message: "Too many requests. Please try again later."
        }
    }));

    app.use(mongoSanitize());

    app.use(xss());

};

module.exports = securityMiddleware;
