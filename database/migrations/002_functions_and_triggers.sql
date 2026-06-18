-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Migration: 002_functions_and_triggers.sql
-- Description: Trigger functions, analytics, leaderboard, and achievement logic
-- Created: 2026-06-17
-- =============================================================================

-- =============================================================================
-- 1. GENERIC update_updated_at() TRIGGER FUNCTION
--    Applied to tables that have an updated_at column.
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_updated_at() IS
  'Generic before-update trigger: sets updated_at = NOW() on every UPDATE';

-- Attach to users
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Attach to sessions
CREATE TRIGGER trg_sessions_updated_at
    BEFORE UPDATE ON sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Attach to questions
CREATE TRIGGER trg_questions_updated_at
    BEFORE UPDATE ON questions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Attach to solutions
CREATE TRIGGER trg_solutions_updated_at
    BEFORE UPDATE ON solutions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Attach to discussion_threads
CREATE TRIGGER trg_discussion_threads_updated_at
    BEFORE UPDATE ON discussion_threads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Attach to discussion_replies
CREATE TRIGGER trg_discussion_replies_updated_at
    BEFORE UPDATE ON discussion_replies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 2. SNAPSHOT QUESTION VERSIONS on every UPDATE to questions
-- =============================================================================
CREATE OR REPLACE FUNCTION snapshot_question_version()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Only snapshot when content fields change (not just metadata like total_attempts)
    IF (
        OLD.title        IS DISTINCT FROM NEW.title        OR
        OLD.description  IS DISTINCT FROM NEW.description  OR
        OLD.constraints  IS DISTINCT FROM NEW.constraints  OR
        OLD.input_format IS DISTINCT FROM NEW.input_format OR
        OLD.output_format IS DISTINCT FROM NEW.output_format OR
        OLD.difficulty   IS DISTINCT FROM NEW.difficulty   OR
        OLD.tags         IS DISTINCT FROM NEW.tags
    ) THEN
        -- Bump version on the question
        NEW.version := OLD.version + 1;

        -- Insert snapshot of the OLD content into question_versions
        INSERT INTO question_versions (
            question_id, version, title, description, constraints,
            input_format, output_format, difficulty, tags, changed_by
        ) VALUES (
            OLD.id, OLD.version, OLD.title, OLD.description, OLD.constraints,
            OLD.input_format, OLD.output_format, OLD.difficulty, OLD.tags, NEW.created_by
        );
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION snapshot_question_version() IS
  'Before-update trigger on questions: auto-increments version and writes previous '
  'content to question_versions when any content field changes.';

CREATE TRIGGER trg_questions_version_snapshot
    BEFORE UPDATE ON questions
    FOR EACH ROW EXECUTE FUNCTION snapshot_question_version();

-- =============================================================================
-- 3. UPDATE QUESTION ANALYTICS after each submission result
-- =============================================================================
CREATE OR REPLACE FUNCTION update_question_analytics()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_session_id UUID;
    v_total_attempts INTEGER;
    v_total_solves   INTEGER;
    v_success_rate   DECIMAL(5,2);
    v_avg_exec_time  INTEGER;
    v_avg_sub_per_student DECIMAL(5,2);
