-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Seed: 002_seed_achievements.sql
-- Description: Insert all achievement badge definitions
-- Created: 2026-06-17
-- =============================================================================

INSERT INTO achievements (id, slug, name, description, icon, points, created_at) VALUES

    (
        'a0000000-0000-0000-0000-000000000001',
        'first_solve',
        'First Solve',
        'Solved your very first problem. Every expert was once a beginner!',
        'trophy',
        10,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000002',
        'solve_10',
        '10 Solves',
        'Solved 10 problems. You are building momentum!',
        'star',
        25,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000003',
        'solve_50',
        '50 Solves',
        'Solved 50 problems. You are officially a problem-solving enthusiast!',
        'zap',
        75,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000004',
        'solve_100',
        '100 Solves',
        'Solved 100 problems. A century of victories — you are legendary!',
        'crown',
        150,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000005',
        'streak_7',
        '7 Day Streak',
        'Solved problems on 7 consecutive days. Consistency is the key to mastery!',
        'flame',
        50,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000006',
        'streak_30',
        '30 Day Streak',
        'Solved problems every day for 30 consecutive days. Unbreakable dedication!',
        'fire',
        200,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000007',
        'top_10',
        'Top 10 Rank',
        'Reached the top 10 on a session leaderboard. You are among the elite!',
        'medal',
        100,
        NOW()
    ),

    (
        'a0000000-0000-0000-0000-000000000008',
        'perfect',
        'Perfect Submission',
        'Passed every single test case on the first accepted submission. Flawless!',
        'check-circle',
        50,
        NOW()
    )

ON CONFLICT (slug) DO NOTHING;
