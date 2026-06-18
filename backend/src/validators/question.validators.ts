import { z } from 'zod';

export const testCaseSchema = z.object({
  input: z.string(),
  expected_output: z.string(),
  explanation: z.string().optional(),
});

export const questionSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  constraints: z.string().optional(),
  input_format: z.string().optional(),
  output_format: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'very_hard']),
  category_id: z.string().uuid().optional().nullable(),
  tags: z.array(z.string()).optional(),
  time_limit_ms: z.number().int().min(100).max(10000).default(2000),
  memory_limit_mb: z.number().int().min(16).max(1024).default(256),
  is_shared: z.boolean().default(false),
  visible_test_cases: z.array(testCaseSchema).max(3),
  hidden_test_cases: z.array(testCaseSchema).min(1).max(17),
});
