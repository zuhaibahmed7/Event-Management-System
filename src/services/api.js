import {
  ATTENDANCE_STATUS,
  EVENT_STATUS,
  REG_STATUS,
  USER_ROLES,
} from '../config/brand.js';
import {
  SEED_AUDIT_LOG,
  SEED_CATEGORIES,
  SEED_EVENTS,
  SEED_NOTIFICATIONS,
  SEED_REGISTRATIONS,
  SEED_USERS,
  SEED_VENUES,
  SEED_WAITLIST,
} from '../data/seedData.js';
import { parseCheckInCode } from '../utils/qrCheckIn.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const REMINDERS_STORAGE_KEY = 'campushub_event_reminders_v1';
const WAITLIST_STORAGE_KEY = 'campushub_event_waitlist_v1';

export const REMINDER_LEAD_OPTIONS = [
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '24 hours before' },
];

function loadStoredReminders() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredReminders(reminders) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
  } catch {
    // ignore storage quota errors
  }
}

function loadStoredWaitlist() {
  if (typeof window === 'undefined') return clone(SEED_WAITLIST);
  try {
    const raw = window.localStorage.getItem(WAITLIST_STORAGE_KEY);
    if (!raw) return clone(SEED_WAITLIST);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : clone(SEED_WAITLIST);
  } catch {
    return clone(SEED_WAITLIST);
  }
}

function saveStoredWaitlist(waitlist) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(waitlist));
  } catch {
    // ignore storage quota errors
  }
}

function createInitialStore({ includeStoredState = true } = {}) {
  const reminders = includeStoredState ? loadStoredReminders() : [];
  const waitlist = includeStoredState ? loadStoredWaitlist() : clone(SEED_WAITLIST);
  return {
    users: clone(SEED_USERS),
    venues: clone(SEED_VENUES),
    categories: clone(SEED_CATEGORIES),
    events: clone(SEED_EVENTS),
    registrations: clone(SEED_REGISTRATIONS),
    notifications: clone(SEED_NOTIFICATIONS),
    auditLog: clone(SEED_AUDIT_LOG),
    reminders,
    waitlist,
    nextRegSeq: SEED_REGISTRATIONS.length + 1,
    nextEventSeq: SEED_EVENTS.length + 1,
    nextNotifSeq: SEED_NOTIFICATIONS.length + 1,
    nextAuditSeq: SEED_AUDIT_LOG.length + 1,
    nextUserSeq: SEED_USERS.length + 1,
    nextVenueSeq: SEED_VENUES.length + 1,
    nextCatSeq: SEED_CATEGORIES.length + 1,
    nextReminderSeq: reminders.length + 1,
    nextWaitlistSeq: waitlist.length + 1,
  };
}

let store = createInitialStore();
let latencyRange = [300, 620];
const listeners = new Set();
const inFlightRegistrations = new Set();

export function setApiLatency(minMs, maxMs) {
  latencyRange = [minMs, maxMs];
}

export function resetMockStore() {
  saveStoredReminders([]);
  saveStoredWaitlist(SEED_WAITLIST);
  store = createInitialStore({ includeStoredState: false });
  inFlightRegistrations.clear();
  emitChange();
}

export function subscribeStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emitChange() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore subscriber errors
    }
  });
}

async function delay() {
  const [min, max] = latencyRange;
  if (max <= 0) return;
  const ms = Math.floor(min + Math.random() * Math.max(0, max - min));
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function toMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  return h * 60 + m;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getEventStartDate(event) {
  return new Date(`${event.date}T${event.startTime}:00`);
}

export function hasEventStarted(event, now = new Date()) {
  return now >= getEventStartDate(event);
}

export function isRegistrationDeadlinePassed(event, now = new Date()) {
  if (!event.registrationDeadline) return false;
  return now > new Date(event.registrationDeadline);
}

export function countActiveSeats(eventId) {
  return store.registrations.filter(
    (r) =>
      r.eventId === eventId &&
      (r.status === REG_STATUS.PENDING || r.status === REG_STATUS.APPROVED)
  ).length;
}

function countActiveWaitlist(eventId) {
  return store.waitlist.filter(
    (w) => w.eventId === eventId && (w.status === 'Waiting' || w.status === 'Notified')
  ).length;
}

function enrichEvent(ev) {
  const venue = store.venues.find((v) => v.id === ev.venueId) || null;
  const category = store.categories.find((c) => c.id === ev.categoryId) || null;
  const seatsUsed = countActiveSeats(ev.id);
  const seatsRemaining = Math.max(0, ev.seatLimit - seatsUsed);
  return {
    ...clone(ev),
    venueName: venue ? venue.name : 'TBA',
    venueBuilding: venue ? venue.building : '',
    venueCapacity: venue ? venue.capacity : ev.seatLimit,
    categoryName: category ? category.name : 'General',
    seatsUsed,
    seatsRemaining,
    isFull: seatsRemaining <= 0,
    waitlistCount: countActiveWaitlist(ev.id),
    hasStarted: hasEventStarted(ev),
    deadlinePassed: isRegistrationDeadlinePassed(ev),
  };
}

function enrichRegistration(reg) {
  const event = store.events.find((e) => e.id === reg.eventId);
  const user = store.users.find((u) => u.id === reg.userId);
  return {
    ...clone(reg),
    event: event ? enrichEvent(event) : null,
    user: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          department: user.department,
          studentId: user.studentId || '',
        }
      : null,
  };
}

