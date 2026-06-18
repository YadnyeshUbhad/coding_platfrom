-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Seed: 003_seed_categories.sql
-- Description: Insert all question taxonomy categories
-- Created: 2026-06-17
-- =============================================================================

-- NOTE: created_by is NULL because these are platform-level categories seeded
--       before any admin user account exists. They can be reassigned later.

INSERT INTO question_categories (id, name, slug, created_by, created_at) VALUES

    ('c0000000-0000-0000-0000-000000000001', 'Arrays',             'arrays',             NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000002', 'Strings',            'strings',            NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000003', 'Linked Lists',       'linked-lists',       NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000004', 'Stacks',             'stacks',             NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000005', 'Queues',             'queues',             NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000006', 'Trees',              'trees',              NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000007', 'Binary Search Tree', 'bst',                NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000008', 'Graphs',             'graphs',             NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000009', 'Dynamic Programming','dynamic-programming',NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000a', 'Greedy',             'greedy',             NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000b', 'Backtracking',       'backtracking',       NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000c', 'Recursion',          'recursion',          NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000d', 'Sorting',            'sorting',            NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000e', 'Searching',          'searching',          NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000000f', 'Bit Manipulation',   'bit-manipulation',   NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000010', 'Mathematics',        'mathematics',        NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000011', 'Number Theory',      'number-theory',      NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000012', 'Hashing',            'hashing',            NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000013', 'Sliding Window',     'sliding-window',     NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000014', 'Two Pointers',       'two-pointers',       NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000015', 'Heap',               'heap',               NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000016', 'Trie',               'trie',               NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000017', 'Segment Tree',       'segment-tree',       NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000018', 'DSU',                'dsu',                NULL, NOW()),
    ('c0000000-0000-0000-0000-000000000019', 'System Design',      'system-design',      NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000001a', 'SQL',                'sql',                NULL, NOW()),
    ('c0000000-0000-0000-0000-00000000001b', 'Miscellaneous',      'miscellaneous',      NULL, NOW())

ON CONFLICT (slug) DO NOTHING;
