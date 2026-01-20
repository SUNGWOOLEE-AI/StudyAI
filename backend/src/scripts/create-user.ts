import { AppDataSource } from "../config/data-source";
import { User } from "../entities/User";

async function createTestUser() {
    await AppDataSource.initialize();
    const repo = AppDataSource.getRepository(User);

    const email = "test@example.com";
    let user = await repo.findOne({ where: { email } });

    if (!user) {
        user = repo.create({
            id: "da1f905b-b44b-43e5-9c83-b841a4b74bb7", // Let's use the one generated in last run for stability
            email,
            name: "Test Student",
            role: "user"
        });
    }
    user.password = await require('bcrypt').hash("password123", 10);
    user.isActive = true;
    await repo.save(user);
    console.log("✅ Updated Test User Credentials");

    console.log(`User ID: ${user.id}`);

    await AppDataSource.destroy();
}

createTestUser();
