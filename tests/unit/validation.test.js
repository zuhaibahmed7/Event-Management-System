import { describe, expect, test } from '@jest/globals';
import {
  validateEventInput,
  validateLoginInput,
  validateSignupInput,
  validateVenueInput,
} from '../../server/middleware/validation-middleware.js';

describe('server validation-middleware', () => {
  test('validateSignupInput normalizes valid input and rejects invalid payloads', () => {
    const clean = validateSignupInput({
      name: '  Ali Raza ',
      email: 'ALI@IBA-SUK.EDU.PK',
      password: 'secret123',
      role: 'attendee',
    });
    expect(clean.email).toBe('ali@iba-suk.edu.pk');
    expect(clean.name).toBe('Ali Raza');

    expect(() =>
      validateSignupInput({ name: 'A', email: 'bad', password: '123', role: 'admin' })
    ).toThrow(/Invalid signup payload/i);
  });

  test('validateLoginInput validates email and password presence', () => {
    expect(validateLoginInput({ email: 'a@b.com', password: 'pw' })).toEqual({
      email: 'a@b.com',
      password: 'pw',
    });
    expect(() => validateLoginInput({ email: 'bad', password: '' })).toThrow(/Invalid login/i);
  });

  test('validateEventInput validates schedule order and positive seatLimit', () => {
    const valid = validateEventInput({
      title: 'Quality Engineering Seminar',
      description: 'Detailed walkthrough of software testing standards.',
      venueId: 1,
      categoryId: 1,
      date: '2026-12-22',
      startTime: '10:00',
      endTime: '12:00',
      seatLimit: 50,
      registrationDeadline: '2026-12-21T20:00:00Z',
    });
    expect(valid.seatLimit).toBe(50);

    expect(() =>
      validateEventInput({
        title: 'No',
        description: 'Short',
        venueId: 0,
        categoryId: 0,
        date: 'bad-date',
        startTime: '14:00',
        endTime: '12:00',
        seatLimit: -5,
        registrationDeadline: 'bad',
      })
    ).toThrow(/Invalid event details/i);
  });

  test('validateVenueInput validates venue name, location, and positive capacity', () => {
    expect(
      validateVenueInput({ name: 'Main Hall', location: 'Block A', capacity: 100 })
    ).toEqual({ id: null, name: 'Main Hall', location: 'Block A', capacity: 100 });

    expect(() => validateVenueInput({ name: '', location: '', capacity: 0 })).toThrow(
      /Invalid venue payload/i
    );
  });
});