BEGIN
    -- Only act when status moves from a transient state to a final state
    IF NEW.status IN ('pending', 'running') THEN
        RETURN NEW;
    END IF;

    v_session_id := NEW.session_id;

    -- -------------------------------------------------------------------------
    -- Update global analytics (session_id = NULL)
    -- -------------------------------------------------------------------------
    SELECT
        COUNT(*)::INTEGER,
        COUNT(*) FILTER (WHERE status = 'accepted')::INTEGER,
        ROUND(
            100.0 * COUNT(*) FILTER (WHERE status = 'accepted') / NULLIF(COUNT(*), 0),
            2
        ),
        ROUND(AVG(execution_time_ms) FILTER (WHERE execution_time_ms IS NOT NULL))::INTEGER,
        ROUND(
            COUNT(*)::DECIMAL / NULLIF(COUNT(DISTINCT user_id), 0),
            2
        )
    INTO
        v_total_attempts, v_total_solves, v_success_rate,
        v_avg_exec_time, v_avg_sub_per_student
    FROM submissions
    WHERE question_id = NEW.question_id
      AND status NOT IN ('pending', 'running');

    INSERT INTO question_analytics (
        question_id, session_id, total_attempts, total_solves,
        success_rate, avg_execution_time_ms, avg_submissions_per_student, updated_at
    ) VALUES (
        NEW.question_id, NULL, v_total_attempts, v_total_solves,
        COALESCE(v_success_rate, 0), v_avg_exec_time,
        COALESCE(v_avg_sub_per_student, 0), NOW()
    )
    ON CONFLICT (question_id, session_id)
        WHERE session_id IS NULL
    DO UPDATE SET
        total_attempts              = EXCLUDED.total_attempts,
        total_solves                = EXCLUDED.total_solves,
        success_rate                = EXCLUDED.success_rate,
        avg_execution_time_ms       = EXCLUDED.avg_execution_time_ms,
        avg_submissions_per_student = EXCLUDED.avg_submissions_per_student,
        updated_at                  = NOW();

    -- Also update denormalised counters on the questions row
    UPDATE questions
    SET
        total_attempts = v_total_attempts,
        total_solves   = v_total_solves
    WHERE id = NEW.question_id;

    -- -------------------------------------------------------------------------
    -- Update per-session analytics (when submission belongs to a session)
    -- -------------------------------------------------------------------------
    IF v_session_id IS NOT NULL THEN
        SELECT
            COUNT(*)::INTEGER,
            COUNT(*) FILTER (WHERE status = 'accepted')::INTEGER,
            ROUND(
                100.0 * COUNT(*) FILTER (WHERE status = 'accepted') / NULLIF(COUNT(*), 0),
                2
            ),
            ROUND(AVG(execution_time_ms) FILTER (WHERE execution_time_ms IS NOT NULL))::INTEGER,
            ROUND(
                COUNT(*)::DECIMAL / NULLIF(COUNT(DISTINCT user_id), 0),
                2
            )
        INTO
            v_total_attempts, v_total_solves, v_success_rate,
            v_avg_exec_time, v_avg_sub_per_student
        FROM submissions
        WHERE question_id  = NEW.question_id
          AND session_id   = v_session_id
          AND status NOT IN ('pending', 'running');

        INSERT INTO question_analytics (
            question_id, session_id, total_attempts, total_solves,
            success_rate, avg_execution_time_ms, avg_submissions_per_student, updated_at
        ) VALUES (
            NEW.question_id, v_session_id, v_total_attempts, v_total_solves,
            COALESCE(v_success_rate, 0), v_avg_exec_time,
            COALESCE(v_avg_sub_per_student, 0), NOW()
        )
        ON CONFLICT (question_id, session_id) DO UPDATE SET
            total_attempts              = EXCLUDED.total_attempts,
            total_solves                = EXCLUDED.total_solves,
            success_rate                = EXCLUDED.success_rate,
            avg_execution_time_ms       = EXCLUDED.avg_execution_time_ms,
            avg_submissions_per_student = EXCLUDED.avg_submissions_per_student,
            updated_at                  = NOW();
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_question_analytics() IS
  'After-update/insert trigger on submissions: recalculates global and per-session '
  'analytics in question_analytics and updates denormalised counters in questions.';

CREATE TRIGGER trg_submissions_update_analytics
    AFTER INSERT OR UPDATE OF status ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_question_analytics();

-- =============================================================================
-- 4. MARK BEST SUBMISSION per (user, question, session)
-- =============================================================================
CREATE OR REPLACE FUNCTION mark_best_submission()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_best_id UUID;
BEGIN
    -- Only proceed for finalised submissions
    IF NEW.status IN ('pending', 'running') THEN
        RETURN NEW;
    END IF;

    -- Find the best submission for this (user, question, session) combo
    -- Priority: accepted > partial > other; then by score DESC, then by submitted_at ASC (earliest wins ties)
    SELECT id INTO v_best_id
    FROM submissions
    WHERE user_id     = NEW.user_id
      AND question_id = NEW.question_id
      AND (session_id = NEW.session_id OR (session_id IS NULL AND NEW.session_id IS NULL))
      AND status NOT IN ('pending', 'running')
    ORDER BY
        CASE status
            WHEN 'accepted' THEN 0
            WHEN 'partial'  THEN 1
            ELSE 2
        END,
        score DESC,
        submitted_at ASC
    LIMIT 1;

    -- Reset all, then mark the winner
    UPDATE submissions
    SET is_best = FALSE
    WHERE user_id     = NEW.user_id
      AND question_id = NEW.question_id
      AND (session_id = NEW.session_id OR (session_id IS NULL AND NEW.session_id IS NULL));

    IF v_best_id IS NOT NULL THEN
        UPDATE submissions
        SET is_best = TRUE
        WHERE id = v_best_id;
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION mark_best_submission() IS
  'After-insert/update trigger on submissions: ensures exactly one row per '
  '(user, question, session) has is_best = TRUE.';

