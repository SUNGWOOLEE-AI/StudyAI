import { AppDataSource } from "../config/data-source";
import { User } from "../entities/User";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export class AuthService {
    private userRepository = AppDataSource.getRepository(User);

    async register(data: { email: string; password?: string; name: string; phone?: string }) {
        const existingUser = await this.userRepository.findOne({ where: { email: data.email } });
        if (existingUser) {
            throw new Error("Email already exists");
        }

        const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : undefined;

        const user = this.userRepository.create({
            email: data.email,
            password: hashedPassword,
            name: data.name,
            phone: data.phone,
        });

        await this.userRepository.save(user);

        return this.generateToken(user);
    }

    async login(data: { email: string; password?: string }) {
        const user = await this.userRepository.findOne({
            where: { email: data.email },
            select: ["id", "email", "password", "name", "role", "isActive"]
        });

        if (!user || !user.isActive) {
            throw new Error("Invalid credentials");
        }

        if (data.password && user.password) {
            const isMatch = await bcrypt.compare(data.password, user.password);
            if (!isMatch) throw new Error("Invalid credentials");
        } else {
            // Handle OAuth or passwordless scenarios differently
            throw new Error("Password required");
        }

        return this.generateToken(user);
    }

    private generateToken(user: User) {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET environment variable is required");
        }
        const expiresIn = "24h";

        return {
            user: { id: user.id, email: user.email, name: user.name, role: user.role },
            accessToken: jwt.sign(payload, secret, { expiresIn }),
        };
    }
}
