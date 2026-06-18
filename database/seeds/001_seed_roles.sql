-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Seed: 001_seed_roles.sql
-- Description: Insert the three application roles
-- Created: 2026-06-17
-- =============================================================================

INSERT INTO roles (id, name, created_at) VALUES
    ('00000000-0000-0000-0000-000000000001', 'admin',   NOW()),
    ('00000000-0000-0000-0000-000000000002', 'staff',   NOW()),
    ('00000000-0000-0000-0000-000000000003', 'student', NOW())
ON CONFLICT (name) DO NOTHING;
