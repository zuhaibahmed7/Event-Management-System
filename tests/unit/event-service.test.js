import { beforeEach, describe, expect, test } from '@jest/globals';
import { EVENT_STATUS, REG_STATUS, USER_ROLES } from '../../server/config/constants.js';
import { resetMemoryState } from '../../server/data-access/memory-store.js';
import { findUserById } from '../../server/data-access/user-repository.js';
import {
  cancelEvent,
  createEvent,
  detectVenueClash,
  listPublicEvents,
  publishEvent,
  updateEvent,
} from '../../server/services/event-service.js';
import { listMyRegistrations, registerForEvent } from '../../server/services/registration-service.js';

describe('event-service business rules', () => {
  let organizer;
  let otherOrganizer;
  let admin;
  let attendee;

  beforeEach(async () => {
    resetMemoryState();
    organizer = await findUserById(2);
    otherOrganizer = { id: 99, role: USER_ROLES.ORGANIZER, organizerApproved: true };
    admin = await findUserById(1);
    attendee = await findUserById(4);
  });

  test('detectVenueClash flags overlapping published event and allows back-to-back slots', async () => {
    const overlap = await detectVenueClash({
      venueId: 3,
      date: '2026-12-05',
      startTime: '11:00',
      endTime: '13:00',
    });
    expect(overlap).not.toBeNull();
    expect(overlap.conflictingEventId).toBe(1);

    const backToBack = await detectVenueClash({
      venueId: 3,
      date: '2026-12-05',
      startTime: '14:00',
      endTime: '16:00',
    });
    expect(backToBack).toBeNull();
  });

  test('detectVenueClash ignores Draft events, different venues, and excludeEventId', async () => {
    const draftSlot = await detectVenueClash({
      venueId: 2,
      date: '2026-12-18',
      startTime: '11:30',
      endTime: '12:30',
    });
    expect(draftSlot).toBeNull();

    const excluded = await detectVenueClash({
      venueId: 3,
      date: '2026-12-05',
      startTime: '10:00',
      endTime: '12:00',
      excludeEventId: 1,
    });
    expect(excluded).toBeNull();
  });

  test('createEvent enforces venue capacity boundary and date/deadline rules', async () => {
    const valid = await createEvent(organizer, {
      title: 'Boundary Capacity Event',
      description: 'Valid event matching Innovation Lab 204 max capacity of 40.',
      venueId: 3,
      categoryId: 2,
      date: '2026-12-20',
      startTime: '10:00',
      endTime: '12:00',
      seatLimit: 40,
      registrationDeadline: '2026-12-19T23:59:00Z',
      approvalRequired: false,
    });
    expect(valid.status).toBe(EVENT_STATUS.DRAFT);
    expect(valid.seatLimit).toBe(40);

    await expect(
      createEvent(organizer, {
        title: 'Over Capacity Event',
        description: 'Exceeds Innovation Lab 204 capacity by one seat.',
        venueId: 3,
        categoryId: 2,
        date: '2026-12-21',
        startTime: '10:00',
        endTime: '12:00',
        seatLimit: 41,
        registrationDeadline: '2026-12-20T23:59:00Z',
        approvalRequired: false,
      })
    ).rejects.toThrow(/exceed venue capacity/i);

    await expect(
      createEvent(organizer, {
        title: 'Past Date Event',
        description: 'Should fail because event date is in the past.',
        venueId: 3,
        categoryId: 2,
        date: '2020-01-01',
        startTime: '10:00',
        endTime: '12:00',
        seatLimit: 10,
        registrationDeadline: '2019-12-31T23:59:00Z',
        approvalRequired: false,
      })
    ).rejects.toThrow(/past/i);
  });

  test('publishEvent rejects clashing slot and allows clean slot', async () => {
    const clashingDraft = await createEvent(organizer, {
      title: 'Clashing Draft Workshop',
      description: 'Overlaps Event 1 on 2026-12-05 at Venue 3.',
      venueId: 3,
      categoryId: 2,
      date: '2026-12-05',
      startTime: '10:30',
      endTime: '11:30',
      seatLimit: 10,
      registrationDeadline: '2026-12-04T20:00:00Z',
      approvalRequired: false,
    });

    await expect(publishEvent(organizer, clashingDraft.id)).rejects.toThrow(/clash/i);

    const published = await publishEvent(organizer, 5);
    expect(published.status).toBe(EVENT_STATUS.PUBLISHED);
  });

  test('updateEvent prevents dropping seatLimit below active registrations and blocks unauthorized edits', async () => {
    await registerForEvent(attendee, 2, new Date('2026-11-29T10:00:00Z'));

    await expect(
      updateEvent(organizer, 2, {
        title: 'REST API Security Lab',
        description: 'Practical workshop covering parameterized SQL and session hardening.',
        venueId: 3,
        categoryId: 2,
        date: '2026-12-05',
        startTime: '12:00',
        endTime: '14:00',
        seatLimit: 0,
        registrationDeadline: '2026-12-04T23:59:00Z',
        approvalRequired: false,
      })
    ).rejects.toThrow(/below 1 active/i);

    await expect(
      updateEvent(otherOrganizer, 2, {
        title: 'Hijacked Title',
        description: 'Unauthorized organizer trying to modify event.',
        venueId: 3,
        categoryId: 2,
        date: '2026-12-05',
        startTime: '12:00',
        endTime: '14:00',
        seatLimit: 5,
        registrationDeadline: '2026-12-04T23:59:00Z',
        approvalRequired: false,
      })
    ).rejects.toThrow(/permission/i);
  });

  test('cancelEvent cascades cancellation to active registrations and listPublicEvents filters cleanly', async () => {
    await registerForEvent(attendee, 1, new Date('2026-11-29T10:00:00Z'));
    const result = await cancelEvent(admin, 1, 'Auditorium maintenance');
    expect(result.event.status).toBe(EVENT_STATUS.CANCELLED);
    expect(result.cancelledRegistrations).toBe(1);

    const myRegs = await listMyRegistrations(attendee.id);
    expect(myRegs[0].status).toBe(REG_STATUS.CANCELLED);

    const publicList = await listPublicEvents({ query: 'Security' });
    expect(publicList.some((e) => e.id === 2)).toBe(true);
    expect(publicList.some((e) => e.id === 1)).toBe(false);
  });
});