CREATE TRIGGER trg_submissions_mark_best
    AFTER INSERT OR UPDATE OF status ON submissions
    FOR EACH ROW EXECUTE FUNCTION mark_best_submission();

-- =============================================================================
-- 5. UPDATE LEADERBOARD after an accepted submission
-- =============================================================================
CREATE OR REPLACE FUNCTION update_leaderboard()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_session_id UUID;
    v_total_points  INTEGER;
    v_solved_count  INTEGER;
    v_accuracy      DECIMAL(5,2);
BEGIN
    -- Only update leaderboard for session-bound accepted submissions
    IF NEW.session_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.status NOT IN ('accepted', 'partial') THEN
        RETURN NEW;
    END IF;

    v_session_id := NEW.session_id;

    -- Calculate aggregate stats for this user in this session
    -- Points: 100 per accepted question (using best submissions only)
    SELECT
        COALESCE(SUM(score), 0)::INTEGER,
        COUNT(*) FILTER (WHERE status = 'accepted')::INTEGER,
        ROUND(
            100.0
            * COUNT(*) FILTER (WHERE status = 'accepted')
            / NULLIF(
                (SELECT COUNT(*) FROM submissions s2
                 WHERE s2.user_id = NEW.user_id
                   AND s2.session_id = v_session_id
                   AND s2.status NOT IN ('pending','running')),
                0
            ),
            2
        )
    INTO v_total_points, v_solved_count, v_accuracy
    FROM submissions
    WHERE user_id    = NEW.user_id
      AND session_id = v_session_id
      AND is_best    = TRUE
      AND status NOT IN ('pending', 'running');

    INSERT INTO leaderboard_entries (
        session_id, user_id, total_points, solved_count,
        accuracy, last_updated
    ) VALUES (
        v_session_id, NEW.user_id,
        COALESCE(v_total_points, 0),
        COALESCE(v_solved_count, 0),
        COALESCE(v_accuracy, 0),
        NOW()
    )
    ON CONFLICT (session_id, user_id) DO UPDATE SET
        total_points = EXCLUDED.total_points,
        solved_count = EXCLUDED.solved_count,
        accuracy     = EXCLUDED.accuracy,
        last_updated = NOW();

    -- Re-rank all entries in this session by total_points DESC, solved_count DESC
    WITH ranked AS (
        SELECT id,
               RANK() OVER (
                   PARTITION BY session_id
                   ORDER BY total_points DESC, solved_count DESC, last_updated ASC
               ) AS new_rank
        FROM leaderboard_entries
        WHERE session_id = v_session_id
    )
    UPDATE leaderboard_entries le
    SET rank = ranked.new_rank
    FROM ranked
    WHERE le.id = ranked.id;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_leaderboard() IS
  'After-insert/update trigger on submissions: refreshes leaderboard_entries for '
  'the session and recalculates all ranks within that session.';

CREATE TRIGGER trg_submissions_update_leaderboard
    AFTER INSERT OR UPDATE OF status ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_leaderboard();

-- =============================================================================
-- 6. CALCULATE_USER_ACCURACY standalone function
--    Can be called on-demand to recalculate accuracy for a specific user+session.
-- =============================================================================
CREATE OR REPLACE FUNCTION calculate_user_accuracy(
    p_user_id    UUID,
    p_session_id UUID DEFAULT NULL
)
RETURNS DECIMAL(5,2)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_accuracy DECIMAL(5,2);
BEGIN
    SELECT ROUND(
        100.0
        * COUNT(*) FILTER (WHERE status = 'accepted')
        / NULLIF(COUNT(*) FILTER (WHERE status NOT IN ('pending','running')), 0),
        2
    )
    INTO v_accuracy
    FROM submissions
    WHERE user_id = p_user_id
      AND (p_session_id IS NULL OR session_id = p_session_id);

    RETURN COALESCE(v_accuracy, 0.00);
