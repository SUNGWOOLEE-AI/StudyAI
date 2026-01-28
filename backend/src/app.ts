import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { AppDataSource } from "./config/data-source";
import { authMiddleware } from "./middleware/auth";
import { csrfTokenProvider, csrfProtection, csrfTokenEndpoint } from "./middleware/csrf";
import authRoutes from "./routes/auth.routes";
import uploadRoutes from "./routes/upload.routes";
import aiRoutes from "./routes/ai.routes";
import paymentRoutes from "./routes/payment.routes";
import consentRoutes from "./routes/consent.routes";
import guestRoutes from "./routes/guest.routes";
import verificationRoutes from "./routes/verification.routes";
import { PaymentSubscriber } from "./subscribers/PaymentSubscriber";
import { AppError, getErrorMessage, getErrorStatus } from "./types/common";
import { initRedis, closeRedis, isRedisConnected } from "./services/redis.service";

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Global error handlers - prevent server crashes from unhandled errors
process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    // Give time to log, then exit (PM2/nodemon will restart)
    setTimeout(() => process.exit(1), 1000);
});

// CORS 설정 - 프로덕션에서는 허용된 origin만
if (isProduction && !process.env.CORS_ORIGINS) {
    console.warn("⚠️ WARNING: CORS_ORIGINS not set in production!");
}
const corsOptions: cors.CorsOptions = {
    origin: isProduction
        ? (process.env.CORS_ORIGINS || "").split(",").filter(s => s.trim().length > 0)
        : true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.use(helmet({
    contentSecurityPolicy: isProduction ? {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", process.env.CORS_ORIGINS || ""],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    } : false,
    crossOriginEmbedderPolicy: isProduction,
    crossOriginOpenerPolicy: isProduction,
    crossOriginResourcePolicy: isProduction ? { policy: "same-site" } : false,
    dnsPrefetchControl: { allow: false },
    frameguard: { action: "deny" },
    hidePoweredBy: true,
    hsts: isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    ieNoOpen: true,
    noSniff: true,
    originAgentCluster: true,
    permittedCrossDomainPolicies: { permittedPolicies: "none" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    xssFilter: true,
}));
app.use(morgan(isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// CSRF Protection (only enabled in production by default, or if explicitly enabled)
if (isProduction || process.env.ENABLE_CSRF === 'true') {
    app.use(csrfTokenProvider);
    app.use(csrfProtection);
    console.log('[Security] CSRF protection enabled');
}

// CSRF token endpoint (always available for SPA to fetch token)
app.get("/api/csrf-token", csrfTokenEndpoint);

// Initialize Subscribers
new PaymentSubscriber();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/upload", authMiddleware, uploadRoutes);
app.use("/api/ai", authMiddleware, aiRoutes);
app.use("/api/payments", authMiddleware, paymentRoutes);
app.use("/api/consent", consentRoutes);
app.use("/api/guest", guestRoutes);
app.use("/api/verification", verificationRoutes);

// Global Express error handler - catch unhandled route errors
app.use((err: AppError, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Unhandled Express Error:", getErrorMessage(err));
    res.status(getErrorStatus(err)).json({
        error: isProduction ? "Internal Server Error" : getErrorMessage(err),
    });
});

// Health Check
interface HealthStatus {
    status: "OK" | "Error";
    timestamp: string;
    database: "Connected" | "Disconnected";
    redis: "Connected" | "Disconnected" | "Fallback";
}

app.get("/", (req, res) => {
    res.send("StudyAI API is running");
});

app.get("/health", async (req, res) => {
    const health: HealthStatus = {
        status: "OK",
        timestamp: new Date().toISOString(),
        database: "Connected",
        redis: isRedisConnected() ? "Connected" : "Fallback"
    };
    try {
        await AppDataSource.query("SELECT 1");
    } catch (e) {
        health.database = "Disconnected";
        health.status = "Error";
    }
    res.json(health);
});

const PORT = process.env.PORT || 3000;

AppDataSource.initialize()
    .then(async () => {
        if (!isProduction) {
            console.log("Data Source has been initialized!");
        }

        // Initialize Redis (non-blocking, falls back to in-memory if unavailable)
        await initRedis().catch(() => {
            console.log('[Redis] Running with in-memory fallback');
        });

        const server = app.listen(PORT, () => {
            if (!isProduction) {
                console.log(`Server is running on port ${PORT}`);
            }
        });

        // Graceful shutdown - Windows에서 좀비 프로세스 방지
        const shutdown = async (signal: string) => {
            console.log(`\n${signal} received. Shutting down gracefully...`);
            server.close(() => {
                console.log("HTTP server closed.");
            });
            try {
                await closeRedis();
                if (AppDataSource.isInitialized) {
                    await AppDataSource.destroy();
                    console.log("Database connection closed.");
                }
            } catch (err) {
                console.error("Error during shutdown:", err);
            }
            process.exit(0);
        };

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));
    })
    .catch((err) => {
        console.error("Error during Data Source initialization", err);
        process.exit(1);
    });

export default app;
