-- ============================================================================
-- Campus Event Management System — Rule Verification Suite
-- Run with: mysql --force -u <user> -p < verify.sql
-- (--force ensures the script continues past intentional failure test cases.)
-- ============================================================================

USE campus_event_hub;
SET time_zone = '+00:00';

-- ----------------------------------------------------------------------------
-- TEST 1: Duplicate active registration (Rule 3)
-- ----------------------------------------------------------------------------
-- EXPECTED: FAIL (ERROR 1062: Duplicate entry on uq_registrations_active_per_event)
INSERT INTO registrations (reference, event_id, attendee_id, status)
VALUES ('R-9001', 3, 5, 'PENDING');

-- EXPECTED: SUCCEED (Attendee 15 has no active registration for Event 3)
INSERT INTO registrations (reference, event_id, attendee_id, status)
VALUES ('R-9002', 3, 15, 'APPROVED');

-- ----------------------------------------------------------------------------
-- TEST 2: Seat limit above venue capacity (Rule 4)
-- ----------------------------------------------------------------------------
-- EXPECTED: FAIL (ERROR 1644: Event seat_limit cannot exceed venue capacity)
INSERT INTO events (
  organizer_id, venue_id, category_id, title, description,
  event_date, start_time, end_time, seat_limit, registration_deadline,
  approval_required, status
) VALUES (
  2, 3, 2, 'Oversized Lab Session', 'Testing capacity guard on Innovation Lab 204 (cap 40).',
  '2026-12-28', '10:00:00', '12:00:00', 45, '2026-12-27 18:00:00', 0, 'DRAFT'
);

-- EXPECTED: SUCCEED (seat_limit 40 equals Innovation Lab 204 capacity 40)
INSERT INTO events (
  organizer_id, venue_id, category_id, title, description,
  event_date, start_time, end_time, seat_limit, registration_deadline,
  approval_required, status
) VALUES (
  2, 3, 2, 'Max Capacity Lab Session', 'Testing valid capacity equal to venue capacity 40.',
  '2026-12-28', '10:00:00', '12:00:00', 40, '2026-12-27 18:00:00', 0, 'DRAFT'
);

-- ----------------------------------------------------------------------------
-- TEST 3: Seat limit dropping below active registrations (Rule 5)
-- Event 1 currently has 5 active APPROVED registrations.
-- ----------------------------------------------------------------------------
-- EXPECTED: FAIL (ERROR 1644: seat_limit cannot drop below existing PENDING + APPROVED)
UPDATE events SET seat_limit = 4 WHERE id = 1;

-- EXPECTED: SUCCEED (Increasing seat_limit to 6 is valid within Venue 3 cap 40)
UPDATE events SET seat_limit = 6 WHERE id = 1;
-- Restore Event 1 back to 5 for remaining tests
UPDATE events SET seat_limit = 5 WHERE id = 1;

-- ----------------------------------------------------------------------------
-- TEST 4: Overlapping vs Back-to-Back PUBLISHED events (Rule 7)
-- Venue 3 on 2026-12-05 has Event 1 (10:00-12:00) and Event 2 (12:00-14:00).
-- ----------------------------------------------------------------------------
-- EXPECTED: FAIL (ERROR 1644: Venue/time clash detected with an existing PUBLISHED event)
INSERT INTO events (
  organizer_id, venue_id, category_id, title, description,
  event_date, start_time, end_time, seat_limit, registration_deadline,
  approval_required, status
) VALUES (
  2, 3, 2, 'Clashing Afternoon Workshop', 'Overlaps 12:00-14:00 slot at Venue 3.',
  '2026-12-05', '13:30:00', '15:00:00', 20, '2026-12-04 18:00:00', 0, 'PUBLISHED'
);

-- EXPECTED: SUCCEED (14:00-16:00 starts exactly when Event 2 ends at 14:00 -> back-to-back allowed)
INSERT INTO events (
  organizer_id, venue_id, category_id, title, description,
  event_date, start_time, end_time, seat_limit, registration_deadline,
  approval_required, status
) VALUES (
  2, 3, 2, 'Back-to-Back Evening Workshop', 'Starts at 14:00 immediately after 12:00-14:00.',
  '2026-12-05', '14:00:00', '16:00:00', 20, '2026-12-04 18:00:00', 0, 'PUBLISHED'
);

