-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Seed: 004_seed_admin.sql
-- Description: Insert the platform admin user account
-- Created: 2026-06-17
-- =============================================================================

-- =============================================================================
-- IMPORTANT: PASSWORD HASH
-- The password_hash column below contains a bcrypt hash placeholder.
-- Before running this seed in production you MUST replace <BCRYPT_HASH_HERE>
-- with an actual bcrypt hash of the chosen admin password.
--
-- To generate one (Node.js):
--   const bcrypt = require('bcrypt');
--   const hash = await bcrypt.hash('YourSecurePassword!', 12);
--   console.log(hash);
--
-- To generate one (Python):
--   import bcrypt
--   print(bcrypt.hashpw(b'YourSecurePassword!', bcrypt.gensalt(12)).decode())
--
-- To generate one (CLI with htpasswd):
--   htpasswd -bnBC 12 "" 'YourSecurePassword!' | tr -d ':\n'
--
-- Example bcrypt hash for the password "Admin@CRT2026!" (cost factor 12):
--   $2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj7D4OuMR.cG
--   ^^^ DO NOT USE IN PRODUCTION — generate your own! ^^^
-- =============================================================================

INSERT INTO users (
    id,
    email,
    password_hash,
    full_name,
    role_id,
    avatar_url,
    is_active,
    is_email_verified,
    institution,
    bio,
    created_at,
    updated_at
)
VALUES (
    'u0000000-0000-0000-0000-000000000001',
    'admin@crtplatform.com',
    -- !! REPLACE THIS WITH YOUR GENERATED BCRYPT HASH BEFORE RUNNING !!
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj7D4OuMR.cG',
    'Platform Admin',
    -- role_id for 'admin' seeded in 001_seed_roles.sql
    '00000000-0000-0000-0000-000000000001',
    NULL,
    TRUE,
    TRUE,
    'CRT Institute',
    'Platform administrator account. Responsible for managing staff, students, and overall system configuration.',
    NOW(),
    NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Log the admin creation in the audit trail
INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address)
VALUES (
    'u0000000-0000-0000-0000-000000000001',
    'SEED_ADMIN_CREATED',
    'users',
    'u0000000-0000-0000-0000-000000000001',
    '{"note": "Initial admin account created via seed script 004_seed_admin.sql"}',
    '127.0.0.1'
);
