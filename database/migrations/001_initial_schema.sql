-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Migration: 001_initial_schema.sql
-- Description: Complete initial database schema
-- Created: 2026-06-17
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =============================================================================
-- ROLES
-- =============================================================================
CREATE TABLE roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(50) UNIQUE NOT NULL
                  CHECK (name IN ('admin', 'staff', 'student')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE roles IS 'Application roles: admin, staff (teachers/tutors), student';

-- =============================================================================
-- USERS
-- =============================================================================
CREATE TABLE users (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email                VARCHAR(255) UNIQUE NOT NULL,
    password_hash        VARCHAR(255) NOT NULL,
    full_name            VARCHAR(255) NOT NULL,
    role_id              UUID NOT NULL REFERENCES roles(id),
    avatar_url           TEXT,
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    is_email_verified    BOOLEAN NOT NULL DEFAULT FALSE,
    institution          VARCHAR(255),
    phone                VARCHAR(20),
    bio                  TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS 'All platform users: admins, staff, and students';
COMMENT ON COLUMN users.password_hash IS 'Bcrypt-hashed password; never store plaintext';

-- =============================================================================
-- REFRESH_TOKENS
-- =============================================================================
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    is_revoked  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE refresh_tokens IS 'JWT refresh tokens; hashed before storage';

-- =============================================================================
-- PASSWORD_RESET_TOKENS
-- =============================================================================
CREATE TABLE password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    is_used     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE password_reset_tokens IS 'One-time tokens for password reset flows';

-- =============================================================================
-- EMAIL_VERIFICATIONS
-- =============================================================================
CREATE TABLE email_verifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    is_used     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE email_verifications IS 'One-time tokens for email address verification';

-- =============================================================================
-- SESSIONS  (CRT sessions, NOT auth sessions)
-- =============================================================================
CREATE TABLE sessions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id         UUID NOT NULL REFERENCES users(id),
    title            VARCHAR(255) NOT NULL,
    description      TEXT,
    join_code        VARCHAR(20) UNIQUE NOT NULL,
    status           VARCHAR(20) NOT NULL DEFAULT 'active'
                       CHECK (status IN ('active', 'archived', 'ended')),
    submission_mode  VARCHAR(20) NOT NULL DEFAULT 'strict'
                       CHECK (submission_mode IN ('practice', 'strict', 'contest')),
    max_students     INTEGER CHECK (max_students IS NULL OR max_students > 0),
    starts_at        TIMESTAMPTZ,
    ends_at          TIMESTAMPTZ,
    is_public        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT sessions_dates_check CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

COMMENT ON TABLE sessions IS 'CRT coding sessions created by staff; students join via join_code';
COMMENT ON COLUMN sessions.submission_mode IS 'practice=no penalty, strict=limited attempts, contest=timed competitive';

-- =============================================================================
-- SESSION_MEMBERS
-- =============================================================================
CREATE TABLE session_members (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, user_id)
);

COMMENT ON TABLE session_members IS 'Students enrolled in a session';

-- =============================================================================
-- QUESTION_CATEGORIES
-- =============================================================================
CREATE TABLE question_categories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    slug        VARCHAR(100) UNIQUE NOT NULL,
    created_by  UUID REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE question_categories IS 'Taxonomy categories for the question bank (e.g., Arrays, DP)';

-- =============================================================================
-- QUESTIONS  (Question Bank master)
-- =============================================================================
CREATE TABLE questions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by       UUID NOT NULL REFERENCES users(id),
    title            VARCHAR(500) NOT NULL,
    slug             VARCHAR(500) UNIQUE NOT NULL,
    description      TEXT NOT NULL,
    constraints      TEXT,
    input_format     TEXT,
    output_format    TEXT,
    difficulty       VARCHAR(20) NOT NULL
                       CHECK (difficulty IN ('easy', 'medium', 'hard', 'very_hard')),
    category_id      UUID REFERENCES question_categories(id),
    tags             TEXT[] NOT NULL DEFAULT '{}',
    time_limit_ms    INTEGER NOT NULL DEFAULT 2000 CHECK (time_limit_ms > 0),
    memory_limit_mb  INTEGER NOT NULL DEFAULT 256  CHECK (memory_limit_mb > 0),
    status           VARCHAR(20) NOT NULL DEFAULT 'draft'
                       CHECK (status IN ('draft', 'approved', 'archived')),
    approval_status  VARCHAR(20) NOT NULL DEFAULT 'pending'
                       CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    approved_by      UUID REFERENCES users(id),
    approved_at      TIMESTAMPTZ,
    version          INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    is_shared        BOOLEAN NOT NULL DEFAULT FALSE,
    total_attempts   INTEGER NOT NULL DEFAULT 0 CHECK (total_attempts >= 0),
    total_solves     INTEGER NOT NULL DEFAULT 0 CHECK (total_solves >= 0),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE questions IS 'Master question bank; staff create questions that go through approval';
COMMENT ON COLUMN questions.is_shared IS 'Whether question is visible to all staff, not just creator';
COMMENT ON COLUMN questions.total_attempts IS 'Denormalised counter updated by trigger';
COMMENT ON COLUMN questions.total_solves IS 'Denormalised counter updated by trigger';

-- =============================================================================
-- QUESTION_VERSIONS
-- =============================================================================
CREATE TABLE question_versions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id   UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    version       INTEGER NOT NULL CHECK (version > 0),
    title         VARCHAR(500) NOT NULL,
    description   TEXT NOT NULL,
    constraints   TEXT,
    input_format  TEXT,
    output_format TEXT,
    difficulty    VARCHAR(20) NOT NULL
                    CHECK (difficulty IN ('easy', 'medium', 'hard', 'very_hard')),
    tags          TEXT[] NOT NULL DEFAULT '{}',
    changed_by    UUID NOT NULL REFERENCES users(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, version)
);