END;
$$;

COMMENT ON FUNCTION calculate_user_accuracy(UUID, UUID) IS
  'Returns the acceptance rate (0–100) for a user globally or within a session. '
  'Usage: SELECT calculate_user_accuracy(''<user_uuid>'', ''<session_uuid>'');';

-- =============================================================================
-- 7. AWARD ACHIEVEMENTS based on cumulative solve count
--    Called after every accepted submission.
-- =============================================================================
CREATE OR REPLACE FUNCTION award_achievements_on_solve()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_global_solves  INTEGER;
    v_achievement_id UUID;
BEGIN
    -- Only process when a submission transitions to 'accepted'
    IF NEW.status <> 'accepted' THEN
        RETURN NEW;
    END IF;

    -- Use is_best to count distinct solved questions globally
    SELECT COUNT(DISTINCT question_id)::INTEGER
    INTO v_global_solves
    FROM submissions
    WHERE user_id = NEW.user_id
      AND status  = 'accepted'
      AND is_best = TRUE;

    -- first_solve
    IF v_global_solves >= 1 THEN
        SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'first_solve';
        IF FOUND THEN
            INSERT INTO user_achievements (user_id, achievement_id, session_id)
            VALUES (NEW.user_id, v_achievement_id, NULL)
            ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
        END IF;
    END IF;

    -- solve_10
    IF v_global_solves >= 10 THEN
        SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'solve_10';
        IF FOUND THEN
            INSERT INTO user_achievements (user_id, achievement_id, session_id)
            VALUES (NEW.user_id, v_achievement_id, NULL)
            ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
        END IF;
    END IF;

    -- solve_50
    IF v_global_solves >= 50 THEN
        SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'solve_50';
        IF FOUND THEN
            INSERT INTO user_achievements (user_id, achievement_id, session_id)
            VALUES (NEW.user_id, v_achievement_id, NULL)
            ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
        END IF;
    END IF;

    -- solve_100
    IF v_global_solves >= 100 THEN
        SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'solve_100';
        IF FOUND THEN
            INSERT INTO user_achievements (user_id, achievement_id, session_id)
            VALUES (NEW.user_id, v_achievement_id, NULL)
            ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
        END IF;
    END IF;

    -- perfect: all test cases passed in a single submission (score = 100)
    IF NEW.passed_test_cases = NEW.total_test_cases AND NEW.total_test_cases > 0 THEN
        SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'perfect';
        IF FOUND THEN
            INSERT INTO user_achievements (user_id, achievement_id, session_id)
            VALUES (NEW.user_id, v_achievement_id, NEW.session_id)
            ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
        END IF;
    END IF;

    -- top_10: check if user's rank in the session leaderboard is <= 10
    IF NEW.session_id IS NOT NULL THEN
        DECLARE
            v_rank INTEGER;
        BEGIN
            SELECT rank INTO v_rank
            FROM leaderboard_entries
            WHERE session_id = NEW.session_id
              AND user_id    = NEW.user_id;

            IF v_rank IS NOT NULL AND v_rank <= 10 THEN
                SELECT id INTO v_achievement_id FROM achievements WHERE slug = 'top_10';
                IF FOUND THEN
                    INSERT INTO user_achievements (user_id, achievement_id, session_id)
                    VALUES (NEW.user_id, v_achievement_id, NEW.session_id)
                    ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
                END IF;
            END IF;
        END;
    END IF;

    -- Emit notification for any newly awarded achievement
    INSERT INTO notifications (user_id, type, title, body, metadata)
    SELECT
        ua.user_id,
        'achievement_earned',
        'Achievement Unlocked: ' || a.name,
        a.description,
        jsonb_build_object(
            'achievement_slug', a.slug,
            'achievement_icon', a.icon,
            'points', a.points
        )
    FROM user_achievements ua
    JOIN achievements a ON a.id = ua.achievement_id
    WHERE ua.user_id    = NEW.user_id
      AND ua.earned_at >= NOW() - INTERVAL '5 seconds';

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION award_achievements_on_solve() IS
  'After-insert/update trigger on submissions: checks solve-count milestones '
  'and awards badges in user_achievements, then fires a notification.';

CREATE TRIGGER trg_submissions_award_achievements
    AFTER INSERT OR UPDATE OF status ON submissions
    FOR EACH ROW EXECUTE FUNCTION award_achievements_on_solve();

