export interface User {
    id: string;
    email: string;
    full_name: string;
    role_id: string;
    role_name: 'admin' | 'staff' | 'student';
    avatar_url: string | null;
    is_active: boolean;
    is_email_verified: boolean;
    institution: string | null;
    phone: string | null;
    bio: string | null;
    created_at: Date;
    updated_at: Date;
}
export interface JWTPayload {
    userId: string;
    email: string;
    role: 'admin' | 'staff' | 'student';
    iat?: number;
    exp?: number;
}
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    code?: string;
    message?: string;
}
export interface PaginationQuery {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
export interface Session {
    id: string;
    staff_id: string;
    title: string;
    description: string | null;
    join_code: string;
    status: 'active' | 'archived' | 'ended';
    submission_mode: 'practice' | 'strict' | 'contest';
    max_students: number | null;
    starts_at: Date | null;
    ends_at: Date | null;
    is_public: boolean;
    created_at: Date;
    updated_at: Date;
}
export interface Question {
    id: string;
    created_by: string;
    title: string;
    slug: string;
    description: string;
    constraints: string | null;
    input_format: string | null;
    output_format: string | null;
    difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
    category_id: string | null;
    tags: string[];
    time_limit_ms: number;
    memory_limit_mb: number;
    status: 'draft' | 'approved' | 'archived';
    approval_status: 'pending' | 'approved' | 'rejected';
    approved_by: string | null;
    approved_at: Date | null;
    version: number;
    is_shared: boolean;
    total_attempts: number;
    total_solves: number;
    created_at: Date;
    updated_at: Date;
}
export interface TestCase {
    id: string;
    question_id: string;
    input: string;
    expected_output: string;
    explanation?: string;
    order_index: number;
    created_at?: Date;
}
export interface Submission {
    id: string;
    user_id: string;
    question_id: string;
    session_id: string | null;
    session_question_id: string | null;
    language: 'c' | 'cpp' | 'java' | 'python' | 'javascript';
    code: string;
    status: 'pending' | 'running' | 'accepted' | 'wrong_answer' | 'runtime_error' | 'compilation_error' | 'time_limit_exceeded' | 'memory_limit_exceeded' | 'partial';
    score: number;
    total_test_cases: number;
    passed_test_cases: number;
    execution_time_ms: number | null;
    memory_used_kb: number | null;
    error_message: string | null;
    is_best: boolean;
    submitted_at: Date;
}
//# sourceMappingURL=index.d.ts.map