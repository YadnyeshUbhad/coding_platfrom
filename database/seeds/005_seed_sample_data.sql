-- =============================================================================
-- CRT CODING PRACTICE PLATFORM
-- Seed: 005_seed_sample_data.sql
-- Description: Sample staff, students, a session, and 3 sample questions
--              with visible + hidden test cases. Realistic development data.
-- Created: 2026-06-17
-- =============================================================================

-- =============================================================================
-- SAMPLE STAFF (2 teachers)
-- password_hash below represents bcrypt("Staff@CRT2026!") — REPLACE IN PROD
-- =============================================================================

INSERT INTO users (id, email, password_hash, full_name, role_id, institution, bio, is_active, is_email_verified)
VALUES
    (
        'u0000000-0000-0000-0000-000000000002',
        'priya.sharma@crtplatform.com',
        '$2b$12$abc1ExampleHashForStaff1AAAAAAAAAAAAAAAAAAAACeG',
        'Priya Sharma',
        '00000000-0000-0000-0000-000000000002',   -- staff role
        'IIT Bombay',
        'Senior instructor specialising in Data Structures and Algorithms. 8 years of teaching experience.',
        TRUE,
        TRUE
    ),
    (
        'u0000000-0000-0000-0000-000000000003',
        'rahul.verma@crtplatform.com',
        '$2b$12$abc2ExampleHashForStaff2AAAAAAAAAAAAAAAAAAAACeG',
        'Rahul Verma',
        '00000000-0000-0000-0000-000000000002',   -- staff role
        'NIT Trichy',
        'Competitive programmer with 5 years of campus recruitment training experience.',
        TRUE,
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- SAMPLE STUDENTS (5 students)
-- password_hash below represents bcrypt("Student@CRT2026!") — REPLACE IN PROD
-- =============================================================================

INSERT INTO users (id, email, password_hash, full_name, role_id, institution, bio, is_active, is_email_verified)
VALUES
    (
        'u0000000-0000-0000-0000-000000000010',
        'arjun.nair@student.crtplatform.com',
        '$2b$12$abc3ExampleHashForStudent1AAAAAAAAAAAAAAAAAAACeG',
        'Arjun Nair',
        '00000000-0000-0000-0000-000000000003',   -- student role
        'VIT Vellore',
        'Final year CSE student, passionate about competitive programming.',
        TRUE,
        TRUE
    ),
    (
        'u0000000-0000-0000-0000-000000000011',
        'sneha.patel@student.crtplatform.com',
        '$2b$12$abc4ExampleHashForStudent2AAAAAAAAAAAAAAAAAAACeG',
        'Sneha Patel',
        '00000000-0000-0000-0000-000000000003',
        'BITS Pilani',
        'Interested in backend development and algorithms.',
        TRUE,
        TRUE
    ),
    (
        'u0000000-0000-0000-0000-000000000012',
        'karan.mehta@student.crtplatform.com',
        '$2b$12$abc5ExampleHashForStudent3AAAAAAAAAAAAAAAAAAACeG',
        'Karan Mehta',
        '00000000-0000-0000-0000-000000000003',
        'SRM University',
        'Loves solving graph problems and learning new paradigms.',
        TRUE,
        TRUE
    ),
    (
        'u0000000-0000-0000-0000-000000000013',
        'divya.krishnan@student.crtplatform.com',
        '$2b$12$abc6ExampleHashForStudent4AAAAAAAAAAAAAAAAAAACeG',
        'Divya Krishnan',
        '00000000-0000-0000-0000-000000000003',
        'Anna University',
        'Aspiring full-stack developer preparing for MAANG interviews.',
        TRUE,
        FALSE
    ),
    (
        'u0000000-0000-0000-0000-000000000014',
        'rohan.das@student.crtplatform.com',
        '$2b$12$abc7ExampleHashForStudent5AAAAAAAAAAAAAAAAAAACeG',
        'Rohan Das',
        '00000000-0000-0000-0000-000000000003',
        'Jadavpur University',
        'Mathematics enthusiast with a focus on dynamic programming.',
        TRUE,
        TRUE
    )
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- SAMPLE SESSION
-- =============================================================================

INSERT INTO sessions (
    id, staff_id, title, description, join_code,
    status, submission_mode, max_students,
    starts_at, ends_at, is_public
)
VALUES (
    's0000000-0000-0000-0000-000000000001',
    'u0000000-0000-0000-0000-000000000002',  -- Priya Sharma
    'CRT Batch 2026 — DSA Fundamentals',
    'Comprehensive Data Structures & Algorithms practice session for campus recruitment training. '
    'Covers arrays, strings, linked lists, trees, and graphs.',
    'CRT-2026-DSA',
    'active',
    'strict',
    60,
    NOW(),
    NOW() + INTERVAL '90 days',
    FALSE
)
ON CONFLICT (join_code) DO NOTHING;

-- =============================================================================
-- ENROL STUDENTS IN THE SESSION
-- =============================================================================

INSERT INTO session_members (session_id, user_id)
VALUES
    ('s0000000-0000-0000-0000-000000000001', 'u0000000-0000-0000-0000-000000000010'),
    ('s0000000-0000-0000-0000-000000000001', 'u0000000-0000-0000-0000-000000000011'),
    ('s0000000-0000-0000-0000-000000000001', 'u0000000-0000-0000-0000-000000000012'),
    ('s0000000-0000-0000-0000-000000000001', 'u0000000-0000-0000-0000-000000000013'),
    ('s0000000-0000-0000-0000-000000000001', 'u0000000-0000-0000-0000-000000000014')
ON CONFLICT (session_id, user_id) DO NOTHING;

-- =============================================================================
-- QUESTION 1: Two Sum  (Easy | Arrays | Hashing)
-- =============================================================================

INSERT INTO questions (
    id, created_by, title, slug, description, constraints,
    input_format, output_format, difficulty, category_id, tags,
    time_limit_ms, memory_limit_mb, status, approval_status,
    approved_by, approved_at, is_shared
)
VALUES (
    'q0000000-0000-0000-0000-000000000001',
    'u0000000-0000-0000-0000-000000000002',   -- Priya Sharma
    'Two Sum',
    'two-sum',
    E'Given an array of integers **nums** and an integer **target**, return the indices of the two numbers such that they add up to **target**.\n\n'
    'You may assume that each input would have **exactly one solution**, and you may not use the same element twice.\n\n'
    'You can return the answer in any order.',
    E'- 2 ≤ nums.length ≤ 10^4\n'
    '- -10^9 ≤ nums[i] ≤ 10^9\n'
    '- -10^9 ≤ target ≤ 10^9\n'
    '- Only one valid answer exists.',
    E'- First line: integer n (size of array), integer target\n'
    '- Second line: n space-separated integers representing nums',
    E'A single line with two space-separated integers representing the 0-indexed positions of the two numbers.',
    'easy',
    'c0000000-0000-0000-0000-000000000001',   -- Arrays
    ARRAY['array', 'hashing', 'two-pointers'],
    2000,
    256,
    'approved',
    'approved',
    'u0000000-0000-0000-0000-000000000001',   -- admin approved
    NOW() - INTERVAL '5 days',
    TRUE
),
-- =============================================================================
-- QUESTION 2: Reverse a Linked List  (Easy | Linked Lists)
-- =============================================================================
(
    'q0000000-0000-0000-0000-000000000002',
    'u0000000-0000-0000-0000-000000000002',
    'Reverse a Linked List',
    'reverse-linked-list',
    E'Given the **head** of a singly linked list, reverse the list and return the reversed list.\n\n'
    'Input is provided as a space-separated sequence of node values. '
    'Output should be the reversed sequence of node values.',
    E'- 0 ≤ number of nodes ≤ 5000\n'
    '- -5000 ≤ Node.val ≤ 5000',
    E'- A single line of space-separated integers representing the linked list from head to tail.\n'
    '- A line containing "null" or "-1" means an empty list.',
    E'A single line of space-separated integers representing the reversed list. '
    'Print "null" for an empty list.',
    'easy',
    'c0000000-0000-0000-0000-000000000003',   -- Linked Lists
    ARRAY['linked-list', 'recursion', 'iterative'],
    2000,
    256,
    'approved',
    'approved',
    'u0000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '4 days',
    TRUE
),
-- =============================================================================
-- QUESTION 3: Longest Substring Without Repeating Characters  (Medium | Sliding Window)
-- =============================================================================
(
    'q0000000-0000-0000-0000-000000000003',
    'u0000000-0000-0000-0000-000000000003',   -- Rahul Verma
    'Longest Substring Without Repeating Characters',
    'longest-substring-without-repeating-characters',
    E'Given a string **s**, find the length of the **longest substring** without repeating characters.\n\n'
    'A **substring** is a contiguous non-empty sequence of characters within a string.',
    E'- 0 ≤ s.length ≤ 5 × 10^4\n'
    '- s consists of English letters, digits, symbols, and spaces.',
    E'A single line containing the string s. If s is empty, it will be represented as an empty line.',
    E'A single integer — the length of the longest substring without repeating characters.',
    'medium',
    'c0000000-0000-0000-0000-000000000013',   -- Sliding Window
    ARRAY['string', 'sliding-window', 'hashing', 'two-pointers'],
    2000,
    256,
    'approved',
    'approved',
    'u0000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '3 days',
    TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- VISIBLE TEST CASES — Question 1: Two Sum (max 3)
-- =============================================================================

INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index)
VALUES
    (
        'q0000000-0000-0000-0000-000000000001',
        '4 9
2 7 11 15',
        '0 1',
        'nums[0] + nums[1] = 2 + 7 = 9 = target. Return [0, 1].',
        0
    ),
    (
        'q0000000-0000-0000-0000-000000000001',
        '3 6
3 2 4',
        '1 2',
        'nums[1] + nums[2] = 2 + 4 = 6 = target. Return [1, 2].',
        1
    ),
    (
        'q0000000-0000-0000-0000-000000000001',
        '2 6
3 3',
        '0 1',
        'nums[0] + nums[1] = 3 + 3 = 6 = target. Return [0, 1].',
        2
    );

-- =============================================================================
-- HIDDEN TEST CASES — Question 1: Two Sum (17 cases)
-- =============================================================================

INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index)
VALUES
    ('q0000000-0000-0000-0000-000000000001', '5 10'  || E'\n' || '1 2 3 7 8',           '2 4',    0),
    ('q0000000-0000-0000-0000-000000000001', '6 0'   || E'\n' || '-3 0 3 5 -2 2',       '0 2',    1),
    ('q0000000-0000-0000-0000-000000000001', '2 -1'  || E'\n' || '-3 2',                '0 1',    2),
    ('q0000000-0000-0000-0000-000000000001', '3 100' || E'\n' || '50 50 1',             '0 1',    3),
    ('q0000000-0000-0000-0000-000000000001', '4 5'   || E'\n' || '1 2 3 4',             '1 2',    4),
    ('q0000000-0000-0000-0000-000000000001', '5 7'   || E'\n' || '0 4 3 1 7',           '1 2',    5),
    ('q0000000-0000-0000-0000-000000000001', '3 -4'  || E'\n' || '-1 -3 -2',            '1 2',    6),
    ('q0000000-0000-0000-0000-000000000001', '6 1000000000' || E'\n' || '500000000 500000000 1 2 3 4', '0 1', 7),
    ('q0000000-0000-0000-0000-000000000001', '4 0'   || E'\n' || '-1000000000 1000000000 3 4', '0 1', 8),
    ('q0000000-0000-0000-0000-000000000001', '5 11'  || E'\n' || '2 7 11 15 1',         '0 1',    9),
    ('q0000000-0000-0000-0000-000000000001', '4 8'   || E'\n' || '1 5 3 5',             '1 3',   10),
    ('q0000000-0000-0000-0000-000000000001', '3 -6'  || E'\n' || '-3 0 -3',             '0 2',   11),
    ('q0000000-0000-0000-0000-000000000001', '7 15'  || E'\n' || '2 4 6 8 10 12 5',     '2 4',   12),
    ('q0000000-0000-0000-0000-000000000001', '4 3'   || E'\n' || '0 1 2 3',             '1 2',   13),
    ('q0000000-0000-0000-0000-000000000001', '5 20'  || E'\n' || '10 9 11 8 10',        '0 4',   14),
    ('q0000000-0000-0000-0000-000000000001', '3 2'   || E'\n' || '1 1 0',               '0 1',   15),
    ('q0000000-0000-0000-0000-000000000001', '6 9'   || E'\n' || '5 3 1 4 6 2',        '1 3',   16);

