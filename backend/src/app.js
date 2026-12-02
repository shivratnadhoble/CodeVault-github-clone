const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const mainRouter = require("./routes");
const { swaggerSpec } = require("./config/swagger");

dotenv.config();

/**
 * Builds and configures the Express application without binding a port.
 */
function createApp() {
    const app = express();

    app.set("trust proxy", 1);

    app.use(express.json({ limit: "10mb" }));
    app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    app.use(
        helmet({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    styleSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrc: ["'self'"],
                    imgSrc: ["'self'", "data:", "https:"],
                },
            },
            hsts: process.env.NODE_ENV === "production",
        })
    );

    const globalLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 300,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: "Too many requests, try again later" },
    });
    app.use(globalLimiter);

    const authLimiter = rateLimit({
        windowMs: 60 * 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: "Too many auth attempts, try again later" },
    });
    app.use("/signup", authLimiter);
    app.use("/login", authLimiter);

    const allowedOrigins = process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
        : [];

    const devOrigins = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://localhost",
        "http://localhost:80",
    ];

    const corsOptions =
        process.env.NODE_ENV === "production"
            ? allowedOrigins.length > 0
                ? { origin: allowedOrigins, credentials: true, optionsSuccessStatus: 200 }
                : { origin: false, credentials: false, optionsSuccessStatus: 200 }
            : {
                  origin: allowedOrigins.length > 0 ? allowedOrigins : devOrigins,
                  credentials: true,
                  optionsSuccessStatus: 200,
              };

    app.use(cors(corsOptions));

    app.use("/", mainRouter);
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

    app.use((err, _req, res, _next) => {
        console.error("Unhandled server error:", err.message);
        res.status(err.status || 500).json({ error: err.message || "Internal Server Error" });
    });

    return { app, corsOptions };
}

module.exports = { createApp };