COMMENT ON TABLE question_versions IS 'Immutable snapshot of each question edit for audit trail';

-- =============================================================================
-- VISIBLE_TEST_CASES  (max 3 per question — shown to students)
-- =============================================================================
CREATE TABLE visible_test_cases (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id      UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    input            TEXT NOT NULL,
    expected_output  TEXT NOT NULL,
    explanation      TEXT,
    order_index      INTEGER NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE visible_test_cases IS 'Sample test cases shown publicly; max 3 per question enforced at app layer';

-- =============================================================================
-- HIDDEN_TEST_CASES  (max 17 per question — NEVER exposed via API)
-- =============================================================================
CREATE TABLE hidden_test_cases (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id      UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    input            TEXT NOT NULL,
    expected_output  TEXT NOT NULL,
    order_index      INTEGER NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE hidden_test_cases IS
  'Private test cases used by the judge; NEVER exposed to students via API. '
  'RLS policy: SELECT allowed only for service_role and staff who own the question.';

-- =============================================================================
-- SESSION_QUESTIONS  (published questions per session)
-- =============================================================================
CREATE TABLE session_questions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id    UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    question_id   UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    published_by  UUID NOT NULL REFERENCES users(id),
    status        VARCHAR(20) NOT NULL DEFAULT 'published'
                    CHECK (status IN ('draft', 'published', 'unpublished', 'archived')),
    published_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_at  TIMESTAMPTZ,
    order_index   INTEGER NOT NULL DEFAULT 0,
    UNIQUE (session_id, question_id)
);

COMMENT ON TABLE session_questions IS 'Junction linking questions to sessions with publication lifecycle';

-- =============================================================================
-- SUBMISSIONS
-- =============================================================================
CREATE TABLE submissions (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id          UUID NOT NULL REFERENCES questions(id),
    session_id           UUID REFERENCES sessions(id),
    session_question_id  UUID REFERENCES session_questions(id),
    language             VARCHAR(20) NOT NULL
                           CHECK (language IN ('c', 'cpp', 'java', 'python', 'javascript')),
    code                 TEXT NOT NULL,
    status               VARCHAR(30) NOT NULL
                           CHECK (status IN (
                             'pending', 'running', 'accepted', 'wrong_answer',
                             'runtime_error', 'compilation_error',
                             'time_limit_exceeded', 'memory_limit_exceeded', 'partial'
                           )),
    score                INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
    total_test_cases     INTEGER NOT NULL DEFAULT 20 CHECK (total_test_cases >= 0),
    passed_test_cases    INTEGER NOT NULL DEFAULT 0 CHECK (passed_test_cases >= 0),
    execution_time_ms    INTEGER CHECK (execution_time_ms IS NULL OR execution_time_ms >= 0),
    memory_used_kb       INTEGER CHECK (memory_used_kb IS NULL OR memory_used_kb >= 0),
    error_message        TEXT,
    is_best              BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE submissions IS 'All code submissions by students; judge populates status/score asynchronously';
COMMENT ON COLUMN submissions.is_best IS 'True for the best scoring submission per (user, question, session)';

-- =============================================================================
-- SUBMISSION_TEST_RESULTS
-- =============================================================================
CREATE TABLE submission_test_results (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id    UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    test_case_number INTEGER NOT NULL CHECK (test_case_number > 0),
    is_hidden        BOOLEAN NOT NULL DEFAULT FALSE,
    status           VARCHAR(30) NOT NULL,
    execution_time_ms INTEGER CHECK (execution_time_ms IS NULL OR execution_time_ms >= 0),
    memory_used_kb   INTEGER CHECK (memory_used_kb IS NULL OR memory_used_kb >= 0),
    input            TEXT,
    expected_output  TEXT,
    actual_output    TEXT,
    error_message    TEXT
);

COMMENT ON TABLE submission_test_results IS
  'Per-test-case results for a submission. '
  'For hidden test cases: input/expected_output columns are NULL when returned to students.';

-- =============================================================================
-- SOLUTIONS  (teacher-published editorial/solution)
-- =============================================================================
CREATE TABLE solutions (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id          UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    session_question_id  UUID REFERENCES session_questions(id),
    published_by         UUID NOT NULL REFERENCES users(id),
    explanation          TEXT,
    approach             TEXT,
    time_complexity      VARCHAR(50),
    space_complexity     VARCHAR(50),
    is_published         BOOLEAN NOT NULL DEFAULT FALSE,
    published_at         TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE solutions IS 'Editorial solutions authored by staff; hidden until is_published = TRUE';

-- =============================================================================
-- SOLUTION_CODES
-- =============================================================================
CREATE TABLE solution_codes (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    solution_id  UUID NOT NULL REFERENCES solutions(id) ON DELETE CASCADE,
    language     VARCHAR(20) NOT NULL
                   CHECK (language IN ('c', 'cpp', 'java', 'python', 'javascript')),
    code         TEXT NOT NULL,
    UNIQUE (solution_id, language)
);

COMMENT ON TABLE solution_codes IS 'One code snippet per language per solution';

-- =============================================================================
-- LEADERBOARD_ENTRIES
-- =============================================================================
CREATE TABLE leaderboard_entries (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id    UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_points  INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
    solved_count  INTEGER NOT NULL DEFAULT 0 CHECK (solved_count >= 0),
    accuracy      DECIMAL(5, 2) NOT NULL DEFAULT 0.00 CHECK (accuracy >= 0 AND accuracy <= 100),
    streak        INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0),
    rank          INTEGER CHECK (rank IS NULL OR rank > 0),
    last_updated  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, user_id)
);

COMMENT ON TABLE leaderboard_entries IS 'Denormalised leaderboard per session; refreshed by trigger on submissions';

-- =============================================================================
-- ACHIEVEMENTS
-- =============================================================================
CREATE TABLE achievements (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(100) UNIQUE NOT NULL,
    name        VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    icon        VARCHAR(100) NOT NULL,
    points      INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE achievements IS 'Achievement badge definitions';

-- =============================================================================
-- USER_ACHIEVEMENTS
-- =============================================================================
CREATE TABLE user_achievements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id  UUID NOT NULL REFERENCES achievements(id),
    session_id      UUID REFERENCES sessions(id),
    earned_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, achievement_id, session_id)
);