-- EXPECTED: SUCCEED (sp_check_venue_clash returns 1 row for 11:00-13:00 on 2026-12-05 at Venue 3)
CALL sp_check_venue_clash(3, '2026-12-05', '11:00:00', '13:00:00', NULL);

-- ----------------------------------------------------------------------------
-- TEST 5: Last-seat concurrency / double registration via sp_register_for_event (Rule 8)
-- Event 2 has seat_limit = 4 and 3 active registrations (1 seat left).
-- ----------------------------------------------------------------------------
-- EXPECTED: SUCCEED (p_result_code = 'OK', p_registration_id NOT NULL -> takes 4th/last seat)
CALL sp_register_for_event(2, 8, @res_code_1, @res_reg_1);
SELECT @res_code_1 AS first_last_seat_result, @res_reg_1 AS new_registration_id;

-- EXPECTED: RETURNS 'EVENT_FULL' (Second attendee trying for the already-taken last seat)
CALL sp_register_for_event(2, 9, @res_code_2, @res_reg_2);
SELECT @res_code_2 AS second_last_seat_result, @res_reg_2 AS should_be_null;

-- EXPECTED: RETURNS 'ALREADY_REGISTERED' (Attendee 8 trying to register twice)
CALL sp_register_for_event(2, 8, @res_code_dup, @res_reg_dup);
SELECT @res_code_dup AS duplicate_result, @res_reg_dup AS should_be_null;

-- ----------------------------------------------------------------------------
-- TEST 6: Re-registering after REJECTED vs CANCELLED (Rules 3 & 8)
-- Attendee 10 was REJECTED on Event 3; Attendee 11 was CANCELLED on Event 3.
-- ----------------------------------------------------------------------------
-- EXPECTED: RETURNS 'REJECTED_BEFORE' (Blocked after rejection)
CALL sp_register_for_event(3, 10, @res_rej, @reg_rej);
SELECT @res_rej AS rejected_rereg_proc_result, @reg_rej AS should_be_null;

-- EXPECTED: FAIL (Direct INSERT also blocked by trg_registrations_before_insert)
INSERT INTO registrations (reference, event_id, attendee_id, status)
VALUES ('R-9003', 3, 10, 'PENDING');

-- EXPECTED: SUCCEED (p_result_code = 'OK' -> Cancelled attendee 11 can re-register for Event 3)
CALL sp_register_for_event(3, 11, @res_can, @reg_can);
SELECT @res_can AS cancelled_rereg_result, @reg_can AS new_registration_id;

-- ----------------------------------------------------------------------------
-- TEST 7: Closed deadline & non-published event checks (Rule 8)
-- ----------------------------------------------------------------------------
-- EXPECTED: RETURNS 'CLOSED' (Event 4 deadline 2026-11-20 has passed)
CALL sp_register_for_event(4, 12, @res_closed, @reg_closed);
SELECT @res_closed AS closed_deadline_result;

-- EXPECTED: RETURNS 'NOT_PUBLISHED' (Event 8 is DRAFT)
CALL sp_register_for_event(8, 12, @res_draft, @reg_draft);
SELECT @res_draft AS draft_event_result;

-- ----------------------------------------------------------------------------
-- TEST 8: Status immutability & seat view (Rules 6 & 9)
-- ----------------------------------------------------------------------------
-- EXPECTED: FAIL (ERROR 1644: COMPLETED or CANCELLED events are final)
UPDATE events SET title = 'Tampered Completed Event' WHERE id = 10;

-- EXPECTED: FAIL (ERROR 1644: REJECTED registrations are final)
UPDATE registrations SET status = 'APPROVED' WHERE id = 11;

-- EXPECTED: SUCCEED (Verify v_event_seats reports 0 remaining on Event 1 & Event 2)
SELECT event_id, title, seat_limit, seats_in_use, seats_remaining
FROM v_event_seats
WHERE event_id IN (1, 2, 3)
ORDER BY event_id;