-- =============================================================================
-- VISIBLE TEST CASES — Question 2: Reverse Linked List (max 3)
-- =============================================================================

INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index)
VALUES
    (
        'q0000000-0000-0000-0000-000000000002',
        '1 2 3 4 5',
        '5 4 3 2 1',
        'The linked list 1→2→3→4→5 reversed becomes 5→4→3→2→1.',
        0
    ),
    (
        'q0000000-0000-0000-0000-000000000002',
        '1 2',
        '2 1',
        'The linked list 1→2 reversed becomes 2→1.',
        1
    ),
    (
        'q0000000-0000-0000-0000-000000000002',
        '1',
        '1',
        'A single-node list reversed is itself.',
        2
    );

-- =============================================================================
-- HIDDEN TEST CASES — Question 2: Reverse Linked List (17 cases)
-- =============================================================================

INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index)
VALUES
    ('q0000000-0000-0000-0000-000000000002', 'null',                         'null',                         0),
    ('q0000000-0000-0000-0000-000000000002', '10 20 30',                     '30 20 10',                     1),
    ('q0000000-0000-0000-0000-000000000002', '5 4 3 2 1',                    '1 2 3 4 5',                    2),
    ('q0000000-0000-0000-0000-000000000002', '100 200 300 400 500',           '500 400 300 200 100',          3),
    ('q0000000-0000-0000-0000-000000000002', '-1 -2 -3',                     '-3 -2 -1',                     4),
    ('q0000000-0000-0000-0000-000000000002', '0 0 0 0',                      '0 0 0 0',                      5),
    ('q0000000-0000-0000-0000-000000000002', '7 14 21 28 35 42 49',          '49 42 35 28 21 14 7',          6),
    ('q0000000-0000-0000-0000-000000000002', '1000 2000',                    '2000 1000',                    7),
    ('q0000000-0000-0000-0000-000000000002', '9 8 7 6 5 4 3 2 1',           '1 2 3 4 5 6 7 8 9',            8),
    ('q0000000-0000-0000-0000-000000000002', '-5000 5000',                   '5000 -5000',                   9),
    ('q0000000-0000-0000-0000-000000000002', '1 1 1 1 1',                    '1 1 1 1 1',                   10),
    ('q0000000-0000-0000-0000-000000000002', '3 1 4 1 5 9 2 6',             '6 2 9 5 1 4 1 3',              11),
    ('q0000000-0000-0000-0000-000000000002', '42',                           '42',                           12),
    ('q0000000-0000-0000-0000-000000000002', '2 3',                          '3 2',                          13),
    ('q0000000-0000-0000-0000-000000000002', '11 22 33 44 55 66',            '66 55 44 33 22 11',            14),
    ('q0000000-0000-0000-0000-000000000002', '-100 0 100',                   '100 0 -100',                   15),
    ('q0000000-0000-0000-0000-000000000002', '1 3 2 4 6 5 7',               '7 5 6 4 2 3 1',                16);

