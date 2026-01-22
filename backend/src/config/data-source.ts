import { DataSource } from "typeorm";
import dotenv from "dotenv";
import { User } from "../entities/User";
import { StudentRecord } from "../entities/StudentRecord";
import { AnalysisJob } from "../entities/AnalysisJob";
import { PromptTemplate } from "../entities/PromptTemplate";
import { Product } from "../modules/payment/entities/Product";
import { PaymentTransaction } from "../modules/payment/entities/PaymentTransaction";
import { UserEntitlement } from "../entities/UserEntitlement";
import { PrivacyConsent } from "../entities/PrivacyConsent";
import { StudentBasicInfo } from "../entities/StudentBasicInfo";
import { AuditLog } from "../entities/AuditLog";
import { RecordRevision } from "../entities/RecordRevision";
import { AnalysisGuideline } from "../entities/AnalysisGuideline";
import { VerificationCode } from "../entities/VerificationCode";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

export const AppDataSource = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "studyai",
    // 프로덕션에서는 synchronize 비활성화 - 마이그레이션 사용 권장
    synchronize: process.env.DB_SYNCHRONIZE === "true" && !isProduction,
    logging: process.env.DB_LOGGING === "true",
    entities: [
        User, StudentRecord, AnalysisJob, PromptTemplate,
        "src/entities/**/*.ts",
        Product, PaymentTransaction, UserEntitlement,
        PrivacyConsent, StudentBasicInfo,
        AuditLog, RecordRevision, AnalysisGuideline,
        VerificationCode
    ],
    migrations: ["src/migrations/**/*.ts"],
    subscribers: ["src/subscribers/**/*.ts"],
});
