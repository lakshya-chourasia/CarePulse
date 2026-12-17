import { createRemoteJWKSet, jwtVerify } from 'jose';
import config from '../../firebase-applet-config.json' with { type: 'json' };

const projectId =
  process.env['FIREBASE_PROJECT_ID'] ||
  process.env['VITE_FIREBASE_PROJECT_ID'] ||
  config.projectId;

// Use Google's rotating Firebase signing keys without loading the Admin SDK's
// CommonJS jwks-rsa dependency in Vercel's ESM runtime.
const keys = createRemoteJWKSet(new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
));
export const adminAuth = {
  async verifyIdToken(token: string) {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['RS256'],
      issuer: 'https://securetoken.google.com/' + projectId,
      audience: projectId,
      requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
      clockTolerance: 60,
    });
    const maxAllowedIssuedAt = Math.floor(Date.now() / 1000) + 60;
    if (
      !payload.sub ||
      payload.sub.length > 128 ||
      !payload.iat ||
      payload.iat > maxAllowedIssuedAt ||
      typeof payload.auth_time !== 'number' ||
      payload.auth_time > maxAllowedIssuedAt ||
      typeof payload.email !== 'string' ||
      payload.email_verified !== true
    ) {
      throw new Error('Invalid Firebase identity');
    }
    return { uid: payload.sub, email: payload.email, name: payload.name };
  },
};