-- =============================================================================
-- VISIBLE TEST CASES — Question 3: Longest Substring (max 3)
-- =============================================================================

INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index)
VALUES
    (
        'q0000000-0000-0000-0000-000000000003',
        'abcabcbb',
        '3',
        'The answer is "abc", with the length of 3.',
        0
    ),
    (
        'q0000000-0000-0000-0000-000000000003',
        'bbbbb',
        '1',
        'The answer is "b", with the length of 1.',
        1
    ),
    (
        'q0000000-0000-0000-0000-000000000003',
        'pwwkew',
        '3',
        'The answer is "wke", with the length of 3. "pwke" is a subsequence, not a substring.',
        2
    );

-- =============================================================================
-- HIDDEN TEST CASES — Question 3: Longest Substring (17 cases)
-- =============================================================================

INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index)
VALUES
    ('q0000000-0000-0000-0000-000000000003', '',                       '0',   0),
    ('q0000000-0000-0000-0000-000000000003', ' ',                      '1',   1),
    ('q0000000-0000-0000-0000-000000000003', 'au',                     '2',   2),
    ('q0000000-0000-0000-0000-000000000003', 'dvdf',                   '3',   3),
    ('q0000000-0000-0000-0000-000000000003', 'abba',                   '2',   4),
    ('q0000000-0000-0000-0000-000000000003', 'tmmzuxt',                '5',   5),
    ('q0000000-0000-0000-0000-000000000003', 'aab',                    '2',   6),
    ('q0000000-0000-0000-0000-000000000003', 'abcdefghij',             '10',  7),
    ('q0000000-0000-0000-0000-000000000003', 'aaaaaaaaaa',             '1',   8),
    ('q0000000-0000-0000-0000-000000000003', 'abcbda',                 '4',   9),
    ('q0000000-0000-0000-0000-000000000003', 'ohomm',                  '3',  10),
    ('q0000000-0000-0000-0000-000000000003', '!@#$%^&*()',              '10', 11),
    ('q0000000-0000-0000-0000-000000000003', 'abcdeabcde',             '5',  12),
    ('q0000000-0000-0000-0000-000000000003', 'abrkaabrcajkl',          '7',  13),
    ('q0000000-0000-0000-0000-000000000003', 'anviaj',                 '5',  14),
    ('q0000000-0000-0000-0000-000000000003', 'ckilbkd',                '5',  15),
    ('q0000000-0000-0000-0000-000000000003', 'abcdefggfedcba',         '7',  16);