COMMENT ON TABLE user_achievements IS 'Records each achievement a user has earned (optionally scoped to a session)';

-- =============================================================================
-- NOTIFICATIONS
-- =============================================================================
CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(50) NOT NULL
                  CHECK (type IN (
                    'new_question', 'solution_published', 'session_joined',
                    'assignment_created', 'contest_started',
                    'achievement_earned', 'announcement'
                  )),
    title       VARCHAR(255) NOT NULL,
    body        TEXT,
    metadata    JSONB NOT NULL DEFAULT '{}',
    is_read     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifications IS 'In-app notification inbox per user';

-- =============================================================================
-- DISCUSSION_THREADS
-- =============================================================================
CREATE TABLE discussion_threads (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id  UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    session_id   UUID REFERENCES sessions(id),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        VARCHAR(500) NOT NULL,
    body         TEXT NOT NULL,
    is_pinned    BOOLEAN NOT NULL DEFAULT FALSE,
    is_answered  BOOLEAN NOT NULL DEFAULT FALSE,
    upvotes      INTEGER NOT NULL DEFAULT 0 CHECK (upvotes >= 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE discussion_threads IS 'Q&A discussion threads per question (optionally scoped to a session)';

-- =============================================================================
-- DISCUSSION_REPLIES
-- =============================================================================
CREATE TABLE discussion_replies (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id         UUID NOT NULL REFERENCES discussion_threads(id) ON DELETE CASCADE,
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body              TEXT NOT NULL,
    is_correct_answer BOOLEAN NOT NULL DEFAULT FALSE,
    is_pinned         BOOLEAN NOT NULL DEFAULT FALSE,
    upvotes           INTEGER NOT NULL DEFAULT 0 CHECK (upvotes >= 0),
    parent_reply_id   UUID REFERENCES discussion_replies(id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE discussion_replies IS 'Nested replies within discussion threads; parent_reply_id enables threading';

-- =============================================================================
-- AUDIT_LOGS
-- =============================================================================
CREATE TABLE audit_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID REFERENCES users(id),
    action         VARCHAR(100) NOT NULL,
    resource_type  VARCHAR(100),
    resource_id    UUID,
    details        JSONB NOT NULL DEFAULT '{}',
    ip_address     INET,
    user_agent     TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE audit_logs IS 'Immutable append-only audit trail for all significant actions';

-- =============================================================================
-- ASSIGNMENTS
-- =============================================================================
CREATE TABLE assignments (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id    UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    created_by    UUID NOT NULL REFERENCES users(id),
    title         VARCHAR(255) NOT NULL,
    description   TEXT,
    due_date      TIMESTAMPTZ,
    is_published  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE assignments IS 'Homework/assignment groupings of questions within a session';

-- =============================================================================
-- ASSIGNMENT_QUESTIONS
-- =============================================================================
CREATE TABLE assignment_questions (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id        UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    session_question_id  UUID NOT NULL REFERENCES session_questions(id),
    order_index          INTEGER NOT NULL DEFAULT 0,
    UNIQUE (assignment_id, session_question_id)
);

COMMENT ON TABLE assignment_questions IS 'Questions belonging to an assignment';

-- =============================================================================
-- SCHEDULED_PUBLICATIONS
-- =============================================================================
CREATE TABLE scheduled_publications (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_question_id  UUID NOT NULL REFERENCES session_questions(id) ON DELETE CASCADE,
    scheduled_at         TIMESTAMPTZ NOT NULL,
    is_executed          BOOLEAN NOT NULL DEFAULT FALSE,
    executed_at          TIMESTAMPTZ,
    created_by           UUID NOT NULL REFERENCES users(id),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE scheduled_publications IS 'Pending scheduled auto-publish jobs for session questions';

-- =============================================================================
-- QUESTION_COLLECTIONS
-- =============================================================================
CREATE TABLE question_collections (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by   UUID NOT NULL REFERENCES users(id),
    name         VARCHAR(255) NOT NULL,
    description  TEXT,
    is_shared    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE question_collections IS 'Staff-curated playlists / collections of questions';

-- =============================================================================
-- COLLECTION_QUESTIONS
-- =============================================================================
CREATE TABLE collection_questions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id  UUID NOT NULL REFERENCES question_collections(id) ON DELETE CASCADE,
    question_id    UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    order_index    INTEGER NOT NULL DEFAULT 0,
    UNIQUE (collection_id, question_id)
);

COMMENT ON TABLE collection_questions IS 'Questions within a collection, ordered';

-- =============================================================================
-- QUESTION_FAVORITES
-- =============================================================================
CREATE TABLE question_favorites (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question_id  UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, question_id)
);

COMMENT ON TABLE question_favorites IS 'Bookmarked/starred questions per user';

-- =============================================================================
-- QUESTION_ANALYTICS
-- =============================================================================
CREATE TABLE question_analytics (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id                 UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    session_id                  UUID REFERENCES sessions(id),
    total_attempts              INTEGER NOT NULL DEFAULT 0 CHECK (total_attempts >= 0),
    total_solves                INTEGER NOT NULL DEFAULT 0 CHECK (total_solves >= 0),
    success_rate                DECIMAL(5, 2) NOT NULL DEFAULT 0.00
                                  CHECK (success_rate >= 0 AND success_rate <= 100),
    avg_execution_time_ms       INTEGER CHECK (avg_execution_time_ms IS NULL OR avg_execution_time_ms >= 0),
    avg_submissions_per_student DECIMAL(5, 2) CHECK (avg_submissions_per_student IS NULL OR avg_submissions_per_student >= 0),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, session_id)
);

COMMENT ON TABLE question_analytics IS
  'Aggregated stats per question (globally and per session). '
  'session_id = NULL means global aggregate.';

-- =============================================================================
-- BULK_IMPORTS
-- =============================================================================
CREATE TABLE bulk_imports (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    imported_by     UUID NOT NULL REFERENCES users(id),
    total_count     INTEGER NOT NULL CHECK (total_count > 0),
    imported_count  INTEGER NOT NULL DEFAULT 0 CHECK (imported_count >= 0),
    failed_count    INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
    status          VARCHAR(20) NOT NULL DEFAULT 'processing'
                      CHECK (status IN ('processing', 'completed', 'failed')),
    error_details   JSONB NOT NULL DEFAULT '[]',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at    TIMESTAMPTZ
);

COMMENT ON TABLE bulk_imports IS 'Tracks async bulk question import jobs';

-- =============================================================================
-- INDEXES
-- =============================================================================

-- users
CREATE INDEX idx_users_email         ON users(email);
CREATE INDEX idx_users_role_id       ON users(role_id);

-- refresh_tokens
CREATE INDEX idx_refresh_tokens_user_id    ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);

-- password_reset_tokens
CREATE INDEX idx_prt_user_id    ON password_reset_tokens(user_id);
CREATE INDEX idx_prt_token_hash ON password_reset_tokens(token_hash);

-- email_verifications
CREATE INDEX idx_ev_user_id    ON email_verifications(user_id);
CREATE INDEX idx_ev_token_hash ON email_verifications(token_hash);

-- sessions
CREATE INDEX idx_sessions_staff_id  ON sessions(staff_id);
CREATE INDEX idx_sessions_join_code ON sessions(join_code);
CREATE INDEX idx_sessions_status    ON sessions(status);

-- session_members
CREATE INDEX idx_session_members_session_id ON session_members(session_id);
CREATE INDEX idx_session_members_user_id    ON session_members(user_id);

-- questions
CREATE INDEX idx_questions_created_by  ON questions(created_by);
CREATE INDEX idx_questions_difficulty  ON questions(difficulty);
CREATE INDEX idx_questions_status      ON questions(status);
CREATE INDEX idx_questions_category_id ON questions(category_id);
CREATE INDEX idx_questions_tags        ON questions USING GIN(tags);
CREATE INDEX idx_questions_title_trgm  ON questions USING GIN(title gin_trgm_ops);

-- question_versions
CREATE INDEX idx_qv_question_id ON question_versions(question_id);

-- visible_test_cases
CREATE INDEX idx_vtc_question_id ON visible_test_cases(question_id);

-- hidden_test_cases
CREATE INDEX idx_htc_question_id ON hidden_test_cases(question_id);

-- session_questions
CREATE INDEX idx_sq_session_id  ON session_questions(session_id);
CREATE INDEX idx_sq_question_id ON session_questions(question_id);
CREATE INDEX idx_sq_status      ON session_questions(status);

-- submissions
CREATE INDEX idx_submissions_user_id       ON submissions(user_id);
CREATE INDEX idx_submissions_question_id   ON submissions(question_id);
CREATE INDEX idx_submissions_session_id    ON submissions(session_id);
CREATE INDEX idx_submissions_status        ON submissions(status);
CREATE INDEX idx_submissions_submitted_at  ON submissions(submitted_at DESC);
CREATE INDEX idx_submissions_user_question ON submissions(user_id, question_id);
CREATE INDEX idx_submissions_is_best       ON submissions(is_best) WHERE is_best = TRUE;

-- submission_test_results
CREATE INDEX idx_str_submission_id ON submission_test_results(submission_id);

-- solutions
CREATE INDEX idx_solutions_question_id ON solutions(question_id);
CREATE INDEX idx_solutions_published   ON solutions(is_published) WHERE is_published = TRUE;

-- leaderboard_entries
CREATE INDEX idx_lb_session_id         ON leaderboard_entries(session_id);
CREATE INDEX idx_lb_user_id            ON leaderboard_entries(user_id);
CREATE INDEX idx_lb_session_points     ON leaderboard_entries(session_id, total_points DESC);

-- notifications
CREATE INDEX idx_notif_user_id  ON notifications(user_id);
CREATE INDEX idx_notif_is_read  ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- discussion_threads
CREATE INDEX idx_dt_question_id ON discussion_threads(question_id);
CREATE INDEX idx_dt_session_id  ON discussion_threads(session_id);
CREATE INDEX idx_dt_user_id     ON discussion_threads(user_id);

-- discussion_replies
CREATE INDEX idx_dr_thread_id       ON discussion_replies(thread_id);
CREATE INDEX idx_dr_parent_reply_id ON discussion_replies(parent_reply_id);

-- audit_logs
CREATE INDEX idx_al_user_id    ON audit_logs(user_id);
CREATE INDEX idx_al_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_al_resource   ON audit_logs(resource_type, resource_id);

-- assignments
CREATE INDEX idx_assign_session_id ON assignments(session_id);

-- assignment_questions
CREATE INDEX idx_aq_assignment_id ON assignment_questions(assignment_id);

-- scheduled_publications
CREATE INDEX idx_sp_scheduled_at  ON scheduled_publications(scheduled_at);
CREATE INDEX idx_sp_is_executed   ON scheduled_publications(is_executed) WHERE is_executed = FALSE;

-- question_collections
CREATE INDEX idx_qcol_created_by ON question_collections(created_by);

-- collection_questions
CREATE INDEX idx_cq_collection_id ON collection_questions(collection_id);
CREATE INDEX idx_cq_question_id   ON collection_questions(question_id);

-- question_favorites
CREATE INDEX idx_qf_user_id     ON question_favorites(user_id);
CREATE INDEX idx_qf_question_id ON question_favorites(question_id);

-- question_analytics
CREATE INDEX idx_qa_question_id ON question_analytics(question_id);
CREATE INDEX idx_qa_session_id  ON question_analytics(session_id);

-- bulk_imports
CREATE INDEX idx_bi_imported_by ON bulk_imports(imported_by);
CREATE INDEX idx_bi_status      ON bulk_imports(status);

-- =============================================================================
-- ROW-LEVEL SECURITY POLICIES  (documented as comments for Supabase setup)
-- =============================================================================

/*
-- Enable RLS on all tables:
ALTER TABLE roles                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE users                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens         ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens  ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_verifications    ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions               ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_members        ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_categories    ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_versions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE visible_test_cases     ENABLE ROW LEVEL SECURITY;
ALTER TABLE hidden_test_cases      ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_questions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE solutions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE solution_codes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_entries    ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements           ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements      ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications          ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussion_threads     ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussion_replies     ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs             ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments            ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_questions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_collections   ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection_questions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_favorites     ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_analytics     ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_imports           ENABLE ROW LEVEL SECURITY;

-- HIDDEN_TEST_CASES: Only service_role can SELECT (students never see answers)
CREATE POLICY htc_service_only ON hidden_test_cases
  FOR SELECT USING (auth.role() = 'service_role');

-- USERS: Users can read their own row; admins can read all
CREATE POLICY users_own_row ON users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY users_admin_all ON users
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE u.id = auth.uid() AND r.name = 'admin'
    )
  );

-- SUBMISSIONS: Users see only their own submissions
CREATE POLICY submissions_own ON submissions
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY submissions_staff_session ON submissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM sessions s
      WHERE s.id = submissions.session_id AND s.staff_id = auth.uid()
    )
  );

-- NOTIFICATIONS: Users see only their own notifications
CREATE POLICY notif_own ON notifications
  FOR ALL USING (user_id = auth.uid());

-- REFRESH_TOKENS: Users see only their own tokens
CREATE POLICY rt_own ON refresh_tokens
  FOR ALL USING (user_id = auth.uid());

-- AUDIT_LOGS: Admins only
CREATE POLICY al_admin_only ON audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE u.id = auth.uid() AND r.name = 'admin'
    )
  );
*/
