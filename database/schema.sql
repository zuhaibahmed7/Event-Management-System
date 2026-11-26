-- ============================================================================
-- Campus Event Management System — MySQL 8.0+ Schema
-- All DATETIME values are stored in UTC.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

DROP DATABASE IF EXISTS campus_event_hub;
CREATE DATABASE campus_event_hub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_event_hub;

-- ----------------------------------------------------------------------------
-- 1. USERS
-- ----------------------------------------------------------------------------
CREATE TABLE users (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name               VARCHAR(120) NOT NULL,
  email              VARCHAR(255) NOT NULL,
  password_hash      VARCHAR(255) NOT NULL,
  role               ENUM('ATTENDEE', 'ORGANIZER', 'ADMIN') NOT NULL DEFAULT 'ATTENDEE',
  status             ENUM('ACTIVE', 'PENDING_APPROVAL', 'DEACTIVATED') NOT NULL DEFAULT 'ACTIVE',
  organization       VARCHAR(150) NOT NULL DEFAULT '',
  failed_login_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until       DATETIME NULL,
  created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_status (role, status),
  CONSTRAINT chk_users_name_nonempty CHECK (CHAR_LENGTH(TRIM(name)) >= 2),
  CONSTRAINT chk_users_org_organizer CHECK (role <> 'ORGANIZER' OR CHAR_LENGTH(TRIM(organization)) > 0),
  CONSTRAINT chk_users_pending_only_org CHECK (status <> 'PENDING_APPROVAL' OR role = 'ORGANIZER')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. VENUES
-- ----------------------------------------------------------------------------
CREATE TABLE venues (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(120) NOT NULL,
  location   VARCHAR(200) NOT NULL,
  capacity   INT UNSIGNED NOT NULL,
  status     ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_venues_name (name),
  KEY idx_venues_status (status),
  CONSTRAINT chk_venues_capacity_positive CHECK (capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. CATEGORIES
-- ----------------------------------------------------------------------------
CREATE TABLE categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(80) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  status      ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  KEY idx_categories_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. EVENTS
-- ----------------------------------------------------------------------------
CREATE TABLE events (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  organizer_id          INT UNSIGNED NOT NULL,
  venue_id              INT UNSIGNED NOT NULL,
  category_id           INT UNSIGNED NOT NULL,
  title                 VARCHAR(200) NOT NULL,
  description           TEXT NOT NULL,
  cover_image           VARCHAR(500) NULL,
  event_date            DATE NOT NULL,
  start_time            TIME NOT NULL,
  end_time              TIME NOT NULL,
  seat_limit            INT UNSIGNED NOT NULL,
  registration_deadline DATETIME NOT NULL,
  approval_required     TINYINT(1) NOT NULL DEFAULT 0,
  status                ENUM('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT',
  cancel_reason         VARCHAR(500) NULL,
  created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_events_date (event_date, start_time),
  KEY idx_events_venue_date_status (venue_id, event_date, status),
  KEY idx_events_category (category_id),
  KEY idx_events_organizer (organizer_id),
  KEY idx_events_status_date (status, event_date),
  CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_events_venue FOREIGN KEY (venue_id) REFERENCES venues (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_events_category FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_events_seat_limit_positive CHECK (seat_limit > 0),
  CONSTRAINT chk_events_time_order CHECK (end_time > start_time),
  CONSTRAINT chk_events_approval_flag CHECK (approval_required IN (0, 1)),
  CONSTRAINT chk_events_cancel_reason CHECK (
    status <> 'CANCELLED' OR (cancel_reason IS NOT NULL AND CHAR_LENGTH(TRIM(cancel_reason)) > 0)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. REGISTRATIONS
-- Generated column active_key is 1 ONLY when status is PENDING or APPROVED,
-- and NULL otherwise. Because MySQL UNIQUE indexes allow multiple NULLs,
-- (event_id, attendee_id, active_key) permits a new registration after
-- CANCELLED, while triggers + sp_register_for_event block re-registration
-- after REJECTED.
-- ----------------------------------------------------------------------------
CREATE TABLE registrations (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reference       VARCHAR(24) NOT NULL,
  event_id        INT UNSIGNED NOT NULL,
  attendee_id     INT UNSIGNED NOT NULL,
  status          ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
  active_key      TINYINT UNSIGNED GENERATED ALWAYS AS (
                    CASE WHEN status IN ('PENDING', 'APPROVED') THEN 1 ELSE NULL END
                  ) STORED,
  decision_reason VARCHAR(500) NULL,
  attendance      ENUM('NOT_MARKED', 'PRESENT', 'ABSENT') NOT NULL DEFAULT 'NOT_MARKED',
  registered_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_at      DATETIME NULL,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_registrations_reference (reference),
  UNIQUE KEY uq_registrations_active_per_event (event_id, attendee_id, active_key),
  KEY idx_registrations_event_status (event_id, status),
  KEY idx_registrations_attendee (attendee_id, registered_at),
  CONSTRAINT fk_registrations_event FOREIGN KEY (event_id) REFERENCES events (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_registrations_attendee FOREIGN KEY (attendee_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_registrations_reject_reason CHECK (
    status <> 'REJECTED' OR (decision_reason IS NOT NULL AND CHAR_LENGTH(TRIM(decision_reason)) > 0)
  ),
  CONSTRAINT chk_registrations_attendance_approved CHECK (
    attendance = 'NOT_MARKED' OR status = 'APPROVED'
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE notifications (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  recipient_id     INT UNSIGNED NOT NULL,
  type             ENUM(
                     'REGISTRATION_SUBMITTED',
                     'REGISTRATION_APPROVED',
                     'REGISTRATION_REJECTED',
                     'REGISTRATION_CANCELLED',
                     'EVENT_CANCELLED',
                     'EVENT_UPDATED',
                     'ORGANIZER_APPROVAL',
                     'SYSTEM_ALERT'
                   ) NOT NULL,
  message          VARCHAR(1000) NOT NULL,
  related_event_id INT UNSIGNED NULL,
  is_read          TINYINT(1) NOT NULL DEFAULT 0,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_recipient_feed (recipient_id, is_read, created_at),
  CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_notifications_event FOREIGN KEY (related_event_id) REFERENCES events (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_notifications_is_read CHECK (is_read IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOG (Append-only)
-- ----------------------------------------------------------------------------
CREATE TABLE audit_log (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id    INT UNSIGNED NOT NULL,
  action      VARCHAR(100) NOT NULL,
  target_type ENUM('USER', 'EVENT', 'VENUE', 'CATEGORY', 'REGISTRATION') NOT NULL,
  target_id   INT UNSIGNED NOT NULL,
  details     TEXT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_admin (admin_id, created_at),
  KEY idx_audit_target (target_type, target_id, created_at),
  CONSTRAINT fk_audit_log_admin FOREIGN KEY (admin_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. PASSWORD RESET TOKENS (Supporting)
-- ----------------------------------------------------------------------------
CREATE TABLE password_reset_tokens (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_prt_token_hash (token_hash),
  KEY idx_prt_user_expires (user_id, expires_at),
  CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. LOGIN ATTEMPTS (Supporting)
-- ----------------------------------------------------------------------------
CREATE TABLE login_attempts (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED NULL,
  email_attempted VARCHAR(255) NOT NULL,
  ip_address      VARCHAR(45) NOT NULL,
  was_successful  TINYINT(1) NOT NULL,
  attempted_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_login_attempts_email_time (email_attempted, attempted_at),
  KEY idx_login_attempts_user (user_id, attempted_at),
  CONSTRAINT fk_login_attempts_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_login_attempts_success CHECK (was_successful IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- VIEW: v_event_seats (Rule 6: Seats in use = PENDING + APPROVED)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_event_seats AS
SELECT
  e.id AS event_id,
  e.title,
  e.status AS event_status,
  e.seat_limit,
  COALESCE(SUM(CASE WHEN r.status IN ('PENDING', 'APPROVED') THEN 1 ELSE 0 END), 0) AS seats_in_use,
  GREATEST(
    0,
    CAST(e.seat_limit AS SIGNED) - COALESCE(SUM(CASE WHEN r.status IN ('PENDING', 'APPROVED') THEN 1 ELSE 0 END), 0)
  ) AS seats_remaining
FROM events e
LEFT JOIN registrations r ON r.event_id = e.id
GROUP BY e.id, e.title, e.status, e.seat_limit;

-- ----------------------------------------------------------------------------
-- TRIGGERS
-- ----------------------------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_events_before_insert
BEFORE INSERT ON events
FOR EACH ROW
BEGIN
  DECLARE v_org_role ENUM('ATTENDEE', 'ORGANIZER', 'ADMIN');
  DECLARE v_org_status ENUM('ACTIVE', 'PENDING_APPROVAL', 'DEACTIVATED');
  DECLARE v_venue_cap INT UNSIGNED;
  DECLARE v_venue_status ENUM('ACTIVE', 'INACTIVE');
  DECLARE v_cat_status ENUM('ACTIVE', 'INACTIVE');
  DECLARE v_clash_count INT DEFAULT 0;

  SELECT role, status INTO v_org_role, v_org_status
  FROM users WHERE id = NEW.organizer_id;

  IF v_org_role IS NULL OR v_org_role NOT IN ('ORGANIZER', 'ADMIN') OR v_org_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only an active approved organizer or admin can create events.';
  END IF;

  SELECT capacity, status INTO v_venue_cap, v_venue_status
  FROM venues WHERE id = NEW.venue_id;

  IF v_venue_cap IS NULL OR v_venue_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Selected venue does not exist or is inactive.';
  END IF;

  IF NEW.seat_limit > v_venue_cap THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Event seat_limit cannot exceed venue capacity.';
  END IF;

  SELECT status INTO v_cat_status
  FROM categories WHERE id = NEW.category_id;

  IF v_cat_status IS NULL OR v_cat_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Selected category does not exist or is inactive.';
  END IF;

  IF NEW.registration_deadline > TIMESTAMP(NEW.event_date, NEW.start_time) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'registration_deadline cannot be after event start time.';
  END IF;

  IF NEW.status IN ('CANCELLED', 'COMPLETED') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'New events must start as DRAFT or PUBLISHED.';
  END IF;

  IF NEW.status = 'PUBLISHED' THEN
    SELECT COUNT(*) INTO v_clash_count
    FROM events
    WHERE venue_id = NEW.venue_id
      AND event_date = NEW.event_date
      AND status = 'PUBLISHED'
      AND NEW.start_time < end_time
      AND NEW.end_time > start_time;

    IF v_clash_count > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Venue/time clash detected with an existing PUBLISHED event.';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_events_before_update
BEFORE UPDATE ON events
FOR EACH ROW
BEGIN
  DECLARE v_venue_cap INT UNSIGNED;
  DECLARE v_venue_status ENUM('ACTIVE', 'INACTIVE');
  DECLARE v_active_regs INT UNSIGNED DEFAULT 0;
  DECLARE v_clash_count INT DEFAULT 0;

  -- Rule 9: Completed and Cancelled events are final
  IF OLD.status IN ('COMPLETED', 'CANCELLED') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'COMPLETED or CANCELLED events are final and cannot be modified.';
  END IF;

  -- Rule 9: Allowed transitions from DRAFT / PUBLISHED
  IF OLD.status = 'DRAFT' AND NEW.status NOT IN ('DRAFT', 'PUBLISHED', 'CANCELLED') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Invalid event status transition from DRAFT.';
  END IF;

  IF OLD.status = 'PUBLISHED' AND NEW.status NOT IN ('PUBLISHED', 'DRAFT', 'CANCELLED', 'COMPLETED') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Invalid event status transition from PUBLISHED.';
  END IF;

  -- Rule 4: Seat limit <= venue capacity
  SELECT capacity, status INTO v_venue_cap, v_venue_status
  FROM venues WHERE id = NEW.venue_id;

  IF v_venue_cap IS NULL OR (NEW.venue_id <> OLD.venue_id AND v_venue_status <> 'ACTIVE') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Selected venue does not exist or is inactive.';
  END IF;

  IF NEW.seat_limit > v_venue_cap THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Event seat_limit cannot exceed venue capacity.';
  END IF;

  -- Rule 5: Seat limit >= Pending + Approved registrations
  SELECT COUNT(*) INTO v_active_regs
  FROM registrations
  WHERE event_id = NEW.id
    AND status IN ('PENDING', 'APPROVED');

  IF NEW.seat_limit < v_active_regs THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'seat_limit cannot drop below existing PENDING + APPROVED registrations.';
  END IF;

  IF NEW.registration_deadline > TIMESTAMP(NEW.event_date, NEW.start_time) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'registration_deadline cannot be after event start time.';
  END IF;

  -- Rule 7: Venue/time clash check for PUBLISHED events (back-to-back allowed)
  IF NEW.status = 'PUBLISHED' THEN
    SELECT COUNT(*) INTO v_clash_count
    FROM events
    WHERE id <> NEW.id
      AND venue_id = NEW.venue_id
      AND event_date = NEW.event_date
      AND status = 'PUBLISHED'
      AND NEW.start_time < end_time
      AND NEW.end_time > start_time;

    IF v_clash_count > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Venue/time clash detected with an existing PUBLISHED event.';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_registrations_before_insert
BEFORE INSERT ON registrations
FOR EACH ROW
BEGIN
  DECLARE v_ev_status ENUM('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED');
  DECLARE v_seat_limit INT UNSIGNED;
  DECLARE v_user_status ENUM('ACTIVE', 'PENDING_APPROVAL', 'DEACTIVATED');
  DECLARE v_rejected_count INT DEFAULT 0;
  DECLARE v_active_count INT UNSIGNED DEFAULT 0;

  SELECT status, seat_limit INTO v_ev_status, v_seat_limit
  FROM events WHERE id = NEW.event_id;

  IF v_ev_status IS NULL OR v_ev_status <> 'PUBLISHED' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Registrations are only allowed for PUBLISHED events.';
  END IF;

  SELECT status INTO v_user_status
  FROM users WHERE id = NEW.attendee_id;

  IF v_user_status IS NULL OR v_user_status <> 'ACTIVE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Only ACTIVE users can register for events.';
  END IF;

  -- Rule 3: Rejected attendee cannot re-register for the same event
  SELECT COUNT(*) INTO v_rejected_count
  FROM registrations
  WHERE event_id = NEW.event_id
    AND attendee_id = NEW.attendee_id
    AND status = 'REJECTED';

  IF v_rejected_count > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Re-registration blocked: previous registration was REJECTED.';
  END IF;

  -- Defense-in-depth seat capacity check on raw inserts
  IF NEW.status IN ('PENDING', 'APPROVED') THEN
    SELECT COUNT(*) INTO v_active_count
    FROM registrations
    WHERE event_id = NEW.event_id
      AND status IN ('PENDING', 'APPROVED');

    IF v_active_count >= v_seat_limit THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Event seat_limit reached; no seats remaining.';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_registrations_before_update
BEFORE UPDATE ON registrations
FOR EACH ROW
BEGIN
  IF NEW.event_id <> OLD.event_id OR NEW.attendee_id <> OLD.attendee_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cannot reassign registration event_id or attendee_id.';
  END IF;

  -- Rule 9: Rejected and Cancelled registrations are terminal
  IF OLD.status = 'REJECTED' AND NEW.status <> 'REJECTED' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'REJECTED registrations are final and cannot change status.';
  END IF;

  IF OLD.status = 'CANCELLED' AND NEW.status <> 'CANCELLED' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'CANCELLED registrations cannot be reactivated; create a new registration.';
  END IF;

  IF OLD.status = 'APPROVED' AND NEW.status NOT IN ('APPROVED', 'CANCELLED') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'APPROVED registrations can only transition to CANCELLED.';
  END IF;

  IF OLD.status = 'PENDING' AND NEW.status IN ('APPROVED', 'REJECTED') AND NEW.decided_at IS NULL THEN
    SET NEW.decided_at = UTC_TIMESTAMP();
  END IF;
END$$

CREATE TRIGGER trg_audit_log_no_update
BEFORE UPDATE ON audit_log
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'audit_log is append-only and cannot be updated.';
END$$

CREATE TRIGGER trg_audit_log_no_delete
BEFORE DELETE ON audit_log
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'audit_log is append-only and cannot be deleted.';
END$$

-- ----------------------------------------------------------------------------
-- STORED PROCEDURES
-- ----------------------------------------------------------------------------

-- Rule 7: Venue clash check procedure (returns conflicting PUBLISHED events)
CREATE PROCEDURE sp_check_venue_clash(
  IN p_venue_id INT UNSIGNED,
  IN p_event_date DATE,
  IN p_start_time TIME,
  IN p_end_time TIME,
  IN p_exclude_event_id INT UNSIGNED
)
BEGIN
  SELECT
    e.id AS conflicting_event_id,
    e.title AS conflicting_title,
    e.event_date,
    e.start_time,
    e.end_time,
    v.name AS venue_name
  FROM events e
  INNER JOIN venues v ON v.id = e.venue_id
  WHERE e.venue_id = p_venue_id
    AND e.event_date = p_event_date
    AND e.status = 'PUBLISHED'
    AND (p_exclude_event_id IS NULL OR e.id <> p_exclude_event_id)
    AND p_start_time < e.end_time
    AND p_end_time > e.start_time
  ORDER BY e.start_time ASC;
END$$

-- Rule 8: Atomic registration with FOR UPDATE locking to prevent last-seat race
CREATE PROCEDURE sp_register_for_event(
  IN  p_event_id INT UNSIGNED,
  IN  p_attendee_id INT UNSIGNED,
  OUT p_result_code VARCHAR(32),
  OUT p_registration_id INT UNSIGNED
)
proc_main: BEGIN
  DECLARE v_status ENUM('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED');
  DECLARE v_seat_limit INT UNSIGNED;
  DECLARE v_deadline DATETIME;
  DECLARE v_event_start DATETIME;
  DECLARE v_approval_required TINYINT(1);
  DECLARE v_user_status ENUM('ACTIVE', 'PENDING_APPROVAL', 'DEACTIVATED');
  DECLARE v_seats_used INT UNSIGNED DEFAULT 0;
  DECLARE v_has_active INT DEFAULT 0;
  DECLARE v_has_rejected INT DEFAULT 0;
  DECLARE v_reg_status ENUM('PENDING', 'APPROVED');
  DECLARE v_temp_ref VARCHAR(24);
  DECLARE v_final_ref VARCHAR(24);
  DECLARE v_now DATETIME;

  DECLARE CONTINUE HANDLER FOR NOT FOUND BEGIN END;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_registration_id = NULL;
    RESIGNAL;
  END;

  SET v_now = UTC_TIMESTAMP();
  SET p_result_code = NULL;
  SET p_registration_id = NULL;

  START TRANSACTION;

  -- Lock event row first to serialize concurrent registrations on last seat
  SELECT
    status,
    seat_limit,
    registration_deadline,
    TIMESTAMP(event_date, start_time),
    approval_required
  INTO
    v_status,
    v_seat_limit,
    v_deadline,
    v_event_start,
    v_approval_required
  FROM events
  WHERE id = p_event_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    ROLLBACK;
    SET p_result_code = 'NOT_FOUND';
    LEAVE proc_main;
  END IF;

  SELECT status INTO v_user_status
  FROM users
  WHERE id = p_attendee_id;

  IF v_user_status IS NULL OR v_user_status <> 'ACTIVE' THEN
    ROLLBACK;
    SET p_result_code = 'ATTENDEE_INACTIVE';
    LEAVE proc_main;
  END IF;

  IF v_status <> 'PUBLISHED' THEN
    ROLLBACK;
    SET p_result_code = 'NOT_PUBLISHED';
    LEAVE proc_main;
  END IF;

  IF v_now > v_deadline OR v_now >= v_event_start THEN
    ROLLBACK;
    SET p_result_code = 'CLOSED';
    LEAVE proc_main;
  END IF;

  SELECT COUNT(*) INTO v_has_rejected
  FROM registrations
  WHERE event_id = p_event_id
    AND attendee_id = p_attendee_id
    AND status = 'REJECTED';

  IF v_has_rejected > 0 THEN
    ROLLBACK;
    SET p_result_code = 'REJECTED_BEFORE';
    LEAVE proc_main;
  END IF;

  SELECT COUNT(*) INTO v_has_active
  FROM registrations
  WHERE event_id = p_event_id
    AND attendee_id = p_attendee_id
    AND status IN ('PENDING', 'APPROVED');

  IF v_has_active > 0 THEN
    ROLLBACK;
    SET p_result_code = 'ALREADY_REGISTERED';
    LEAVE proc_main;
  END IF;

  SELECT COUNT(*) INTO v_seats_used
  FROM registrations
  WHERE event_id = p_event_id
    AND status IN ('PENDING', 'APPROVED');

  IF v_seats_used >= v_seat_limit THEN
    ROLLBACK;
    SET p_result_code = 'EVENT_FULL';
    LEAVE proc_main;
  END IF;

  SET v_reg_status = IF(v_approval_required = 1, 'PENDING', 'APPROVED');
  SET v_temp_ref = CONCAT('TMP-', SUBSTRING(REPLACE(UUID(), '-', ''), 1, 18));

  INSERT INTO registrations (
    reference,
    event_id,
    attendee_id,
    status,
    attendance,
    registered_at,
    decided_at
  ) VALUES (
    v_temp_ref,
    p_event_id,
    p_attendee_id,
    v_reg_status,
    'NOT_MARKED',
    v_now,
    IF(v_reg_status = 'APPROVED', v_now, NULL)
  );

  SET p_registration_id = LAST_INSERT_ID();
  SET v_final_ref = CONCAT(
    'R-',
    IF(p_registration_id < 10000, LPAD(p_registration_id, 4, '0'), CAST(p_registration_id AS CHAR))
  );

  UPDATE registrations
  SET reference = v_final_ref
  WHERE id = p_registration_id;

  INSERT INTO notifications (
    recipient_id,
    type,
    message,
    related_event_id,
    is_read,
    created_at
  ) VALUES (
    p_attendee_id,
    IF(v_reg_status = 'PENDING', 'REGISTRATION_SUBMITTED', 'REGISTRATION_APPROVED'),
    IF(
      v_reg_status = 'PENDING',
      CONCAT('Registration ', v_final_ref, ' submitted and awaiting organizer approval.'),
      CONCAT('Registration ', v_final_ref, ' is confirmed.')
    ),
    p_event_id,
    0,
    v_now
  );

  COMMIT;
  SET p_result_code = 'OK';
END proc_main$$

DELIMITER ;