-- =============================================================================
-- PUBLISH QUESTIONS INTO THE SESSION
-- =============================================================================

INSERT INTO session_questions (
    id, session_id, question_id, published_by,
    status, published_at, order_index
)
VALUES
    (
        'sq000000-0000-0000-0000-000000000001',
        's0000000-0000-0000-0000-000000000001',
        'q0000000-0000-0000-0000-000000000001',
        'u0000000-0000-0000-0000-000000000002',   -- Priya
        'published',
        NOW() - INTERVAL '2 days',
        0
    ),
    (
        'sq000000-0000-0000-0000-000000000002',
        's0000000-0000-0000-0000-000000000001',
        'q0000000-0000-0000-0000-000000000002',
        'u0000000-0000-0000-0000-000000000002',
        'published',
        NOW() - INTERVAL '1 day',
        1
    ),
    (
        'sq000000-0000-0000-0000-000000000003',
        's0000000-0000-0000-0000-000000000001',
        'q0000000-0000-0000-0000-000000000003',
        'u0000000-0000-0000-0000-000000000003',   -- Rahul
        'published',
        NOW(),
        2
    )
ON CONFLICT (session_id, question_id) DO NOTHING;

-- =============================================================================
-- SAMPLE SUBMISSIONS (Arjun solves Q1 and Q2; Sneha attempts Q1; Karan solves Q3)
-- =============================================================================

