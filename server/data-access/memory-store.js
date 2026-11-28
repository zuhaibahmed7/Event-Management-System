import bcrypt from 'bcryptjs';
import {
  ATTENDANCE_STATUS,
  EVENT_STATUS,
  REG_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../config/constants.js';

const DEMO_PASSWORD_HASH = bcrypt.hashSync('campus2026', 8);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildSeedUsers() {
  return [
    {
      id: 1,
      name: 'Dr. Farhan Mahmood',
      email: 'admin@iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
      organization: 'Office of Student Affairs',
      department: 'Student Affairs',
      active: true,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-01T08:00:00Z',
    },
    {
      id: 2,
      name: 'Bilal Siddiqui',
      email: 'bilal.siddiqui@societies.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ORGANIZER,
      status: USER_STATUS.ACTIVE,
      organization: 'SIBAU Computing & AI Society',
      department: 'BS Artificial Intelligence',
      active: true,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-02T09:00:00Z',
    },
    {
      id: 3,
      name: 'Zara Khan',
      email: 'zara.khan@societies.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ORGANIZER,
      status: USER_STATUS.PENDING_APPROVAL,
      organization: 'Robotics & Mechatronics Society',
      department: 'BS Robotics & Automation',
      active: true,
      organizerApproved: false,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-05T10:00:00Z',
    },
    {
      id: 4,
      name: 'Ayesha Tariq',
      email: 'ayesha.tariq@students.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ATTENDEE,
      status: USER_STATUS.ACTIVE,
      organization: 'Department of Computer Science',
      department: 'BS Computer Science',
      active: true,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-06T09:00:00Z',
    },
    {
      id: 5,
      name: 'Usman Farooq',
      email: 'usman.farooq@students.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ATTENDEE,
      status: USER_STATUS.ACTIVE,
      organization: 'Department of Electrical Engineering',
      department: 'BS Electrical Engineering',
      active: true,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-07T09:00:00Z',
    },
    {
      id: 6,
      name: 'Hira Mansoor',
      email: 'hira.mansoor@students.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ATTENDEE,
      status: USER_STATUS.ACTIVE,
      organization: 'IBA Business School',
      department: 'BBA Finance',
      active: true,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-08T09:00:00Z',
    },
    {
      id: 7,
      name: 'Mehwish Raza',
      email: 'mehwish.raza@students.iba-suk.edu.pk',
      passwordHash: DEMO_PASSWORD_HASH,
      role: USER_ROLES.ATTENDEE,
      status: USER_STATUS.DEACTIVATED,
      organization: 'Department of Mathematics',
      department: 'BS Mathematics',
      active: false,
      organizerApproved: true,
      failedLoginCount: 0,
      lockedUntil: null,
      createdAt: '2026-09-09T09:00:00Z',
    },
  ];
}

function buildSeedVenues() {
  return [
    { id: 1, name: 'Nisar Ahmed Siddiqui Auditorium', location: 'Academic Block A', capacity: 300, active: true },
    { id: 2, name: 'Seminar Hall A', location: 'Academic Block B, 2nd Floor', capacity: 80, active: true },
    { id: 3, name: 'Innovation Lab 204', location: 'Engineering Wing, Room 204', capacity: 40, active: true },
    { id: 4, name: 'Old Annex Room 12', location: 'Annex Building', capacity: 25, active: false },
  ];
}

function buildSeedCategories() {
  return [
    { id: 1, name: 'Seminar', description: 'Academic talks and guest lectures.', active: true },
    { id: 2, name: 'Workshop', description: 'Hands-on technical labs and bootcamps.', active: true },
    { id: 3, name: 'Competition', description: 'Hackathons and coding contests.', active: true },
  ];
}

function buildSeedEvents() {
  return [
    {
      id: 1,
      organizerId: 2,
      venueId: 3,
      categoryId: 2,
      title: 'SQL Query Optimization Bootcamp',
      description: 'Hands-on indexing, EXPLAIN plans, and transaction isolation workshop.',
      date: '2026-12-05',
      startTime: '10:00',
      endTime: '12:00',
      seatLimit: 5,
      registrationDeadline: '2026-12-04T23:59:00Z',
      approvalRequired: false,
      status: EVENT_STATUS.PUBLISHED,
      cancelReason: null,
      createdAt: '2026-11-01T10:00:00Z',
    },
    {
      id: 2,
      organizerId: 2,
      venueId: 3,
      categoryId: 2,
      title: 'REST API Security Lab',
      description: 'Practical workshop covering parameterized SQL and session hardening.',
      date: '2026-12-05',
      startTime: '12:00',
      endTime: '14:00',
      seatLimit: 1,
      registrationDeadline: '2026-12-04T23:59:00Z',
      approvalRequired: false,
      status: EVENT_STATUS.PUBLISHED,
      cancelReason: null,
      createdAt: '2026-11-02T10:00:00Z',
    },
    {
      id: 3,
      organizerId: 2,
      venueId: 2,
      categoryId: 3,
      title: 'Campus Software Quality Hackathon',
      description: 'Team-based testing, defect triage, and automated integration sprint.',
      date: '2026-12-08',
      startTime: '14:00',
      endTime: '16:30',
      seatLimit: 40,
      registrationDeadline: '2026-12-07T23:59:00Z',
      approvalRequired: true,
      status: EVENT_STATUS.PUBLISHED,
      cancelReason: null,
      createdAt: '2026-11-03T10:00:00Z',
    },
    {
      id: 4,
      organizerId: 2,
      venueId: 1,
      categoryId: 1,
      title: 'Past Research Colloquium',
      description: 'Archived seminar session used to verify attendance and past-event constraints.',
      date: '2026-11-15',
      startTime: '09:00',
      endTime: '11:00',
      seatLimit: 50,
      registrationDeadline: '2026-11-14T23:59:00Z',
      approvalRequired: false,
      status: EVENT_STATUS.PUBLISHED,
      cancelReason: null,
      createdAt: '2026-10-20T10:00:00Z',
    },
    {
      id: 5,
      organizerId: 2,
      venueId: 2,
      categoryId: 1,
      title: 'Unpublished Draft Briefing',
      description: 'Draft event not yet visible in the public campus catalog.',
      date: '2026-12-18',
      startTime: '11:00',
      endTime: '13:00',
      seatLimit: 30,
      registrationDeadline: '2026-12-17T20:00:00Z',
      approvalRequired: false,
      status: EVENT_STATUS.DRAFT,
      cancelReason: null,
      createdAt: '2026-11-05T10:00:00Z',
    },
  ];
}

function buildSeedRegistrations() {
  return [
    {
      id: 1,
      reference: 'R-0001',
      eventId: 3,
      attendeeId: 5,
      status: REG_STATUS.REJECTED,
      decisionReason: 'Prerequisites incomplete',
      attendance: ATTENDANCE_STATUS.UNMARKED,
      registeredAt: '2026-11-10T09:00:00Z',
      decidedAt: '2026-11-11T09:00:00Z',
      updatedAt: '2026-11-11T09:00:00Z',
    },
    {
      id: 2,
      reference: 'R-0002',
      eventId: 3,
      attendeeId: 6,
      status: REG_STATUS.CANCELLED,
      decisionReason: 'Cancelled by attendee',
      attendance: ATTENDANCE_STATUS.UNMARKED,
      registeredAt: '2026-11-10T10:00:00Z',
      decidedAt: null,
      updatedAt: '2026-11-11T10:00:00Z',
    },
    {
      id: 3,
      reference: 'R-0003',
      eventId: 4,
      attendeeId: 4,
      status: REG_STATUS.APPROVED,
      decisionReason: null,
      attendance: ATTENDANCE_STATUS.UNMARKED,
      registeredAt: '2026-11-10T11:00:00Z',
      decidedAt: '2026-11-10T11:00:00Z',
      updatedAt: '2026-11-10T11:00:00Z',
    },
  ];
}

function createSeededState() {
  const users = buildSeedUsers();
  const venues = buildSeedVenues();
  const categories = buildSeedCategories();
  const events = buildSeedEvents();
  const registrations = buildSeedRegistrations();

  return {
    users,
    venues,
    categories,
    events,
    registrations,
    notifications: [],
    auditLog: [],
    nextIds: {
      users: users.length + 1,
      venues: venues.length + 1,
      categories: categories.length + 1,
      events: events.length + 1,
      registrations: registrations.length + 1,
      notifications: 1,
      auditLog: 1,
    },
  };
}

let memoryState = createSeededState();

/**
 * Returns the active in-memory store instance.
 * @returns {object} Mutable store collections.
 */
export function getMemoryState() {
  return memoryState;
}

/**
 * Resets the in-memory store to a clean seeded baseline for tests.
 * @returns {object} Freshly reset store state.
 */
export function resetMemoryState() {
  memoryState = createSeededState();
  return clone(memoryState);
}

/**
 * Produces a deep clone to prevent callers from mutating internal store records.
 * @param {*} value - Plain JSON-serializable object.
 * @returns {*} Cloned copy.
 */
export function cloneRecord(value) {
  return value === null || value === undefined ? value : clone(value);
}
