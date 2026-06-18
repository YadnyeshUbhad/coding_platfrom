"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    DATABASE_URL: zod_1.z.string().url(),
    JWT_ACCESS_SECRET: zod_1.z.string().min(8),
    JWT_REFRESH_SECRET: zod_1.z.string().min(8),
    JWT_ACCESS_EXPIRES_IN: zod_1.z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: zod_1.z.string().default('7d'),
    BCRYPT_ROUNDS: zod_1.z.preprocess((val) => parseInt(val, 10), zod_1.z.number().default(12)),
    PORT: zod_1.z.preprocess((val) => parseInt(val, 10), zod_1.z.number().default(5000)),
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    FRONTEND_URL: zod_1.z.string().url().default('http://localhost:3000'),
    JUDGE0_API_URL: zod_1.z.string().url().default('https://judge0-ce.p.rapidapi.com'),
    JUDGE0_API_KEY: zod_1.z.string().optional().default(''),
    BREVO_API_KEY: zod_1.z.string().optional().default(''),
    BREVO_SENDER_EMAIL: zod_1.z.string().email().default('no-reply@crtplatform.com'),
    BREVO_SENDER_NAME: zod_1.z.string().default('CRT Platform'),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error('❌ Invalid Environment Variables:', parsed.error.format());
    process.exit(1);
}
exports.env = parsed.data;
//# sourceMappingURL=env.js.map