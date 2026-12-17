import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyJwtToken } from '../lib/jwt.ts';
import { findUserById, getOrCreateFirebaseUser } from '../db/queries.ts';

export interface AuthenticatedUser {
  id: number;
  uid: string;
  name: string;
  email: string;
  authProvider: string;
  createdAt: Date;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication credentials were not provided.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  const jwtPayload = verifyJwtToken(token);
  if (jwtPayload && jwtPayload.tokenType === 'access') {
    try {
      const dbUser = await findUserById(jwtPayload.userId);
      if (!dbUser) {
        res.status(401).json({ error: 'User account no longer exists.' });
        return;
      }
      req.authUser = {
        id: dbUser.id,
        uid: dbUser.uid,
        name: dbUser.name,
        email: dbUser.email,
        authProvider: dbUser.authProvider,
        createdAt: dbUser.createdAt,
      };
      next();
      return;
    } catch (error) {
      console.error('Error verifying JWT user in database:', error);
      res.status(500).json({ error: 'Failed to authenticate request.' });
      return;
    }
  }

  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    const email = decodedFirebase.email ?? '';
    const displayName =
      typeof decodedFirebase.name === 'string' && decodedFirebase.name.trim()
        ? decodedFirebase.name.trim()
        : email.split('@')[0] || 'Clinician';
    const syncedUser = await getOrCreateFirebaseUser(
      decodedFirebase.uid,
      email,
      displayName,
    );
    req.authUser = {
      id: syncedUser.id,
      uid: syncedUser.uid,
      name: syncedUser.name,
      email: syncedUser.email,
      authProvider: syncedUser.authProvider,
      createdAt: syncedUser.createdAt,
    };
    next();
    return;
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
    return;
  }
};
