import { beforeEach, describe, expect, test } from '@jest/globals';
import { USER_ROLES, USER_STATUS } from '../../server/config/constants.js';
import { resetMemoryState } from '../../server/data-access/memory-store.js';
import { findUserById } from '../../server/data-access/user-repository.js';
import {
  getSanitizedUsers,
  getUserProfile,
  loginUser,
  reviewOrganizerApplication,
  signupUser,
} from '../../server/services/auth-service.js';
import { signAuthToken, verifyAuthToken } from '../../server/utils/token-service.js';

describe('auth-service and token-service', () => {
  beforeEach(() => {
    resetMemoryState();
  });

  test('signupUser hashes password, strips passwordHash, and marks organizer as pending approval', async () => {
    const attendeeRes = await signupUser({
      name: 'Nadia Shaikh',
      email: 'nadia.shaikh@students.iba-suk.edu.pk',
      password: 'Password123',
      role: USER_ROLES.ATTENDEE,
      organization: 'BS Software Engineering',
    });
    expect(attendeeRes.user.passwordHash).toBeUndefined();
    expect(attendeeRes.user.status).toBe(USER_STATUS.ACTIVE);
    expect(verifyAuthToken(attendeeRes.token).sub).toBe(attendeeRes.user.id);

    const orgRes = await signupUser({
      name: 'Tariq Jamali',
      email: 'tariq.jamali@societies.iba-suk.edu.pk',
      password: 'Password123',
      role: USER_ROLES.ORGANIZER,
      organization: 'Literary Society',
    });
    expect(orgRes.user.status).toBe(USER_STATUS.PENDING_APPROVAL);
    expect(orgRes.user.organizerApproved).toBe(false);

    await expect(
      signupUser({
        name: 'Duplicate',
        email: 'nadia.shaikh@students.iba-suk.edu.pk',
        password: 'Password123',
        role: USER_ROLES.ATTENDEE,
        organization: 'CS',
      })
    ).rejects.toThrow(/already exists/i);
  });

  test('loginUser verifies bcrypt password and blocks deactivated users', async () => {
    const res = await loginUser({
      email: 'ayesha.tariq@students.iba-suk.edu.pk',
      password: 'campus2026',
    });
    expect(res.user.email).toBe('ayesha.tariq@students.iba-suk.edu.pk');
    expect(res.token).toBeTruthy();

    await expect(
      loginUser({ email: 'ayesha.tariq@students.iba-suk.edu.pk', password: 'wrong' })
    ).rejects.toThrow(/Invalid email or password/i);

    await expect(
      loginUser({ email: 'mehwish.raza@students.iba-suk.edu.pk', password: 'campus2026' })
    ).rejects.toThrow(/deactivated/i);
  });

  test('reviewOrganizerApplication approves pending organizer and sanitizes users', async () => {
    const admin = await findUserById(1);
    const updated = await reviewOrganizerApplication(admin, 3, { approve: true });
    expect(updated.organizerApproved).toBe(true);
    expect(updated.status).toBe(USER_STATUS.ACTIVE);

    const profile = await getUserProfile(3);
    expect(profile.passwordHash).toBeUndefined();

    const users = await getSanitizedUsers();
    expect(users.every((u) => u.passwordHash === undefined)).toBe(true);
  });

  test('verifyAuthToken rejects malformed and tampered tokens', () => {
    const valid = signAuthToken({ sub: 1, role: 'admin', email: 'admin@iba-suk.edu.pk' });
    expect(verifyAuthToken(valid).sub).toBe(1);
    expect(verifyAuthToken(`${valid}tampered`)).toBeNull();
    expect(verifyAuthToken('not-a-token')).toBeNull();
    expect(verifyAuthToken('')).toBeNull();
  });
});
