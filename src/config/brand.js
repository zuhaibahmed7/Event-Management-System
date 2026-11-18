export const BRAND = {
  name: 'CampusHub',
  university: 'National Institute of Technology & Sciences',
  city: 'Islamabad',
  tagline: 'Discover. Connect. Experience.',
  subtitle: 'Find, register for and manage every event happening on your campus, in one place.',
  supportEmail: 'events@campushub.edu.pk',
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
    description: 'Browse public events without an account',
    userId: null,
  },
  {
    key: 'attendee',
    label: 'Attendee',
    description: 'Ayesha Tariq — BS Computer Science',
    userId: 'u-att-1',
  },
  {
    key: 'organizer',
    label: 'Organizer (Approved)',
    description: 'Bilal Siddiqui — Computing & AI Society',
    userId: 'u-org-1',
  },
  {
    key: 'pending-organizer',
    label: 'Organizer (Pending)',
    description: 'Zara Khan — Robotics & Mechatronics Guild',
    userId: 'u-org-2',
  },
  {
    key: 'admin',
    label: 'Administrator',
    description: 'Dr. Farhan Mahmood — Student Affairs',
    userId: 'u-admin-1',
  },
];