function pushNotification({ userId, title, message, type = 'info', link = '' }) {
  const notif = {
    id: `n-${store.nextNotifSeq++}`,
    userId,
    title,
    message,
    type,
    read: false,
    link,
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(notif);
  return notif;
}

function pushAudit({ actorName, actorRole, action, target, details }) {
  const entry = {
    id: `aud-${store.nextAuditSeq++}`,
    actorName,
    actorRole,
    action,
    target,
    details,
    timestamp: new Date().toISOString(),
  };
  store.auditLog.unshift(entry);
  return entry;
}

function getOrderedActiveWaitlist(eventId) {
  return store.waitlist
    .filter((w) => w.eventId === eventId && (w.status === 'Waiting' || w.status === 'Notified'))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function notifyWaitlistIfSpotOpened(ev) {
  if (!ev || ev.status !== EVENT_STATUS.PUBLISHED) return [];
  if (hasEventStarted(ev) || isRegistrationDeadlinePassed(ev)) return [];

  const openSeats = Math.max(0, ev.seatLimit - countActiveSeats(ev.id));
  if (openSeats <= 0) return [];

  const activeQueue = getOrderedActiveWaitlist(ev.id);
  const alreadyNotifiedCount = activeQueue.filter((w) => w.status === 'Notified').length;
  const slotsToNotify = Math.max(0, openSeats - alreadyNotifiedCount);
  if (slotsToNotify <= 0) return [];

  const waitingCandidates = activeQueue.filter((w) => w.status === 'Waiting').slice(0, slotsToNotify);
  if (waitingCandidates.length === 0) return [];

  const nowIso = new Date().toISOString();
  const notifiedUsers = [];
  const candidateIds = new Set(waitingCandidates.map((w) => w.id));

  store.waitlist = store.waitlist.map((w) => {
    if (!candidateIds.has(w.id)) return w;
    const attendee = store.users.find((u) => u.id === w.userId);
    pushNotification({
      userId: w.userId,
      title: 'Spot opened up — claim your seat',
      message: `Good news! A seat opened up for "${ev.title}" (${ev.date} at ${ev.startTime}). Open the event page to register now.`,
      type: 'success',
      link: `/events/${ev.id}`,
    });
    notifiedUsers.push({
      userId: w.userId,
      name: attendee?.name || 'Attendee',
      email: attendee?.email || '',
    });
    return {
      ...w,
      status: 'Notified',
      notifiedAt: nowIso,
    };
  });

  saveStoredWaitlist(store.waitlist);
  return notifiedUsers;
}

/**
 * Rule: Venue/time clash checks ONLY against other Published events
 * at the same venue on the same date where:
 *   newStart < existingEnd && newEnd > existingStart
 * Back-to-back events (newStart === existingEnd or newEnd === existingStart) are ALLOWED.
 */
export function detectVenueClash({ venueId, date, startTime, endTime, excludeEventId = null }) {
  if (!venueId || !date || !startTime || !endTime) return null;
  const newStart = toMinutes(startTime);
  const newEnd = toMinutes(endTime);
  if (Number.isNaN(newStart) || Number.isNaN(newEnd) || newEnd <= newStart) return null;

  const conflict = store.events.find((ev) => {
    if (ev.id === excludeEventId) return false;
    if (ev.status !== EVENT_STATUS.PUBLISHED) return false;
    if (ev.venueId !== venueId || ev.date !== date) return false;
    const existingStart = toMinutes(ev.startTime);
    const existingEnd = toMinutes(ev.endTime);
    return newStart < existingEnd && newEnd > existingStart;
  });

  if (!conflict) return null;
  const venue = store.venues.find((v) => v.id === venueId);
  return {
    conflictingEventId: conflict.id,
    conflictingTitle: conflict.title,
    conflictingDate: conflict.date,
    conflictingStartTime: conflict.startTime,
    conflictingEndTime: conflict.endTime,
    venueName: venue ? venue.name : 'Selected Venue',
    message: `Venue clash at ${venue ? venue.name : 'selected venue'} on ${conflict.date}: "${conflict.title}" runs from ${conflict.startTime} to ${conflict.endTime}.`,
  };
}

function validateEventPayload(payload, { isNew = false, existingEvent = null } = {}) {
  const errors = {};
  if (!payload.title || payload.title.trim().length < 4) {
    errors.title = 'Enter a descriptive event title (at least 4 characters).';
  }
  if (!payload.description || payload.description.trim().length < 15) {
    errors.description = 'Provide a clear description (at least 15 characters).';
  }
  if (!payload.categoryId) {
    errors.categoryId = 'Select an event category.';
  }
  if (!payload.venueId) {
    errors.venueId = 'Select a campus venue.';
  }
  if (!payload.date) {
    errors.date = 'Select an event date.';
  } else {
    const today = getTodayDateString();
    if (isNew && payload.date < today) {
      errors.date = 'Event date cannot be in the past.';
    } else if (!isNew && existingEvent && payload.date !== existingEvent.date && payload.date < today) {
      errors.date = 'Updated event date cannot be in the past.';
    }
  }
  if (!payload.startTime) {
    errors.startTime = 'Enter a start time.';
  }
  if (!payload.endTime) {
    errors.endTime = 'Enter an end time.';
  }
  if (payload.startTime && payload.endTime && toMinutes(payload.endTime) <= toMinutes(payload.startTime)) {
    errors.endTime = 'End time must be after start time.';
  }

  const venue = store.venues.find((v) => v.id === payload.venueId);
  const limit = Number(payload.seatLimit);
  if (!Number.isInteger(limit) || limit <= 0) {
    errors.seatLimit = 'Seat limit must be a positive whole number.';
  } else {
    if (venue && limit > venue.capacity) {
      errors.seatLimit = `Seat limit (${limit}) cannot exceed ${venue.name} capacity (${venue.capacity}).`;
    }
    if (existingEvent) {
      const inUse = countActiveSeats(existingEvent.id);
      if (limit < inUse) {
        errors.seatLimit = `Seat limit cannot be below current active registrations (${inUse} Pending + Approved).`;
      }
    }
  }

  if (!payload.registrationDeadline) {
    errors.registrationDeadline = 'Set a registration deadline.';
  } else if (payload.date && payload.startTime) {
    const deadlineDate = new Date(payload.registrationDeadline);
    const startDate = new Date(`${payload.date}T${payload.startTime}:00`);
    if (deadlineDate > startDate) {
      errors.registrationDeadline = 'Registration deadline cannot be after the event starts.';
    }
  }

  if (Object.keys(errors).length > 0) {
    const err = new Error('Please fix the highlighted event details.');
    err.fieldErrors = errors;
    throw err;
  }
}

export const api = {
  // ---- Auth & Users ----
  async getUserById(userId) {
    await delay();
    const user = store.users.find((u) => u.id === userId);
    return user ? clone(user) : null;
  },

  async login({ email, password }) {
    await delay();
    if (!email || !password) {
      throw new Error('Please enter both your email and password.');
    }
    const normalized = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) {
      throw new Error('No account found with that email address.');
    }
    if (!user.active) {
      throw new Error('This account has been deactivated by an administrator.');
    }
    return clone(user);
  },

  async signup({ name, email, password, role, department, organization }) {
    await delay();
    if (!name || name.trim().length < 2) throw new Error('Full name is required.');
    if (!email || !email.includes('@')) throw new Error('Enter a valid campus email address.');
    if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.');
    if (role === USER_ROLES.ORGANIZER && (!organization || organization.trim().length < 3)) {
      throw new Error('Organizers must specify their society or department name.');
    }
    const normalized = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }

    const isOrg = role === USER_ROLES.ORGANIZER;
    const newUser = {
      id: `u-${store.nextUserSeq++}`,
      name: name.trim(),
      email: normalized,
      role: isOrg ? USER_ROLES.ORGANIZER : USER_ROLES.ATTENDEE,
      department: department?.trim() || 'General Studies',
      organization: organization?.trim() || 'Campus Student',
      active: true,
      organizerApproved: !isOrg,
      organizerStatus: isOrg ? 'Pending' : undefined,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);

    if (isOrg) {
      store.users
        .filter((u) => u.role === USER_ROLES.ADMIN && u.active)
        .forEach((admin) => {
          pushNotification({
            userId: admin.id,
            title: 'New organizer approval request',
            message: `${newUser.name} (${newUser.organization}) applied for organizer access.`,
            type: 'info',
            link: '/admin/approvals',
          });
        });
    }
    emitChange();
    return {
      user: clone(newUser),
      emailSimulated: `Welcome email queued for ${newUser.email}`,
    };
  },

  async requestPasswordReset({ email }) {
    await delay();
    if (!email || !email.includes('@')) {
      throw new Error('Enter a valid email address.');
    }
    return {
      sent: true,
      emailSimulated: `Password reset link sent to ${email.trim().toLowerCase()} (simulated)`,
    };
  },

  async updateProfile(userId, updates) {
    await delay();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found.');
    store.users[idx] = {
      ...store.users[idx],
      name: updates.name?.trim() || store.users[idx].name,
      department: updates.department?.trim() || store.users[idx].department,
      organization: updates.organization?.trim() || store.users[idx].organization,
    };
    emitChange();
    return clone(store.users[idx]);
  },

  // ---- Metadata: Venues & Categories ----
  async getVenues({ activeOnly = false } = {}) {
    await delay();
    const list = activeOnly ? store.venues.filter((v) => v.active) : store.venues;
    return clone(list);
  },

  async getCategories({ activeOnly = false } = {}) {
    await delay();
    const list = activeOnly ? store.categories.filter((c) => c.active) : store.categories;
    return clone(list);
  },

  // ---- Platform Stats (Computed from single source of truth) ----
  async getPlatformStats() {
    await delay();
    const publishedEvents = store.events.filter(
      (e) => e.status === EVENT_STATUS.PUBLISHED || e.status === EVENT_STATUS.COMPLETED
    );
    const activeRegistrations = store.registrations.filter(
      (r) => r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.PENDING
    );
    const activeSocieties = new Set(
      store.users
        .filter((u) => u.role === USER_ROLES.ORGANIZER && u.organizerApproved && u.active)
        .map((u) => u.organization)
    );
    const activeVenues = store.venues.filter((v) => v.active);

    const categoryCounts = store.categories
      .filter((c) => c.active)
      .map((cat) => ({
        ...cat,
        eventCount: store.events.filter(
          (e) => e.categoryId === cat.id && e.status === EVENT_STATUS.PUBLISHED
        ).length,
      }));

    return {
      eventsHosted: publishedEvents.length,
      registrationsCount: activeRegistrations.length,
      activeSocieties: activeSocieties.size,
      venuesCount: activeVenues.length,
      categoryCounts,
    };
  },

  // ---- Events (Public & Organizer) ----
  async getPublicEvents({ query = '', categoryId = '', venueId = '', dateFrom = '', dateTo = '' } = {}) {
    await delay();
    const q = query.trim().toLowerCase();
    const filtered = store.events
      .filter((ev) => ev.status === EVENT_STATUS.PUBLISHED)
      .filter((ev) => {
        if (categoryId && ev.categoryId !== categoryId) return false;
        if (venueId && ev.venueId !== venueId) return false;
        if (dateFrom && ev.date < dateFrom) return false;
        if (dateTo && ev.date > dateTo) return false;
        if (q) {
          const venue = store.venues.find((v) => v.id === ev.venueId)?.name || '';
          const cat = store.categories.find((c) => c.id === ev.categoryId)?.name || '';
          const hay = `${ev.title} ${ev.description} ${ev.organizerName} ${venue} ${cat}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))
      .map(enrichEvent);

    return filtered;
  },

  async getEventById(eventId) {
    await delay();
    const ev = store.events.find((e) => e.id === eventId);
    if (!ev) return null;
    return enrichEvent(ev);
  },

  async checkVenueClash(params) {
    // Instant helper (can be debounced by UI)
    return detectVenueClash(params);
  },

  async getOrganizerEvents(organizerId) {
    await delay();
    return store.events
      .filter((e) => e.organizerId === organizerId)
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`))
      .map(enrichEvent);
  },

  async createEvent(organizerUser, payload) {
    await delay();
    if (!organizerUser || organizerUser.role !== USER_ROLES.ORGANIZER || !organizerUser.organizerApproved) {
      throw new Error('Only approved organizers can create events.');
    }
    validateEventPayload(payload, { isNew: true });

    // New events ALWAYS start as Draft (invisible to public)
    const newEvent = {
      id: `ev-${store.nextEventSeq++}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      categoryId: payload.categoryId,
      venueId: payload.venueId,
      organizerId: organizerUser.id,
      organizerName: organizerUser.organization || organizerUser.name,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      seatLimit: Number(payload.seatLimit),
      registrationDeadline: payload.registrationDeadline,
      approvalRequired: Boolean(payload.approvalRequired),
      feeNote: payload.feeNote?.trim() || 'Free entry',
      status: EVENT_STATUS.DRAFT,
      featured: false,
      coverPalette: payload.coverPalette || 'indigo',
      coverImage: payload.coverImage?.trim() || '',
      createdAt: new Date().toISOString(),
    };

    store.events.unshift(newEvent);
    pushAudit({
      actorName: organizerUser.name,
      actorRole: 'Organizer',
      action: 'Created Draft Event',
      target: newEvent.title,
      details: `Scheduled for ${newEvent.date} (${newEvent.startTime}-${newEvent.endTime}).`,
    });
    emitChange();
    return enrichEvent(newEvent);
  },

  async updateEvent(organizerUser, eventId, payload) {
    await delay();
    const idx = store.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const existing = store.events[idx];

    if (organizerUser.role !== USER_ROLES.ADMIN && existing.organizerId !== organizerUser.id) {
      throw new Error('You do not have permission to edit this event.');
    }
    if (existing.status === EVENT_STATUS.COMPLETED || existing.status === EVENT_STATUS.CANCELLED) {
      throw new Error(`${existing.status} events cannot be edited.`);
    }

    validateEventPayload(payload, { isNew: false, existingEvent: existing });

    // If already published, re-run clash check!
    if (existing.status === EVENT_STATUS.PUBLISHED) {
      const clash = detectVenueClash({
        venueId: payload.venueId,
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        excludeEventId: existing.id,
      });
      if (clash) {
        const err = new Error(clash.message);
        err.clash = clash;
        throw err;
      }
    }

    store.events[idx] = {
      ...existing,
      title: payload.title.trim(),
      description: payload.description.trim(),
      categoryId: payload.categoryId,
      venueId: payload.venueId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      seatLimit: Number(payload.seatLimit),
      registrationDeadline: payload.registrationDeadline,
      approvalRequired: Boolean(payload.approvalRequired),
      feeNote: payload.feeNote?.trim() || existing.feeNote,
      coverPalette: payload.coverPalette || existing.coverPalette,
      coverImage:
        payload.coverImage !== undefined ? payload.coverImage.trim() : existing.coverImage || '',
    };

    const notifiedWaitlist = notifyWaitlistIfSpotOpened(store.events[idx]);

    pushAudit({
      actorName: organizerUser.name,
      actorRole: organizerUser.role === USER_ROLES.ADMIN ? 'Admin' : 'Organizer',
      action: 'Updated Event',
      target: store.events[idx].title,
      details:
        notifiedWaitlist.length > 0
          ? `Updated schedule/capacity details; notified ${notifiedWaitlist.length} waitlisted attendee(s).`
          : `Updated schedule/capacity details.`,
    });
    emitChange();
    return enrichEvent(store.events[idx]);
  },

  async publishEvent(actorUser, eventId) {
    await delay();
    const idx = store.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const ev = store.events[idx];
    if (ev.status !== EVENT_STATUS.DRAFT) {
      throw new Error(`Only Draft events can be published (current status: ${ev.status}).`);
    }

    // Re-run venue/time clash check upon publishing
    const clash = detectVenueClash({
      venueId: ev.venueId,
      date: ev.date,
      startTime: ev.startTime,
      endTime: ev.endTime,
      excludeEventId: ev.id,
    });
    if (clash) {
      const err = new Error(clash.message);
      err.clash = clash;
      throw err;
    }

    const venue = store.venues.find((v) => v.id === ev.venueId);
    if (venue && ev.seatLimit > venue.capacity) {
      throw new Error(`Seat limit (${ev.seatLimit}) exceeds ${venue.name} capacity (${venue.capacity}).`);
    }

    store.events[idx] = { ...ev, status: EVENT_STATUS.PUBLISHED };
    pushAudit({
      actorName: actorUser.name,
      actorRole: actorUser.role === USER_ROLES.ADMIN ? 'Admin' : 'Organizer',
      action: 'Published Event',
      target: ev.title,
      details: `Passed clash check and published to campus catalog.`,
    });
    emitChange();
    return enrichEvent(store.events[idx]);
  },

  async unpublishEvent(adminUser, eventId) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Only administrators can unpublish events.');
    const idx = store.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const ev = store.events[idx];
    if (ev.status !== EVENT_STATUS.PUBLISHED) {
      throw new Error('Only Published events can be unpublished back to Draft.');
    }
    store.events[idx] = { ...ev, status: EVENT_STATUS.DRAFT };
    pushNotification({
      userId: ev.organizerId,
      title: 'Event returned to Draft',
      message: `"${ev.title}" was unpublished by an administrator for review.`,
      type: 'warning',
      link: `/organizer/events/${ev.id}`,
    });
    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: 'Unpublished Event',
      target: ev.title,
      details: 'Moved published event back to Draft.',
    });
    emitChange();
    return enrichEvent(store.events[idx]);
  },

  async cancelEvent(actorUser, eventId, reason = 'Cancelled by event organizer') {
    await delay();
    const idx = store.events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error('Event not found.');
    const ev = store.events[idx];
    if (actorUser.role !== USER_ROLES.ADMIN && ev.organizerId !== actorUser.id) {
      throw new Error('You do not have permission to cancel this event.');
    }
    if (ev.status === EVENT_STATUS.COMPLETED || ev.status === EVENT_STATUS.CANCELLED) {
      throw new Error(`Event is already ${ev.status}.`);
    }

    store.events[idx] = { ...ev, status: EVENT_STATUS.CANCELLED };

    // Cascade: cancel every active (Pending / Approved) registration and notify each attendee
    let cancelledCount = 0;
    const simulatedEmails = [];
    store.registrations = store.registrations.map((reg) => {
      if (reg.eventId === eventId && (reg.status === REG_STATUS.PENDING || reg.status === REG_STATUS.APPROVED)) {
        cancelledCount += 1;
        const attendee = store.users.find((u) => u.id === reg.userId);
        pushNotification({
          userId: reg.userId,
          title: 'Event cancelled',
          message: `"${ev.title}" has been cancelled (${reason}). Your registration ${reg.reference} was cancelled.`,
          type: 'error',
          link: `/attendee/registrations/${reg.id}`,
        });
        if (attendee) simulatedEmails.push(attendee.email);
        return {
          ...reg,
          status: REG_STATUS.CANCELLED,
          reason,
          updatedAt: new Date().toISOString(),
        };
      }
      return reg;
    });

    // Clean up any pending reminders for cancelled event
    store.reminders = store.reminders.filter((r) => r.eventId !== eventId);
    saveStoredReminders(store.reminders);

    // Notify and close any active waitlist entries for cancelled event
    store.waitlist
      .filter((w) => w.eventId === eventId && (w.status === 'Waiting' || w.status === 'Notified'))
      .forEach((w) => {
        pushNotification({
          userId: w.userId,
          title: 'Waitlist closed — event cancelled',
          message: `"${ev.title}" was cancelled (${reason}). Your waitlist entry has been closed.`,
          type: 'error',
          link: `/events/${ev.id}`,
        });
      });
    store.waitlist = store.waitlist.filter((w) => w.eventId !== eventId);
    saveStoredWaitlist(store.waitlist);

    pushAudit({
      actorName: actorUser.name,
      actorRole: actorUser.role === USER_ROLES.ADMIN ? 'Admin' : 'Organizer',
      action: 'Cancelled Event',
      target: ev.title,
      details: `${reason}. Automatically cancelled ${cancelledCount} active registration(s).`,
    });
    emitChange();
    return {
      event: enrichEvent(store.events[idx]),
      cancelledRegistrations: cancelledCount,
      emailSimulated:
        simulatedEmails.length > 0
          ? `Cancellation notice queued for ${simulatedEmails.length} attendee(s)`
          : undefined,
    };
  },

  // ---- Registrations ----
  async getMyRegistrations(userId) {
    await delay();
    return store.registrations
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(enrichRegistration);
  },

  async getRegistrationById(regId) {
    await delay();
    const reg = store.registrations.find((r) => r.id === regId);
    return reg ? enrichRegistration(reg) : null;
  },

  async getUserEventRegistration(userId, eventId) {
    await delay();
    if (!userId) return null;
    const matches = store.registrations
      .filter((r) => r.userId === userId && r.eventId === eventId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ? enrichRegistration(matches[0]) : null;
  },

  async registerForEvent(user, eventId) {
    const lockKey = `${user?.id}:${eventId}`;
    if (inFlightRegistrations.has(lockKey)) {
      throw new Error('Registration request already in progress.');
    }
    inFlightRegistrations.add(lockKey);

    try {
      await delay();
      if (!user || user.role === USER_ROLES.GUEST) {
        throw new Error('Please sign in to register for this event.');
      }
      const ev = store.events.find((e) => e.id === eventId);
      if (!ev) throw new Error('Event not found.');

      if (ev.status !== EVENT_STATUS.PUBLISHED) {
        throw new Error(`Registration is unavailable because this event is ${ev.status}.`);
      }
      if (isRegistrationDeadlinePassed(ev)) {
        throw new Error('The registration deadline for this event has passed.');
      }

      const existingForEvent = store.registrations.filter(
        (r) => r.userId === user.id && r.eventId === eventId
      );

      // Rule: Rejected can NEVER re-register
      if (existingForEvent.some((r) => r.status === REG_STATUS.REJECTED)) {
        throw new Error('Your previous registration was rejected by the organizer and cannot be resubmitted.');
      }

      // Rule: One Pending/Approved registration per attendee per event
      if (
        existingForEvent.some(
          (r) => r.status === REG_STATUS.PENDING || r.status === REG_STATUS.APPROVED
        )
      ) {
        throw new Error('You are already registered.');
      }

      // Rule: Seats in use = Pending + Approved
      const inUse = countActiveSeats(eventId);
      if (inUse >= ev.seatLimit) {
        throw new Error('This event is full. No seats remaining.');
      }

      const status = ev.approvalRequired ? REG_STATUS.PENDING : REG_STATUS.APPROVED;
      const refNum = String(store.nextRegSeq).padStart(4, '0');
      const newReg = {
        id: `reg-${store.nextRegSeq++}`,
        reference: `R-${refNum}`,
        eventId,
        userId: user.id,
        status,
        attendance: ATTENDANCE_STATUS.UNMARKED,
        reason: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.registrations.unshift(newReg);

      // Remove user from waitlist if they claimed an opened seat
      const prevWaitlistLen = store.waitlist.length;
      store.waitlist = store.waitlist.filter(
        (w) => !(w.userId === user.id && w.eventId === eventId)
      );
      if (store.waitlist.length !== prevWaitlistLen) {
        saveStoredWaitlist(store.waitlist);
      }

      pushNotification({
        userId: user.id,
        title: status === REG_STATUS.PENDING ? 'Registration submitted' : 'Registration confirmed',
        message:
          status === REG_STATUS.PENDING
            ? `Your request (${newReg.reference}) for "${ev.title}" is pending organizer approval.`
            : `Your seat (${newReg.reference}) for "${ev.title}" is confirmed.`,
        type: status === REG_STATUS.PENDING ? 'warning' : 'success',
        link: `/attendee/registrations/${newReg.id}`,
      });

      if (status === REG_STATUS.PENDING) {
        pushNotification({
          userId: ev.organizerId,
          title: 'New registration awaiting approval',
          message: `${user.name} requested a seat (${newReg.reference}) for "${ev.title}".`,
          type: 'info',
          link: `/organizer/events/${ev.id}`,
        });
      }

      emitChange();
      return {
        registration: enrichRegistration(newReg),
        emailSimulated: `Confirmation email queued for ${user.email}`,
      };
    } finally {
      inFlightRegistrations.delete(lockKey);
    }
  },

  async cancelRegistration(user, regId) {
    await delay();
    const idx = store.registrations.findIndex((r) => r.id === regId);
    if (idx === -1) throw new Error('Registration not found.');
    const reg = store.registrations[idx];
    if (reg.userId !== user.id) throw new Error('You can only cancel your own registration.');

    if (reg.status !== REG_STATUS.PENDING && reg.status !== REG_STATUS.APPROVED) {
      throw new Error(`Cannot cancel a registration with status ${reg.status}.`);
    }

    const ev = store.events.find((e) => e.id === reg.eventId);
    if (ev && hasEventStarted(ev)) {
      throw new Error('Registrations cannot be cancelled after the event has started.');
    }

    store.registrations[idx] = {
      ...reg,
      status: REG_STATUS.CANCELLED,
      reason: 'Cancelled by attendee',
      updatedAt: new Date().toISOString(),
    };

    store.reminders = store.reminders.filter(
      (r) => !(r.userId === user.id && r.eventId === reg.eventId)
    );
    saveStoredReminders(store.reminders);

    pushNotification({
      userId: user.id,
      title: 'Registration cancelled',
      message: `Your registration ${reg.reference} for "${ev ? ev.title : 'Event'}" was cancelled.`,
      type: 'info',
      link: `/attendee/registrations/${reg.id}`,
    });

    const notifiedWaitlist = ev ? notifyWaitlistIfSpotOpened(ev) : [];

    emitChange();
    return {
      registration: enrichRegistration(store.registrations[idx]),
      notifiedWaitlistCount: notifiedWaitlist.length,
      emailSimulated: `Cancellation receipt queued for ${user.email}`,
    };
  },

  // ---- Organizer Registrations & Attendance ----
  async getEventRegistrations(eventId) {
    await delay();
    return store.registrations
      .filter((r) => r.eventId === eventId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(enrichRegistration);
  },

  async getOrganizerRegistrations(organizerId) {
    await delay();
    const orgEventIds = new Set(
      store.events.filter((e) => e.organizerId === organizerId).map((e) => e.id)
    );
    return store.registrations
      .filter((r) => orgEventIds.has(r.eventId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(enrichRegistration);
  },

  async reviewRegistration(organizerUser, regId, { decision, reason = '' }) {
    await delay();
    const idx = store.registrations.findIndex((r) => r.id === regId);
    if (idx === -1) throw new Error('Registration not found.');
    const reg = store.registrations[idx];
    const ev = store.events.find((e) => e.id === reg.eventId);
    if (!ev) throw new Error('Associated event not found.');
    if (organizerUser.role !== USER_ROLES.ADMIN && ev.organizerId !== organizerUser.id) {
      throw new Error('You do not have permission to review this registration.');
    }

    // Rule: Only Pending registrations can be approved or rejected
    if (reg.status !== REG_STATUS.PENDING) {
      throw new Error(`Only Pending registrations can be reviewed (current status: ${reg.status}).`);
    }

    const nextStatus = decision === 'approve' ? REG_STATUS.APPROVED : REG_STATUS.REJECTED;
    store.registrations[idx] = {
      ...reg,
      status: nextStatus,
      reason: nextStatus === REG_STATUS.REJECTED ? reason.trim() || 'Declined by organizer' : '',
      updatedAt: new Date().toISOString(),
    };

    const attendee = store.users.find((u) => u.id === reg.userId);
    pushNotification({
      userId: reg.userId,
      title: nextStatus === REG_STATUS.APPROVED ? 'Registration approved' : 'Registration rejected',
      message:
        nextStatus === REG_STATUS.APPROVED
          ? `Your seat (${reg.reference}) for "${ev.title}" has been approved.`
          : `Your registration (${reg.reference}) for "${ev.title}" was declined. ${store.registrations[idx].reason}`,
      type: nextStatus === REG_STATUS.APPROVED ? 'success' : 'error',
      link: `/attendee/registrations/${reg.id}`,
    });

    pushAudit({
      actorName: organizerUser.name,
      actorRole: 'Organizer',
      action: nextStatus === REG_STATUS.APPROVED ? 'Approved Registration' : 'Rejected Registration',
      target: `${reg.reference} (${attendee ? attendee.name : 'Attendee'})`,
      details: `${ev.title}${store.registrations[idx].reason ? ` — ${store.registrations[idx].reason}` : ''}`,
    });

    const notifiedWaitlist =
      nextStatus === REG_STATUS.REJECTED ? notifyWaitlistIfSpotOpened(ev) : [];

    emitChange();
    return {
      registration: enrichRegistration(store.registrations[idx]),
      notifiedWaitlistCount: notifiedWaitlist.length,
      emailSimulated: attendee ? `Decision email queued for ${attendee.email}` : undefined,
    };
  },

  async markAttendance(organizerUser, regId, attendanceStatus) {
    await delay();
    const idx = store.registrations.findIndex((r) => r.id === regId);
    if (idx === -1) throw new Error('Registration not found.');
    const reg = store.registrations[idx];
    const ev = store.events.find((e) => e.id === reg.eventId);
    if (!ev) throw new Error('Event not found.');
    if (organizerUser.role !== USER_ROLES.ADMIN && ev.organizerId !== organizerUser.id) {
      throw new Error('You do not have permission to mark attendance for this event.');
    }

    // Rule: Attendance only for Approved attendees and only AFTER event starts
    if (reg.status !== REG_STATUS.APPROVED) {
      throw new Error('Attendance can only be marked for Approved attendees.');
    }
    if (!hasEventStarted(ev)) {
      throw new Error('Attendance marking opens once the event start time is reached.');
    }

    store.registrations[idx] = {
      ...reg,
      attendance: attendanceStatus,
      checkedInAt:
        attendanceStatus === ATTENDANCE_STATUS.PRESENT ? reg.checkedInAt || new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString(),
    };
    emitChange();
    return enrichRegistration(store.registrations[idx]);
  },

  async checkInByQrCode(organizerUser, eventId, rawCode) {
    await delay();
    if (!organizerUser) {
      throw new Error('Organizer authentication required.');
    }
    const ev = store.events.find((e) => e.id === eventId);
    if (!ev) throw new Error('Selected event not found.');
    if (organizerUser.role !== USER_ROLES.ADMIN && ev.organizerId !== organizerUser.id) {
      throw new Error('You do not have permission to check in attendees for this event.');
    }

    const parsed = parseCheckInCode(rawCode);
    if (!parsed) {
      throw new Error('Unrecognized QR payload or registration code. Expected a CampusHub pass or reference like R-0004.');
    }

    if (parsed.eventId && parsed.eventId !== eventId) {
      const ticketEv = store.events.find((e) => e.id === parsed.eventId);
      throw new Error(
        `Wrong event pass: this QR code belongs to "${ticketEv ? ticketEv.title : parsed.eventId}", not "${ev.title}".`
      );
    }

    const idx = store.registrations.findIndex((r) => {
      if (r.eventId !== eventId) return false;
      if (parsed.regId && r.id.toLowerCase() === parsed.regId.toLowerCase()) return true;
      if (parsed.ref && r.reference.toUpperCase() === parsed.ref.toUpperCase()) return true;
      return false;
    });

    if (idx === -1) {
      const codeLabel = parsed.ref || parsed.regId;
      throw new Error(`No registration matching "${codeLabel}" was found for "${ev.title}".`);
    }

    const reg = store.registrations[idx];
    const attendee = store.users.find((u) => u.id === reg.userId);
    const attendeeName = attendee ? attendee.name : 'Attendee';

    if (reg.status !== REG_STATUS.APPROVED) {
      throw new Error(
        `Cannot check in ${attendeeName} (${reg.reference}): registration status is ${reg.status} (must be Approved).`
      );
    }

    if (!hasEventStarted(ev)) {
      throw new Error(
        `Check-in opens once "${ev.title}" starts (${ev.date} at ${ev.startTime}).`
      );
    }

    if (reg.attendance === ATTENDANCE_STATUS.PRESENT) {
      return {
        registration: enrichRegistration(reg),
        alreadyCheckedIn: true,
      };
    }

    const nowIso = new Date().toISOString();
    store.registrations[idx] = {
      ...reg,
      attendance: ATTENDANCE_STATUS.PRESENT,
      checkedInAt: nowIso,
      checkedInBy: organizerUser.name,
      updatedAt: nowIso,
    };

    pushNotification({
      userId: reg.userId,
      title: 'Checked in at venue',
      message: `Your attendance for "${ev.title}" (${reg.reference}) was recorded via QR check-in.`,
      type: 'success',
      link: `/attendee/registrations/${reg.id}`,
    });

    pushAudit({
      actorName: organizerUser.name,
      actorRole: organizerUser.role === USER_ROLES.ADMIN ? 'Admin' : 'Organizer',
      action: 'QR Check-In',
      target: `${reg.reference} (${attendeeName})`,
      details: `Marked Present at "${ev.title}" via QR pass scan.`,
    });

    emitChange();
    return {
      registration: enrichRegistration(store.registrations[idx]),
      alreadyCheckedIn: false,
    };
  },

  async generateParticipantCsv(eventId) {
    await delay();
    const regs = store.registrations
      .filter((r) => r.eventId === eventId)
      .map(enrichRegistration);

    // Rule: CSV contains ONLY name, email, registration status, attendance
    const header = ['Name', 'Email', 'Registration Status', 'Attendance'];
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = regs.map((r) => [
      escape(r.user?.name || 'Unknown'),
      escape(r.user?.email || ''),
      escape(r.status),
      escape(r.attendance),
    ]);
    return [header.join(','), ...rows.map((row) => row.join(','))].join('\n');
  },

  // ---- Notifications ----
  async getNotifications(userId) {
    await delay();
    return clone(
      store.notifications
        .filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    );
  },

  getUnreadCountSync(userId) {
    if (!userId) return 0;
    return store.notifications.filter((n) => n.userId === userId && !n.read).length;
  },

  async markNotificationRead(userId, notifId) {
    await delay();
    const idx = store.notifications.findIndex((n) => n.id === notifId && n.userId === userId);
    if (idx !== -1) {
      store.notifications[idx] = { ...store.notifications[idx], read: true };
      emitChange();
    }
    return true;
  },

  async markAllNotificationsRead(userId) {
    await delay();
    store.notifications = store.notifications.map((n) =>
      n.userId === userId ? { ...n, read: true } : n
    );
    emitChange();
    return true;
  },

  // ---- User-Specific Event Reminders ("Remind Me") ----
  async getUserReminders(userId) {
    await delay();
    if (!userId) return [];
    return clone(
      store.reminders
        .filter((r) => r.userId === userId)
        .sort((a, b) => a.remindAt.localeCompare(b.remindAt))
    );
  },

  async getUserEventReminder(userId, eventId) {
    await delay();
    if (!userId || !eventId) return null;
    const found = store.reminders.find((r) => r.userId === userId && r.eventId === eventId);
    return found ? clone(found) : null;
  },

  async scheduleEventReminder(user, eventId, leadMinutes) {
    await delay();
    if (!user?.id) throw new Error('Sign in to schedule event reminders.');
    const mins = Number(leadMinutes);
    if (mins !== 60 && mins !== 1440) {
      throw new Error('Choose either 1 hour or 24 hours before the event start time.');
    }

    const ev = store.events.find((e) => e.id === eventId);
    if (!ev) throw new Error('Event not found.');
    if (ev.status !== EVENT_STATUS.PUBLISHED) {
      throw new Error(`Reminders are only available for Published events.`);
    }
    if (hasEventStarted(ev)) {
      throw new Error('Cannot set a reminder for an event that has already started.');
    }

    const hasActiveReg = store.registrations.some(
      (r) =>
        r.userId === user.id &&
        r.eventId === eventId &&
        (r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.PENDING)
    );
    if (!hasActiveReg) {
      throw new Error('You must have an active registration for this event to set a reminder.');
    }

    const eventStartMs = getEventStartDate(ev).getTime();
    const remindAtMs = eventStartMs - mins * 60_000;
    const nowMs = Date.now();
    const leadLabel = mins === 60 ? '1 hour' : '24 hours';
    const deliveredImmediately = remindAtMs <= nowMs;

    const existingIdx = store.reminders.findIndex(
      (r) => r.userId === user.id && r.eventId === eventId
    );

    const record = {
      id: existingIdx !== -1 ? store.reminders[existingIdx].id : `rem-${store.nextReminderSeq++}`,
      userId: user.id,
      eventId,
      leadMinutes: mins,
      remindAt: new Date(remindAtMs).toISOString(),
      delivered: deliveredImmediately,
      createdAt: new Date().toISOString(),
    };

    if (existingIdx !== -1) {
      store.reminders[existingIdx] = record;
    } else {
      store.reminders.push(record);
    }
    saveStoredReminders(store.reminders);

    if (deliveredImmediately) {
      const venue = store.venues.find((v) => v.id === ev.venueId);
      pushNotification({
        userId: user.id,
        title: 'Upcoming event reminder',
        message: `"${ev.title}" starts within ${leadLabel} (${ev.date} at ${ev.startTime}${venue ? `, ${venue.name}` : ''}).`,
        type: 'info',
        link: `/events/${ev.id}`,
      });
    }

    emitChange();
    return {
      reminder: clone(record),
      deliveredImmediately,
    };
  },

  async removeEventReminder(user, eventId) {
    await delay();
    if (!user?.id) throw new Error('Sign in required.');
    const beforeLen = store.reminders.length;
    store.reminders = store.reminders.filter(
      (r) => !(r.userId === user.id && r.eventId === eventId)
    );
    if (store.reminders.length !== beforeLen) {
      saveStoredReminders(store.reminders);
      emitChange();
    }
    return true;
  },

  async processDueReminders(userId) {
    if (!userId) return [];
    const nowMs = Date.now();
    const triggered = [];
    let changed = false;

    store.reminders = store.reminders.map((rem) => {
      if (rem.userId !== userId || rem.delivered) return rem;
      const remindAtMs = new Date(rem.remindAt).getTime();
      if (Number.isNaN(remindAtMs) || remindAtMs > nowMs) return rem;

      const ev = store.events.find((e) => e.id === rem.eventId);
      const hasActiveReg = store.registrations.some(
        (r) =>
          r.userId === userId &&
          r.eventId === rem.eventId &&
          (r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.PENDING)
      );

      changed = true;
      if (!ev || ev.status !== EVENT_STATUS.PUBLISHED || !hasActiveReg) {
        return { ...rem, delivered: true };
      }

      const venue = store.venues.find((v) => v.id === ev.venueId);
      const leadLabel = rem.leadMinutes === 60 ? '1 hour' : '24 hours';
      const notif = pushNotification({
        userId,
        title: 'Upcoming event reminder',
        message: `Reminder (${leadLabel} before): "${ev.title}" on ${ev.date} at ${ev.startTime}${venue ? ` (${venue.name})` : ''}.`,
        type: 'info',
        link: `/events/${ev.id}`,
      });
      triggered.push(clone(notif));
      return { ...rem, delivered: true };
    });

    if (changed) {
      saveStoredReminders(store.reminders);
      emitChange();
    }
    return triggered;
  },

  getNextDueReminderMsSync(userId) {
    if (!userId) return null;
    const nowMs = Date.now();
    let earliestDelta = null;
    store.reminders.forEach((rem) => {
      if (rem.userId !== userId || rem.delivered) return;
      const ev = store.events.find((e) => e.id === rem.eventId);
      if (!ev || ev.status !== EVENT_STATUS.PUBLISHED) return;
      const remindAtMs = new Date(rem.remindAt).getTime();
      if (Number.isNaN(remindAtMs)) return;
      const delta = Math.max(0, remindAtMs - nowMs);
      if (earliestDelta === null || delta < earliestDelta) {
        earliestDelta = delta;
      }
    });
    return earliestDelta;
  },

  // ---- Event Waitlist Queue ----
  async getEventWaitlistStatus(eventId, userId = null) {
    await delay();
    const queue = getOrderedActiveWaitlist(eventId);
    if (!userId) {
      return { count: queue.length, queuePosition: null, entry: null };
    }
    const idx = queue.findIndex((w) => w.userId === userId);
    return {
      count: queue.length,
      queuePosition: idx === -1 ? null : idx + 1,
      entry: idx === -1 ? null : clone(queue[idx]),
    };
  },

  async getEventWaitlist(eventId) {
    await delay();
    const queue = getOrderedActiveWaitlist(eventId);
    return queue.map((w, idx) => {
      const user = store.users.find((u) => u.id === w.userId);
      return {
        ...clone(w),
        position: idx + 1,
        user: user
          ? {
              id: user.id,
              name: user.name,
              email: user.email,
              department: user.department,
              studentId: user.studentId || '',
            }
          : null,
      };
    });
  },

  async getUserWaitlist(userId) {
    await delay();
    if (!userId) return [];
    return store.waitlist
      .filter((w) => w.userId === userId && (w.status === 'Waiting' || w.status === 'Notified'))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((w) => {
        const ev = store.events.find((e) => e.id === w.eventId);
        const queue = getOrderedActiveWaitlist(w.eventId);
        const posIdx = queue.findIndex((item) => item.id === w.id);
        return {
          ...clone(w),
          queuePosition: posIdx === -1 ? null : posIdx + 1,
          totalWaiting: queue.length,
          event: ev ? enrichEvent(ev) : null,
        };
      });
  },

  async joinWaitlist(user, eventId) {
    await delay();
    if (!user?.id) throw new Error('Sign in to join the event waitlist.');
    const ev = store.events.find((e) => e.id === eventId);
    if (!ev) throw new Error('Event not found.');
    if (ev.status !== EVENT_STATUS.PUBLISHED) {
      throw new Error(`Waitlist is unavailable because this event is ${ev.status}.`);
    }
    if (hasEventStarted(ev)) {
      throw new Error('Cannot join the waitlist after the event has started.');
    }
    if (isRegistrationDeadlinePassed(ev)) {
      throw new Error('The registration deadline for this event has passed.');
    }

    const existingRegs = store.registrations.filter(
      (r) => r.userId === user.id && r.eventId === eventId
    );
    if (existingRegs.some((r) => r.status === REG_STATUS.REJECTED)) {
      throw new Error('Your previous registration was rejected and cannot join the waitlist.');
    }
    if (
      existingRegs.some(
        (r) => r.status === REG_STATUS.PENDING || r.status === REG_STATUS.APPROVED
      )
    ) {
      throw new Error('You already have an active registration for this event.');
    }

    const activeSeats = countActiveSeats(eventId);
    if (activeSeats < ev.seatLimit) {
      throw new Error('Seats are currently available — you can register directly.');
    }

    const existingQueue = getOrderedActiveWaitlist(eventId);
    const alreadyIdx = existingQueue.findIndex((w) => w.userId === user.id);
    if (alreadyIdx !== -1) {
      return {
        entry: clone(existingQueue[alreadyIdx]),
        position: alreadyIdx + 1,
        count: existingQueue.length,
      };
    }

    const entry = {
      id: `wl-${store.nextWaitlistSeq++}`,
      eventId,
      userId: user.id,
      status: 'Waiting',
      createdAt: new Date().toISOString(),
      notifiedAt: null,
    };
    store.waitlist.push(entry);
    saveStoredWaitlist(store.waitlist);

    const updatedQueue = getOrderedActiveWaitlist(eventId);
    const position = updatedQueue.findIndex((w) => w.id === entry.id) + 1;

    pushNotification({
      userId: user.id,
      title: 'Joined event waitlist',
      message: `You are #${position} on the waitlist for "${ev.title}". You will be notified automatically if a spot opens.`,
      type: 'info',
      link: `/events/${ev.id}`,
    });

    emitChange();
    return {
      entry: clone(entry),
      position,
      count: updatedQueue.length,
      emailSimulated: `Waitlist confirmation queued for ${user.email}`,
    };
  },

  async leaveWaitlist(user, eventId) {
    await delay();
    if (!user?.id) throw new Error('Sign in required.');
    const beforeLen = store.waitlist.length;
    store.waitlist = store.waitlist.filter(
      (w) => !(w.userId === user.id && w.eventId === eventId)
    );
    if (store.waitlist.length !== beforeLen) {
      saveStoredWaitlist(store.waitlist);
      emitChange();
    }
    return true;
  },

  // ---- Admin APIs ----
  async getAllUsers() {
    await delay();
    return clone(store.users).sort((a, b) => a.name.localeCompare(b.name));
  },

  async toggleUserActive(adminUser, targetUserId) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    if (adminUser.id === targetUserId) {
      throw new Error('Administrators cannot deactivate their own active account.');
    }
    const idx = store.users.findIndex((u) => u.id === targetUserId);
    if (idx === -1) throw new Error('User not found.');
    const nextActive = !store.users[idx].active;
    store.users[idx] = { ...store.users[idx], active: nextActive };

    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: nextActive ? 'Activated User' : 'Deactivated User',
      target: `${store.users[idx].name} (${store.users[idx].email})`,
      details: `Account status changed to ${nextActive ? 'Active' : 'Inactive'}.`,
    });
    emitChange();
    return clone(store.users[idx]);
  },

  async getPendingOrganizers() {
    await delay();
    return clone(
      store.users.filter(
        (u) => u.role === USER_ROLES.ORGANIZER && !u.organizerApproved && u.organizerStatus !== 'Rejected'
      )
    );
  },

  async reviewOrganizerApplication(adminUser, targetUserId, { approve, reason = '' }) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    const idx = store.users.findIndex((u) => u.id === targetUserId);
    if (idx === -1) throw new Error('Organizer applicant not found.');
    const target = store.users[idx];

    store.users[idx] = {
      ...target,
      organizerApproved: Boolean(approve),
      organizerStatus: approve ? 'Approved' : 'Rejected',
    };

    pushNotification({
      userId: target.id,
      title: approve ? 'Organizer application approved' : 'Organizer application declined',
      message: approve
        ? `Your organizer account for ${target.organization} is now active. You can create and publish campus events.`
        : `Your organizer request for ${target.organization} was declined. ${reason || ''}`,
      type: approve ? 'success' : 'error',
      link: '/organizer',
    });

    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: approve ? 'Approved Organizer' : 'Rejected Organizer',
      target: `${target.name} (${target.organization})`,
      details: reason || (approve ? 'Granted organizer publishing permissions.' : 'Declined application.'),
    });
    emitChange();
    return {
      user: clone(store.users[idx]),
      emailSimulated: `Organizer decision email queued for ${target.email}`,
    };
  },

  async getAllEventsAdmin() {
    await delay();
    return store.events
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`))
      .map(enrichEvent);
  },

  async saveVenue(adminUser, venuePayload) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    const cap = Number(venuePayload.capacity);
    if (!venuePayload.name?.trim()) throw new Error('Venue name is required.');
    if (!Number.isInteger(cap) || cap <= 0) throw new Error('Capacity must be a positive integer.');

    if (venuePayload.id) {
      const idx = store.venues.findIndex((v) => v.id === venuePayload.id);
      if (idx === -1) throw new Error('Venue not found.');
      store.venues[idx] = {
        ...store.venues[idx],
        name: venuePayload.name.trim(),
        building: venuePayload.building?.trim() || store.venues[idx].building,
        capacity: cap,
        facilities: venuePayload.facilities?.trim() || store.venues[idx].facilities,
      };
      pushAudit({
        actorName: adminUser.name,
        actorRole: 'Admin',
        action: 'Updated Venue',
        target: store.venues[idx].name,
        details: `Capacity set to ${cap}.`,
      });
      emitChange();
      return clone(store.venues[idx]);
    }

    const created = {
      id: `v-${store.nextVenueSeq++}`,
      name: venuePayload.name.trim(),
      building: venuePayload.building?.trim() || 'Main Campus',
      capacity: cap,
      facilities: venuePayload.facilities?.trim() || 'Standard AV setup',
      active: true,
    };
    store.venues.push(created);
    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: 'Added Venue',
      target: created.name,
      details: `Added with capacity ${cap}.`,
    });
    emitChange();
    return clone(created);
  },

  async toggleVenueActive(adminUser, venueId) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    const idx = store.venues.findIndex((v) => v.id === venueId);
    if (idx === -1) throw new Error('Venue not found.');
    const nextActive = !store.venues[idx].active;
    store.venues[idx] = { ...store.venues[idx], active: nextActive };
    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: nextActive ? 'Reactivated Venue' : 'Deactivated Venue',
      target: store.venues[idx].name,
      details: 'Venues are deactivated rather than deleted to preserve event history.',
    });
    emitChange();
    return clone(store.venues[idx]);
  },

  async saveCategory(adminUser, catPayload) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    if (!catPayload.name?.trim()) throw new Error('Category name is required.');

    if (catPayload.id) {
      const idx = store.categories.findIndex((c) => c.id === catPayload.id);
      if (idx === -1) throw new Error('Category not found.');
      store.categories[idx] = {
        ...store.categories[idx],
        name: catPayload.name.trim(),
        description: catPayload.description?.trim() || store.categories[idx].description,
      };
      pushAudit({
        actorName: adminUser.name,
        actorRole: 'Admin',
        action: 'Updated Category',
        target: store.categories[idx].name,
        details: 'Updated category metadata.',
      });
      emitChange();
      return clone(store.categories[idx]);
    }

    const created = {
      id: `c-${store.nextCatSeq++}`,
      name: catPayload.name.trim(),
      description: catPayload.description?.trim() || 'Campus event category',
      active: true,
    };
    store.categories.push(created);
    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: 'Added Category',
      target: created.name,
      details: 'Created new event category.',
    });
    emitChange();
    return clone(created);
  },

  async toggleCategoryActive(adminUser, catId) {
    await delay();
    if (adminUser.role !== USER_ROLES.ADMIN) throw new Error('Admin access required.');
    const idx = store.categories.findIndex((c) => c.id === catId);
    if (idx === -1) throw new Error('Category not found.');
    const nextActive = !store.categories[idx].active;
    store.categories[idx] = { ...store.categories[idx], active: nextActive };
    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: nextActive ? 'Reactivated Category' : 'Deactivated Category',
      target: store.categories[idx].name,
      details: 'Categories are deactivated rather than deleted to preserve historical reports.',
    });
    emitChange();
    return clone(store.categories[idx]);
  },

  async getSystemReports() {
    await delay();
    const eventsByStatus = Object.values(EVENT_STATUS).map((status) => ({
      status,
      count: store.events.filter((e) => e.status === status).length,
    }));
    const regsByStatus = Object.values(REG_STATUS).map((status) => ({
      status,
      count: store.registrations.filter((r) => r.status === status).length,
    }));
    const eventsByCategory = store.categories.map((cat) => ({
      name: cat.name,
      events: store.events.filter((e) => e.categoryId === cat.id).length,
      registrations: store.registrations.filter((r) => {
        const ev = store.events.find((e) => e.id === r.eventId);
        return ev && ev.categoryId === cat.id && (r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.PENDING);
      }).length,
    }));

    const approvedRegs = store.registrations.filter((r) => r.status === REG_STATUS.APPROVED);
    const presentCount = approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length;
    const absentCount = approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.ABSENT).length;

    return {
      totals: {
        users: store.users.length,
        activeUsers: store.users.filter((u) => u.active).length,
        pendingOrganizers: store.users.filter(
          (u) => u.role === USER_ROLES.ORGANIZER && !u.organizerApproved && u.organizerStatus !== 'Rejected'
        ).length,
        events: store.events.length,
        registrations: store.registrations.length,
        presentCount,
        absentCount,
      },
      eventsByStatus,
      regsByStatus,
      eventsByCategory,
    };
  },

  async getAuditLog() {
    await delay();
    return clone(store.auditLog);
  },

  async getAdminDashboardSummary(adminUser) {
    await delay();
    if (!adminUser || adminUser.role !== USER_ROLES.ADMIN || adminUser.active === false) {
      throw new Error('Administrator access is required to view admin dashboard metrics.');
    }

    const totalRegs = store.registrations.length;
    const approvedRegs = store.registrations.filter((r) => r.status === REG_STATUS.APPROVED);
    const pendingRegsCount = store.registrations.filter((r) => r.status === REG_STATUS.PENDING).length;
    const rejectedRegsCount = store.registrations.filter((r) => r.status === REG_STATUS.REJECTED).length;
    const cancelledRegsCount = store.registrations.filter((r) => r.status === REG_STATUS.CANCELLED).length;

    const presentCount = approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length;
    const absentCount = approvedRegs.filter((r) => r.attendance === ATTENDANCE_STATUS.ABSENT).length;
    const unmarkedCount = Math.max(0, approvedRegs.length - presentCount - absentCount);
    const activeWaitlistCount = store.waitlist.filter(
      (w) => w.status === 'Waiting' || w.status === 'Notified'
    ).length;

    const regsByStatus = Object.values(REG_STATUS).map((status) => {
      const count = store.registrations.filter((r) => r.status === status).length;
      return {
        status,
        count,
        share: totalRegs > 0 ? Math.round((count / totalRegs) * 100) : 0,
      };
    });

    const eventsByStatus = Object.values(EVENT_STATUS).map((status) => ({
      status,
      count: store.events.filter((e) => e.status === status).length,
    }));

    const pendingOrganizers = store.users
      .filter(
        (u) => u.role === USER_ROLES.ORGANIZER && !u.organizerApproved && u.organizerStatus !== 'Rejected'
      )
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        organization: u.organization,
        department: u.department,
        organizerStatus: u.organizerStatus || 'Pending',
        createdAt: u.createdAt,
      }));

    const approvedOrganizersCount = store.users.filter(
      (u) => u.role === USER_ROLES.ORGANIZER && u.organizerApproved
    ).length;
    const rejectedOrganizersCount = store.users.filter(
      (u) => u.role === USER_ROLES.ORGANIZER && u.organizerStatus === 'Rejected'
    ).length;

    const nowMs = Date.now();
    const oneDayAgoMs = nowMs - 24 * 60 * 60 * 1000;
    const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;

    let last24HoursCount = 0;
    let last7DaysCount = 0;
    const byRole = { Admin: 0, Organizer: 0, Other: 0 };
    const actionCounts = new Map();

    store.auditLog.forEach((entry) => {
      const ts = new Date(entry.timestamp).getTime();
      if (!Number.isNaN(ts)) {
        if (ts >= oneDayAgoMs) last24HoursCount += 1;
        if (ts >= sevenDaysAgoMs) last7DaysCount += 1;
      }
      if (entry.actorRole === 'Admin') byRole.Admin += 1;
      else if (entry.actorRole === 'Organizer') byRole.Organizer += 1;
      else byRole.Other += 1;

      const actionName = entry.action || 'System Event';
      actionCounts.set(actionName, (actionCounts.get(actionName) || 0) + 1);
    });

    const totalAudit = store.auditLog.length;
    const topActions = Array.from(actionCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([action, count]) => ({
        action,
        count,
        share: totalAudit > 0 ? Math.round((count / totalAudit) * 100) : 0,
      }));

    return {
      totals: {
        users: store.users.length,
        activeUsers: store.users.filter((u) => u.active).length,
        inactiveUsers: store.users.filter((u) => !u.active).length,
        events: store.events.length,
        publishedEvents: store.events.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length,
        draftEvents: store.events.filter((e) => e.status === EVENT_STATUS.DRAFT).length,
        activeVenues: store.venues.filter((v) => v.active).length,
        activeCategories: store.categories.filter((c) => c.active).length,
        pendingOrganizers: pendingOrganizers.length,
        approvedOrganizers: approvedOrganizersCount,
        rejectedOrganizers: rejectedOrganizersCount,
      },
      registrationStats: {
        total: totalRegs,
        approved: approvedRegs.length,
        pending: pendingRegsCount,
        rejected: rejectedRegsCount,
        cancelled: cancelledRegsCount,
        activeSeats: approvedRegs.length + pendingRegsCount,
        presentCount,
        absentCount,
        unmarkedCount,
        waitlistCount: activeWaitlistCount,
        approvalRate: totalRegs > 0 ? Math.round((approvedRegs.length / totalRegs) * 100) : 0,
        attendanceRate:
          approvedRegs.length > 0 ? Math.round((presentCount / approvedRegs.length) * 100) : 0,
        byStatus: regsByStatus,
      },
      eventsByStatus,
      pendingOrganizers,
      auditSummary: {
        totalEntries: totalAudit,
        last24HoursCount,
        last7DaysCount,
        byRole,
        distinctActionsCount: actionCounts.size,
        topActions,
        latestTimestamp: store.auditLog[0]?.timestamp || null,
      },
      recentAudit: clone(store.auditLog.slice(0, 6)),
    };
  },

  async getArchivalExportData(adminUser, { scopeLabel = 'Full System Audit Log & Event History', note = '' } = {}) {
    await delay();
    if (!adminUser || adminUser.role !== USER_ROLES.ADMIN) {
      throw new Error('Administrator access is required to export system archives.');
    }

    pushAudit({
      actorName: adminUser.name,
      actorRole: 'Admin',
      action: 'Exported Archival PDF',
      target: scopeLabel,
      details: note?.trim()
        ? `Generated university record-keeping PDF archive. Note: ${note.trim()}`
        : 'Generated official PDF archive of system audit log and campus event history.',
    });
    emitChange();

    const enrichedEvents = [...store.events]
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`))
      .map((ev) => {
        const base = enrichEvent(ev);
        const evRegs = store.registrations.filter((r) => r.eventId === ev.id);
        const approvedCount = evRegs.filter((r) => r.status === REG_STATUS.APPROVED).length;
        const pendingCount = evRegs.filter((r) => r.status === REG_STATUS.PENDING).length;
        const presentCount = evRegs.filter(
          (r) => r.status === REG_STATUS.APPROVED && r.attendance === ATTENDANCE_STATUS.PRESENT
        ).length;
        return {
          ...base,
          approvedCount,
          pendingCount,
          presentCount,
        };
      });

    const approvedTotal = store.registrations.filter((r) => r.status === REG_STATUS.APPROVED);
    const presentTotal = approvedTotal.filter(
      (r) => r.attendance === ATTENDANCE_STATUS.PRESENT
    ).length;

    return {
      generatedAt: new Date().toISOString(),
      generatedBy: {
        name: adminUser.name,
        email: adminUser.email,
        department: adminUser.department || 'Directorate of Student Affairs',
        organization: adminUser.organization || 'Sukkur IBA Administration',
      },
      auditLog: clone(store.auditLog),
      events: enrichedEvents,
      summary: {
        totalEvents: enrichedEvents.length,
        publishedEvents: enrichedEvents.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length,
        completedEvents: enrichedEvents.filter((e) => e.status === EVENT_STATUS.COMPLETED).length,
        cancelledEvents: enrichedEvents.filter((e) => e.status === EVENT_STATUS.CANCELLED).length,
        draftEvents: enrichedEvents.filter((e) => e.status === EVENT_STATUS.DRAFT).length,
        totalRegistrations: store.registrations.length,
        presentCount: presentTotal,
        activeUsers: store.users.filter((u) => u.active).length,
        totalAuditEntries: store.auditLog.length,
      },
    };
  },
};
