import { beforeEach, describe, expect, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../server/app.js';
import { resetMemoryState } from '../../server/data-access/memory-store.js';

describe('EMS Express API Integration Tests (Supertest)', () => {
  let app;

  beforeEach(() => {
    resetMemoryState();
    app = createApp();
  });

  async function loginAs(email, password = 'campus2026') {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    return res.body;
  }

  test('GET /api/health and public catalog endpoints respond cleanly', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const events = await request(app).get('/api/events?query=Security');
    expect(events.status).toBe(200);
    expect(events.body.events.length).toBeGreaterThanOrEqual(1);

    const venues = await request(app).get('/api/metadata/venues?activeOnly=true');
    expect(venues.status).toBe(200);
    expect(venues.body.venues.every((v) => v.active)).toBe(true);
  });

  test('enforces RBAC (401 unauthenticated, 403 forbidden role / pending organizer)', async () => {
    const unauth = await request(app).get('/api/admin/reports');
    expect(unauth.status).toBe(401);

    const attendeeAuth = await loginAs('ayesha.tariq@students.iba-suk.edu.pk');
    const attendeeAdminTry = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${attendeeAuth.token}`);
    expect(attendeeAdminTry.status).toBe(403);

    const pendingOrg = await loginAs('zara.khan@societies.iba-suk.edu.pk');
    const pendingCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${pendingOrg.token}`)
      .send({
        title: 'Blocked Robotics Workshop',
        description: 'Pending organizer should not be allowed to create events.',
        venueId: 2,
        categoryId: 2,
        date: '2026-12-25',
        startTime: '10:00',
        endTime: '12:00',
        seatLimit: 20,
        registrationDeadline: '2026-12-24T20:00:00Z',
      });
    expect(pendingCreate.status).toBe(403);
  });

  test('blocks SQL-injection login attempt and returns safe error without stack trace', async () => {
    const sqliLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: "' OR '1'='1", password: "' OR '1'='1" });
    expect(sqliLogin.status).toBe(400);
    expect(JSON.stringify(sqliLogin.body)).not.toMatch(/stack/i);

    const missing = await request(app).get('/api/events/99999');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    expect(missing.body.stack).toBeUndefined();
  });

  test('full event creation, clash check, publish, registration, and cancellation cascade over HTTP', async () => {
    const org = await loginAs('bilal.siddiqui@societies.iba-suk.edu.pk');
    const att1 = await loginAs('ayesha.tariq@students.iba-suk.edu.pk');
    const att2 = await loginAs('usman.farooq@students.iba-suk.edu.pk');

    const clashRes = await request(app)
      .post('/api/events/check-clash')
      .set('Authorization', `Bearer ${org.token}`)
      .send({ venueId: 3, date: '2026-12-05', startTime: '11:00', endTime: '13:00' });
    expect(clashRes.status).toBe(200);
    expect(clashRes.body.hasClash).toBe(true);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        title: 'Cloud QA Workshop',
        description: 'End-to-end automated testing and API quality workshop.',
        venueId: 2,
        categoryId: 2,
        date: '2026-12-26',
        startTime: '10:00',
        endTime: '12:00',
        seatLimit: 1,
        registrationDeadline: '2026-12-25T20:00:00Z',
        approvalRequired: false,
      });
    expect(created.status).toBe(201);
    const eventId = created.body.event.id;

    const pubRes = await request(app)
      .post(`/api/events/${eventId}/publish`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.event.status).toBe('Published');

    const reg1 = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${att1.token}`);
    expect(reg1.status).toBe(201);

    const reg2 = await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Authorization', `Bearer ${att2.token}`);
    expect(reg2.status).toBe(409);

    const cancelRes = await request(app)
      .post(`/api/events/${eventId}/cancel`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ reason: 'Speaker rescheduled' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.cancelledRegistrations).toBe(1);
  });

  test('admin reports, audit log, and venue creation endpoints work end-to-end', async () => {
    const admin = await loginAs('admin@iba-suk.edu.pk');

    const approveOrg = await request(app)
      .post('/api/admin/organizers/3/review')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ approve: true });
    expect(approveOrg.status).toBe(200);
    expect(approveOrg.body.user.organizerApproved).toBe(true);

    const venue = await request(app)
      .post('/api/admin/venues')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Smart Lecture Theatre', location: 'Academic Block C', capacity: 120 });
    expect(venue.status).toBe(201);

    const reports = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(reports.status).toBe(200);
    expect(reports.body.report.totalEvents).toBeGreaterThanOrEqual(5);

    const audit = await request(app)
      .get('/api/admin/audit-log')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(audit.status).toBe(200);
    expect(audit.body.entries.length).toBeGreaterThanOrEqual(1);
  });
});