INSERT INTO submissions (
    id, user_id, question_id, session_id, session_question_id,
    language, code, status, score,
    total_test_cases, passed_test_cases,
    execution_time_ms, memory_used_kb, is_best, submitted_at
)
VALUES
    -- Arjun's accepted submission for Two Sum (Python)
    (
        'sub00000-0000-0000-0000-000000000001',
        'u0000000-0000-0000-0000-000000000010',
        'q0000000-0000-0000-0000-000000000001',
        's0000000-0000-0000-0000-000000000001',
        'sq000000-0000-0000-0000-000000000001',
        'python',
E'def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i

import sys
input_data = sys.stdin.read().split()
idx = 0
n, target = int(input_data[idx]), int(input_data[idx+1])
idx += 2
nums = [int(input_data[idx+j]) for j in range(n)]
result = two_sum(nums, target)
print(result[0], result[1])',
        'accepted',
        100,
        20,
        20,
        87,
        14200,
        TRUE,
        NOW() - INTERVAL '1 day 3 hours'
    ),
    -- Arjun's accepted submission for Reverse Linked List (Python)
    (
        'sub00000-0000-0000-0000-000000000002',
        'u0000000-0000-0000-0000-000000000010',
        'q0000000-0000-0000-0000-000000000002',
        's0000000-0000-0000-0000-000000000001',
        'sq000000-0000-0000-0000-000000000002',
        'python',
E'import sys

data = sys.stdin.read().strip()
if data == "null" or data == "-1" or not data:
    print("null")
else:
    nums = list(map(int, data.split()))
    print(*nums[::-1])',
        'accepted',
        100,
        20,
        20,
        62,
        12800,
        TRUE,
        NOW() - INTERVAL '22 hours'
    ),
    -- Sneha's wrong answer attempt on Two Sum (C++)
    (
        'sub00000-0000-0000-0000-000000000003',
        'u0000000-0000-0000-0000-000000000011',
        'q0000000-0000-0000-0000-000000000001',
        's0000000-0000-0000-0000-000000000001',
        'sq000000-0000-0000-0000-000000000001',
        'cpp',
E'#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, target;
    cin >> n >> target;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Brute force O(n^2) — wrong answer on some cases
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {   // bug: should be j = i+1
            if (nums[i] + nums[j] == target) {
                cout << i << " " << j << endl;
                return 0;
            }
        }
    }
    return 0;
}',
        'wrong_answer',
        35,
        20,
        7,
        54,
        6400,
        FALSE,
        NOW() - INTERVAL '20 hours'
    ),
    -- Sneha's accepted submission on Two Sum (fixed)
    (
        'sub00000-0000-0000-0000-000000000004',
        'u0000000-0000-0000-0000-000000000011',
        'q0000000-0000-0000-0000-000000000001',
        's0000000-0000-0000-0000-000000000001',
        'sq000000-0000-0000-0000-000000000001',
        'cpp',
E'#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, target;
    cin >> n >> target;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    unordered_map<int,int> seen;
    for (int i = 0; i < n; i++) {
        int comp = target - nums[i];
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << endl;
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}',
        'accepted',
        100,
        20,
        20,
        48,
        7200,
        TRUE,
        NOW() - INTERVAL '18 hours'
    ),
    -- Karan's accepted submission on Longest Substring (Java)
    (
        'sub00000-0000-0000-0000-000000000005',
        'u0000000-0000-0000-0000-000000000012',
        'q0000000-0000-0000-0000-000000000003',
        's0000000-0000-0000-0000-000000000001',
        'sq000000-0000-0000-0000-000000000003',
        'java',
E'import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNextLine() ? sc.nextLine() : "";
        Map<Character, Integer> map = new HashMap<>();
        int maxLen = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (map.containsKey(c) && map.get(c) >= left) {
                left = map.get(c) + 1;
            }
            map.put(c, right);
            maxLen = Math.max(maxLen, right - left + 1);
        }
        System.out.println(maxLen);
    }
}',
        'accepted',
        100,
        20,
        20,
        195,
        24600,
        TRUE,
        NOW() - INTERVAL '2 hours'
    )
