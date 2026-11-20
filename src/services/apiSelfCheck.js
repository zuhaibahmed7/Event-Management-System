import { EVENT_STATUS, REG_STATUS } from '../config/brand.js';
import { api, detectVenueClash, resetMockStore, setApiLatency } from './api.js';

/**
 * Self-check script verifying section 8 business rules:
 * 1. Venue/time clash detection & back-to-back allowance
 * 2. Last-seat enforcement & duplicate/double-click prevention
 * 3. Rejected registration re-submit block & Cancelled re-register allowance
 * 4. Event cancellation cascade
 */
export async function runApiSelfCheck() {
  const results = [];
  setApiLatency(0, 0);
  resetMockStore();

  try {
    // 1. Clash check: ev-1 is at Nisar Ahmed Siddiqui Auditorium (v-aud) on 2026-11-22 10:00-13:00
    const overlapping = detectVenueClash({
      venueId: 'v-aud',
      date: '2026-11-22',
      startTime: '12:00',
      endTime: '14:00',
    });
    results.push({
      rule: 'Venue/time clash overlap detected',
      pass: Boolean(overlapping && overlapping.conflictingEventId === 'ev-1'),
      detail: overlapping?.message || 'No conflict found',
    });

    // Back-to-back check: 13:00-15:00 at v-aud on 2026-11-22 MUST be allowed
    const backToBack = detectVenueClash({
      venueId: 'v-aud',
      date: '2026-11-22',
      startTime: '13:00',
      endTime: '15:00',
    });
    results.push({
      rule: 'Back-to-back event allowed',
      pass: backToBack === null,
      detail: backToBack ? backToBack.message : 'Back-to-back slot clean',
    });

    // 2. Last-seat & duplicate/double-click test on ev-10 (seatLimit 4, 3 approved)
    const attendee1 = await api.getUserById('u-att-1');
    const [resA, resB] = await Promise.allSettled([
      api.registerForEvent(attendee1, 'ev-10'),
      api.registerForEvent(attendee1, 'ev-10'),
    ]);
    const oneSucceeded =
      (resA.status === 'fulfilled' && resB.status === 'rejected') ||
      (resB.status === 'fulfilled' && resA.status === 'rejected');
    results.push({
      rule: 'Double-click prevented & last seat filled once',
      pass: oneSucceeded,
      detail: 'Simultaneous calls resulted in 1 registration and 1 lock rejection.',
    });

    // 5th seat on full ev-10 must fail
    const attendeeNew = (
      await api.signup({
        name: 'Bilal Tester',
        email: 'bilal.tester@students.iba-suk.edu.pk',
        password: 'password123',
        role: 'attendee',
        department: 'BSCS',
      })
    ).user;
    let fullRejected = false;
    try {
      await api.registerForEvent(attendeeNew, 'ev-10');
    } catch (e) {
      fullRejected = e.message.toLowerCase().includes('full');
    }
    results.push({
      rule: 'Full event rejects extra registration',
      pass: fullRejected,
      detail: 'Event at 4/4 capacity blocked 5th attendee.',
    });

    // 3. Rejected cannot re-register (u-att-1 on ev-5 is Rejected)
    let rejectedBlocked = false;
    try {
      await api.registerForEvent(attendee1, 'ev-5');
    } catch (e) {
      rejectedBlocked = e.message.toLowerCase().includes('rejected');
    }
    results.push({
      rule: 'Rejected registration cannot re-register',
      pass: rejectedBlocked,
      detail: 'Attendee with Rejected record blocked from re-registering.',
    });

    // Cancelled CAN re-register (u-att-1 on ev-4 is Cancelled)
    const reReg = await api.registerForEvent(attendee1, 'ev-4');
    results.push({
      rule: 'Cancelled registration can re-register',
      pass: reReg.registration.status === REG_STATUS.APPROVED,
      detail: `Created new reference ${reReg.registration.reference}.`,
    });

    // 4. Event cancellation cascade
    const org1 = await api.getUserById('u-org-1');
    const cancelRes = await api.cancelEvent(org1, 'ev-10', 'Lab equipment upgrade');
    results.push({
      rule: 'Event cancellation cascades to active registrations',
      pass:
        cancelRes.event.status === EVENT_STATUS.CANCELLED &&
        cancelRes.cancelledRegistrations === 4,
      detail: `Cancelled ${cancelRes.cancelledRegistrations} active registrations.`,
    });
  } finally {
    resetMockStore();
    setApiLatency(300, 620);
  }

  return results;
}

if (typeof window !== 'undefined') {
  window.__campusHubSelfCheck = runApiSelfCheck;
}
