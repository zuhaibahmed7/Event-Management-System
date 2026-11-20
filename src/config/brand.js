export const BRAND = {
  name: 'CampusHub',
  university: 'Sukkur IBA University',
  shortUniversity: 'SIBAU',
  city: 'Sukkur',
  tagline: 'Discover. Connect. Experience.',
  subtitle: 'Find, register for and manage every seminar, workshop, hackathon, and society event at Sukkur IBA University.',
  supportEmail: 'events@iba-suk.edu.pk',
  copyrightYear: 2026,
};

export const USER_ROLES = {
  GUEST: 'guest',
  ATTENDEE: 'attendee',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
};

export const EVENT_STATUS = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
};

export const REG_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const ATTENDANCE_STATUS = {
  UNMARKED: 'Unmarked',
  PRESENT: 'Present',
  ABSENT: 'Absent',
};

export const DEMO_PRESETS = [
  {
    key: 'guest',
    label: 'Guest',
    description: 'Browse public SIBAU events without an account',
    userId: null,
  },
  {
    key: 'attendee',
    label: 'Attendee',
    description: 'Ayesha Tariq — BS Computer Science (SIBAU)',
    userId: 'u-att-1',
  },
  {
    key: 'organizer',
    label: 'Organizer (Approved)',
    description: 'Bilal Siddiqui — SIBAU Computing & AI Society',
    userId: 'u-org-1',
  },
  {
    key: 'pending-organizer',
    label: 'Organizer (Pending)',
    description: 'Zara Khan — Robotics & Mechatronics Society',
    userId: 'u-org-2',
  },
  {
    key: 'admin',
    label: 'Administrator',
    description: 'Dr. Farhan Mahmood — Student Affairs (SIBAU)',
    userId: 'u-admin-1',
  },
];