ON CONFLICT DO NOTHING;

-- =============================================================================
-- SAMPLE SOLUTION (editorial for Two Sum)
-- =============================================================================

INSERT INTO solutions (
    id, question_id, session_question_id, published_by,
    explanation, approach, time_complexity, space_complexity,
    is_published, published_at
)
VALUES (
    'sol00000-0000-0000-0000-000000000001',
    'q0000000-0000-0000-0000-000000000001',
    'sq000000-0000-0000-0000-000000000001',
    'u0000000-0000-0000-0000-000000000002',
    E'The naive approach uses two nested loops (O(n²)) to check every pair. '
    'The optimal approach uses a hash map to store each element we have seen and its index. '
    'For each element num at index i, we check whether (target - num) already exists in the map. '
    'If it does, we have our answer. Otherwise, we store num → i in the map and continue.',
    E'Hash Map (One Pass):\n'
    '1. Create an empty hash map.\n'
    '2. Iterate through the array with index i.\n'
    '3. Compute complement = target - nums[i].\n'
    '4. If complement exists in the map, return [map[complement], i].\n'
    '5. Otherwise, store map[nums[i]] = i and continue.',
    'O(n)',
    'O(n)',
    FALSE,
    NULL
);

INSERT INTO solution_codes (solution_id, language, code)
VALUES
    (
        'sol00000-0000-0000-0000-000000000001',
        'python',
E'def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i

import sys
data = sys.stdin.read().split()
n, target = int(data[0]), int(data[1])
nums = list(map(int, data[2:2+n]))
ans = two_sum(nums, target)
print(ans[0], ans[1])'
    ),
    (
        'sol00000-0000-0000-0000-000000000001',
        'cpp',
E'#include <bits/stdc++.h>
using namespace std;
int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n, target;
    cin >> n >> target;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    unordered_map<int,int> seen;
    for (int i = 0; i < n; i++) {
        int comp = target - nums[i];
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << "\n";
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}'
    ),
    (
        'sol00000-0000-0000-0000-000000000001',
        'java',
E'import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        Map<Integer,Integer> seen = new HashMap<>();
        for (int i = 0; i < n; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums[i], i);
        }
    }
}'
    );

