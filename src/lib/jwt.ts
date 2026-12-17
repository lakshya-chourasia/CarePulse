import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const envSecret = process.env['JWT_SECRET'];
  return envSecret && envSecret.trim().length > 0 ? envSecret.trim() : ephemeralFallbackSecret;
}

export interface JwtTokenPayload {
  userId: number;
  uid: string;
  email: string;
  name: string;
  tokenType: 'access' | 'refresh';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const originalBuf = Buffer.from(originalHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (originalBuf.length !== derivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(originalBuf, derivedBuf);
}

export function signAccessToken(user: {
  id: number;
  uid: string;
  email: string;
  name: string;
}): string {
  const payload: JwtTokenPayload = {
    userId: user.id,
    uid: user.uid,
    email: user.email,
    name: user.name,
    tokenType: 'access',
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '1h' });
}

export function signRefreshToken(user: {
  id: number;
  uid: string;
  email: string;
  name: string;
}): string {
  const payload: JwtTokenPayload = {
    userId: user.id,
    uid: user.uid,
    email: user.email,
    name: user.name,
    tokenType: 'refresh',
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyJwtToken(token: string): JwtTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.userId === 'number' &&
      typeof decoded.uid === 'string' &&
      typeof decoded.email === 'string' &&
      typeof decoded.name === 'string' &&
      (decoded.tokenType === 'access' || decoded.tokenType === 'refresh')
    ) {
      return decoded as JwtTokenPayload;
    }
    return null;
  } catch {
    return null;
  }
}