-- =============================================================================
-- 8. AUTO-CREATE LEADERBOARD ENTRY when a student joins a session
-- =============================================================================
CREATE OR REPLACE FUNCTION init_leaderboard_on_join()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO leaderboard_entries (session_id, user_id)
    VALUES (NEW.session_id, NEW.user_id)
    ON CONFLICT (session_id, user_id) DO NOTHING;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION init_leaderboard_on_join() IS
  'After-insert trigger on session_members: pre-creates a zero-scored '
  'leaderboard entry so the student appears in rankings immediately.';

CREATE TRIGGER trg_session_members_init_leaderboard
    AFTER INSERT ON session_members
    FOR EACH ROW EXECUTE FUNCTION init_leaderboard_on_join();

-- =============================================================================
-- 9. AUTO-NOTIFY SESSION MEMBERS when a question is published
-- =============================================================================
CREATE OR REPLACE FUNCTION notify_on_question_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Only fire when status changes TO 'published'
    IF (TG_OP = 'UPDATE' AND OLD.status = 'published') OR NEW.status <> 'published' THEN
        RETURN NEW;
    END IF;

    INSERT INTO notifications (user_id, type, title, body, metadata)
    SELECT
        sm.user_id,
        'new_question',
        'New question available!',
        'A new question has been published in your session.',
        jsonb_build_object(
            'session_id',          NEW.session_id,
            'session_question_id', NEW.id,
            'question_id',         NEW.question_id
        )
    FROM session_members sm
    WHERE sm.session_id = NEW.session_id;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION notify_on_question_publish() IS
  'After-insert/update trigger on session_questions: sends an in-app '
  'notification to every session member when a question is published.';

CREATE TRIGGER trg_sq_notify_on_publish
    AFTER INSERT OR UPDATE OF status ON session_questions
    FOR EACH ROW EXECUTE FUNCTION notify_on_question_publish();

-- =============================================================================
-- 10. STREAK CALCULATION  (updates leaderboard streak after each accepted solve)
-- =============================================================================
CREATE OR REPLACE FUNCTION update_streak()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_last_solve_date DATE;
    v_current_streak  INTEGER;
    v_today           DATE := CURRENT_DATE;
BEGIN
    IF NEW.status <> 'accepted' OR NEW.session_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Find the most recent accepted solve date before today for this user+session
    SELECT DATE(submitted_at)
    INTO v_last_solve_date
    FROM submissions
    WHERE user_id    = NEW.user_id
      AND session_id = NEW.session_id
      AND status     = 'accepted'
      AND DATE(submitted_at) < v_today
    ORDER BY submitted_at DESC
    LIMIT 1;

    -- Get current streak from leaderboard
    SELECT streak INTO v_current_streak
    FROM leaderboard_entries
    WHERE session_id = NEW.session_id AND user_id = NEW.user_id;

    v_current_streak := COALESCE(v_current_streak, 0);

    IF v_last_solve_date = v_today - 1 THEN
        -- Consecutive day: increment streak
        v_current_streak := v_current_streak + 1;
    ELSIF v_last_solve_date IS NULL OR v_last_solve_date < v_today - 1 THEN
        -- Gap in solves: reset streak to 1
        v_current_streak := 1;
    END IF;
    -- If already solved today (v_last_solve_date = today), do not change streak

    UPDATE leaderboard_entries
    SET streak = v_current_streak
    WHERE session_id = NEW.session_id AND user_id = NEW.user_id;

    -- Award streak_7 achievement
    IF v_current_streak >= 7 THEN
        INSERT INTO user_achievements (user_id, achievement_id, session_id)
        SELECT NEW.user_id, id, NEW.session_id
        FROM achievements WHERE slug = 'streak_7'
        ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
    END IF;

    -- Award streak_30 achievement
    IF v_current_streak >= 30 THEN
        INSERT INTO user_achievements (user_id, achievement_id, session_id)
        SELECT NEW.user_id, id, NEW.session_id
        FROM achievements WHERE slug = 'streak_30'
        ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

COMMENT ON FUNCTION update_streak() IS
  'After-insert/update trigger on submissions: maintains a consecutive-day '
  'solve streak counter in leaderboard_entries and awards streak badges.';

CREATE TRIGGER trg_submissions_update_streak
    AFTER INSERT OR UPDATE OF status ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_streak();