-- =============================================================================
-- SAMPLE DISCUSSION THREAD
-- =============================================================================

INSERT INTO discussion_threads (
    id, question_id, session_id, user_id,
    title, body, is_pinned, upvotes
)
VALUES (
    'dt000000-0000-0000-0000-000000000001',
    'q0000000-0000-0000-0000-000000000001',
    's0000000-0000-0000-0000-000000000001',
    'u0000000-0000-0000-0000-000000000010',   -- Arjun
    'Why does the brute force O(n²) approach get Wrong Answer?',
    E'I initially tried the brute force approach with two nested loops, '
    'but I was getting wrong answers on some hidden test cases. '
    'I realised the inner loop starting from `i` instead of `i+1` was using the same element twice. '
    'After fixing that, it passed the visible cases but TLE on large inputs. '
    'Switching to the hash map approach got me AC. Anyone else face this?',
    FALSE,
    3
);

INSERT INTO discussion_replies (
    id, thread_id, user_id, body, is_correct_answer, upvotes
)
VALUES (
    'dr000000-0000-0000-0000-000000000001',
    'dt000000-0000-0000-0000-000000000001',
    'u0000000-0000-0000-0000-000000000011',   -- Sneha
    E'Yes! I faced the exact same bug. The constraint is 0 ≤ nums.length ≤ 10^4, '
    'so O(n²) gives 10^8 operations in the worst case — well over the 2-second time limit. '
    'The hash map approach reduces it to O(n) time and O(n) space, which is optimal.',
    TRUE,
    5
);

-- =============================================================================
-- SAMPLE AUDIT LOG ENTRIES
-- =============================================================================

INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address)
VALUES
    (
        'u0000000-0000-0000-0000-000000000002',
        'SESSION_CREATED',
        'sessions',
        's0000000-0000-0000-0000-000000000001',
        '{"title": "CRT Batch 2026 — DSA Fundamentals", "join_code": "CRT-2026-DSA"}',
        '192.168.1.100'
    ),
    (
        'u0000000-0000-0000-0000-000000000002',
        'QUESTION_PUBLISHED',
        'session_questions',
        'sq000000-0000-0000-0000-000000000001',
        '{"question_id": "q0000000-0000-0000-0000-000000000001", "session_id": "s0000000-0000-0000-0000-000000000001"}',
        '192.168.1.100'
    ),
    (
        'u0000000-0000-0000-0000-000000000010',
        'SUBMISSION_CREATED',
        'submissions',
        'sub00000-0000-0000-0000-000000000001',
        '{"question_slug": "two-sum", "language": "python", "status": "accepted"}',
        '10.0.0.42'
    );
