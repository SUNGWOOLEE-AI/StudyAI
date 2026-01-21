import "reflect-metadata";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { AppDataSource } from "./config/data-source";
import { authMiddleware } from "./middleware/auth";
import authRoutes from "./routes/auth.routes";
import uploadRoutes from "./routes/upload.routes";
import aiRoutes from "./routes/ai.routes";
import paymentRoutes from "./routes/payment.routes";
import consentRoutes from "./routes/consent.routes";
import guestRoutes from "./routes/guest.routes";
import verificationRoutes from "./routes/verification.routes";
import { PaymentSubscriber } from "./subscribers/PaymentSubscriber";

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// CORS 설정 - 프로덕션에서는 허용된 origin만
const corsOptions: cors.CorsOptions = {
    origin: isProduction
        ? (process.env.CORS_ORIGINS || "").split(",").filter(Boolean)
        : true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.use(helmet());
app.use(morgan(isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "10mb" }));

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

// Health Check
interface HealthStatus {
    status: "OK" | "Error";
    timestamp: string;
    database: "Connected" | "Disconnected";
}

app.get("/", (req, res) => {
    res.send("StudyAI API is running");
});

app.get("/health", async (req, res) => {
    const health: HealthStatus = {
        status: "OK",
        timestamp: new Date().toISOString(),
        database: "Connected"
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
    .then(() => {
        if (!isProduction) {
            console.log("Data Source has been initialized!");
        }
        app.listen(PORT, () => {
            if (!isProduction) {
                console.log(`Server is running on port ${PORT}`);
            }
        });
    })
    .catch((err) => {
        console.error("Error during Data Source initialization", err);
        process.exit(1);
    });

export default app;
