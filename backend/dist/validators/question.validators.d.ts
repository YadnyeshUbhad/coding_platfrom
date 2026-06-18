import { z } from 'zod';
export declare const testCaseSchema: z.ZodObject<{
    input: z.ZodString;
    expected_output: z.ZodString;
    explanation: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    input: string;
    expected_output: string;
    explanation?: string | undefined;
}, {
    input: string;
    expected_output: string;
    explanation?: string | undefined;
}>;
export declare const questionSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    constraints: z.ZodOptional<z.ZodString>;
    input_format: z.ZodOptional<z.ZodString>;
    output_format: z.ZodOptional<z.ZodString>;
    difficulty: z.ZodEnum<["easy", "medium", "hard", "very_hard"]>;
    category_id: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    tags: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    time_limit_ms: z.ZodDefault<z.ZodNumber>;
    memory_limit_mb: z.ZodDefault<z.ZodNumber>;
    is_shared: z.ZodDefault<z.ZodBoolean>;
    visible_test_cases: z.ZodArray<z.ZodObject<{
        input: z.ZodString;
        expected_output: z.ZodString;
        explanation: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }, {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }>, "many">;
    hidden_test_cases: z.ZodArray<z.ZodObject<{
        input: z.ZodString;
        expected_output: z.ZodString;
        explanation: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }, {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    title: string;
    description: string;
    difficulty: "easy" | "medium" | "hard" | "very_hard";
    time_limit_ms: number;
    memory_limit_mb: number;
    is_shared: boolean;
    visible_test_cases: {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }[];
    hidden_test_cases: {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }[];
    constraints?: string | undefined;
    input_format?: string | undefined;
    output_format?: string | undefined;
    category_id?: string | null | undefined;
    tags?: string[] | undefined;
}, {
    title: string;
    description: string;
    difficulty: "easy" | "medium" | "hard" | "very_hard";
    visible_test_cases: {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }[];
    hidden_test_cases: {
        input: string;
        expected_output: string;
        explanation?: string | undefined;
    }[];
    constraints?: string | undefined;
    input_format?: string | undefined;
    output_format?: string | undefined;
    category_id?: string | null | undefined;
    tags?: string[] | undefined;
    time_limit_ms?: number | undefined;
    memory_limit_mb?: number | undefined;
    is_shared?: boolean | undefined;
}>;
//# sourceMappingURL=question.validators.d.ts.map