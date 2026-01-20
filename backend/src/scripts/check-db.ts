import { AppDataSource } from "../config/data-source";

async function checkDb() {
    try {
        await AppDataSource.initialize();
        console.log("✅ Database verified and initialized!");

        // Check if users table exists
        const queryRunner = AppDataSource.createQueryRunner();
        const hasUsers = await queryRunner.hasTable("users");
        console.log("Has 'users' table:", hasUsers);

        await AppDataSource.destroy();
        process.exit(0);
    } catch (error) {
        console.error("❌ Database connection failed:", error);
        process.exit(1);
    }
}

checkDb();
