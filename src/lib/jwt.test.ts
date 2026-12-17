import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  signAccessToken,
  signRefreshToken,
  verifyJwtToken,
  verifyPassword,
} from './jwt';

test('hashPassword and verifyPassword securely validate scrypt digests', () => {
  const hash = hashPassword('CorrectHorseBatteryStaple!');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('CorrectHorseBatteryStaple!', hash), true);
  assert.equal(verifyPassword('WrongPassword!', hash), false);
});

test('signAccessToken and signRefreshToken roundtrip via verifyJwtToken', () => {
  const user = {
    id: 12,
    uid: 'jwt:abc-123',
    email: 'clinician@carepulse.org',
    name: 'Clinician One',
  };
  const access = signAccessToken(user);
  const refresh = signRefreshToken(user);

  const decodedAccess = verifyJwtToken(access);
  assert.ok(decodedAccess);
  assert.equal(decodedAccess?.userId, 12);
  assert.equal(decodedAccess?.tokenType, 'access');

  const decodedRefresh = verifyJwtToken(refresh);
  assert.ok(decodedRefresh);
  assert.equal(decodedRefresh?.tokenType, 'refresh');

  assert.equal(verifyJwtToken('invalid.jwt.token'), null);
});
