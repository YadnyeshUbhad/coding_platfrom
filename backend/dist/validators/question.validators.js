"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.questionSchema = exports.testCaseSchema = void 0;
const zod_1 = require("zod");
exports.testCaseSchema = zod_1.z.object({
    input: zod_1.z.string(),
    expected_output: zod_1.z.string(),
    explanation: zod_1.z.string().optional(),
});
exports.questionSchema = zod_1.z.object({
    title: zod_1.z.string().min(3),
    description: zod_1.z.string().min(10),
    constraints: zod_1.z.string().optional(),
    input_format: zod_1.z.string().optional(),
    output_format: zod_1.z.string().optional(),
    difficulty: zod_1.z.enum(['easy', 'medium', 'hard', 'very_hard']),
    category_id: zod_1.z.string().uuid().optional().nullable(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
    time_limit_ms: zod_1.z.number().int().min(100).max(10000).default(2000),
    memory_limit_mb: zod_1.z.number().int().min(16).max(1024).default(256),
    is_shared: zod_1.z.boolean().default(false),
    visible_test_cases: zod_1.z.array(exports.testCaseSchema).max(3),
    hidden_test_cases: zod_1.z.array(exports.testCaseSchema).min(1).max(17),
});
//# sourceMappingURL=question.validators.js.map