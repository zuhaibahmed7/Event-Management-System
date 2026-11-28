import { beforeEach, describe, expect, test } from '@jest/globals';
import { ATTENDANCE_STATUS, REG_STATUS } from '../../server/config/constants.js';
import { resetMemoryState } from '../../server/data-access/memory-store.js';
import { findUserById } from '../../server/data-access/user-repository.js';
import {
  cancelRegistration,
  listEventRegistrationsForActor,
  markAttendance,
  registerForEvent,
  reviewRegistration,
} from '../../server/services/registration-service.js';

describe('registration-service business rules', () => {
  let organizer;
  let attendee1;
  let attendee2;
  let attendee3;

  beforeEach(async () => {
    resetMemoryState();
    organizer = await findUserById(2);
    attendee1 = await findUserById(4);
    attendee2 = await findUserById(5);
    attendee3 = await findUserById(6);
  });

  test('enforces capacity=1 boundary and serializes concurrent last-seat registrations', async () => {
    const now = new Date('2026-11-29T10:00:00Z');
    const results = await Promise.allSettled([
      registerForEvent(attendee1, 2, now),
      registerForEvent(attendee2, 2, now),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason.message).toMatch(/full/i);
  });

  test('blocks duplicate registration, blocks Rejected re-register, allows Cancelled re-register', async () => {
    const now = new Date('2026-11-29T10:00:00Z');
    const created = await registerForEvent(attendee1, 1, now);
    expect(created.status).toBe(REG_STATUS.APPROVED);

    await expect(registerForEvent(attendee1, 1, now)).rejects.toThrow(/already registered/i);

    // attendee2 (id=5) has REJECTED registration on event 3
    await expect(registerForEvent(attendee2, 3, now)).rejects.toThrow(/rejected/i);

    // attendee3 (id=6) has CANCELLED registration on event 3 -> allowed to re-register
    const reReg = await registerForEvent(attendee3, 3, now);
    expect(reReg.status).toBe(REG_STATUS.PENDING);
  });

  test('blocks registration for draft events and closed deadlines', async () => {
    await expect(registerForEvent(attendee1, 5, new Date('2026-11-29T10:00:00Z'))).rejects.toThrow(
      /Draft/i
    );
    await expect(registerForEvent(attendee1, 1, new Date('2026-12-05T09:00:00Z'))).rejects.toThrow(
      /deadline/i
    );
  });

  test('cancelRegistration works before start and blocks after event start', async () => {
    const reg = await registerForEvent(attendee1, 1, new Date('2026-11-29T10:00:00Z'));
    const cancelled = await cancelRegistration(attendee1, reg.id, new Date('2026-11-30T10:00:00Z'));
    expect(cancelled.status).toBe(REG_STATUS.CANCELLED);

    // Event 4 started on 2026-11-15; reg id=3 belongs to attendee1
    await expect(
      cancelRegistration(attendee1, 3, new Date('2026-11-29T10:00:00Z'))
    ).rejects.toThrow(/already|started/i);
  });

  test('reviewRegistration approves Pending and blocks non-Pending review', async () => {
    const pendingReg = await registerForEvent(attendee1, 3, new Date('2026-11-29T10:00:00Z'));
    expect(pendingReg.status).toBe(REG_STATUS.PENDING);

    const approved = await reviewRegistration(organizer, pendingReg.id, { decision: 'approve' });
    expect(approved.status).toBe(REG_STATUS.APPROVED);

    await expect(
      reviewRegistration(organizer, pendingReg.id, { decision: 'reject', reason: 'Too late' })
    ).rejects.toThrow(/Only Pending/i);

    const eventRegs = await listEventRegistrationsForActor(organizer, 3);
    expect(eventRegs.length).toBeGreaterThanOrEqual(3);
  });

  test('markAttendance succeeds after event starts for Approved and blocks before event starts', async () => {
    // Reg 3 is Approved on Event 4 (started 2026-11-15)
    const marked = await markAttendance(
      organizer,
      3,
      ATTENDANCE_STATUS.PRESENT,
      new Date('2026-11-29T10:00:00Z')
    );
    expect(marked.attendance).toBe(ATTENDANCE_STATUS.PRESENT);

    // Reg on Event 1 (starts 2026-12-05) cannot be marked on 2026-11-29
    const futureReg = await registerForEvent(attendee1, 1, new Date('2026-11-29T10:00:00Z'));
    await expect(
      markAttendance(organizer, futureReg.id, ATTENDANCE_STATUS.PRESENT, new Date('2026-11-29T11:00:00Z'))
    ).rejects.toThrow(/start time/i);
  });
});
