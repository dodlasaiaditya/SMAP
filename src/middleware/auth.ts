import type { NextFunction, Request, Response } from 'express';
import { and, eq, gt } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { sessions, users } from '../db/schema.ts';
import { hashToken, isAdminEmail, sanitizeEmail } from '../lib/security.ts';

export interface AuthUserRecord {
  id: number;
  uid: string | null;
  email: string | null;
  mobile: string | null;
  displayName: string;
  role: 'citizen' | 'admin';
  preferredLanguage: string;
  lowBandwidthMode: boolean;
  largeTextMode: boolean;
}

export interface AuthRequest extends Request {
  authUser?: AuthUserRecord;
  sessionTokenHash?: string;
}

function toSafeUser(row: typeof users.$inferSelect): AuthUserRecord {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    mobile: row.mobile,
    displayName: row.displayName,
    role: row.role === 'admin' ? 'admin' : 'citizen',
    preferredLanguage: row.preferredLanguage,
    lowBandwidthMode: row.lowBandwidthMode,
    largeTextMode: row.largeTextMode,
  };
}

export async function resolveUserFromToken(token: string): Promise<{
  user: AuthUserRecord;
  sessionTokenHash?: string;
} | null> {
  // 1. Check PostgreSQL opaque session token (SHA-256 hashed)
  const tokenHash = hashToken(token);
  try {
    const foundSessions = await db
      .select({
        user: users,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())));

    if (foundSessions[0]?.user) {
      return {
        user: toSafeUser(foundSessions[0].user),
        sessionTokenHash: tokenHash,
      };
    }
  } catch (err) {
    console.error('Session lookup error:', err);
  }

  // 2. Fallback: verify Firebase Auth ID token cryptographically
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email ? sanitizeEmail(decoded.email) : null;
    const role: 'admin' | 'citizen' = isAdminEmail(email) ? 'admin' : 'citizen';
    const displayName =
      (decoded.name && decoded.name.trim()) ||
      (email ? email.split('@')[0] : 'Citizen User');

    // Look up existing user by uid first, then email
    const existingByUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, decoded.uid));

    if (existingByUid[0]) {
      const current = existingByUid[0];
      const nextRole = isAdminEmail(email) ? 'admin' : current.role;
      if (nextRole !== current.role || (email && email !== current.email)) {
        const updated = await db
          .update(users)
          .set({ role: nextRole, email: email ?? current.email, updatedAt: new Date() })
          .where(eq(users.id, current.id))
          .returning();
        return { user: toSafeUser(updated[0]) };
      }
      return { user: toSafeUser(current) };
    }

    if (email) {
      const existingByEmail = await db.select().from(users).where(eq(users.email, email));
      if (existingByEmail[0]) {
        const current = existingByEmail[0];
        const updated = await db
          .update(users)
          .set({
            uid: decoded.uid,
            role: isAdminEmail(email) ? 'admin' : current.role,
            updatedAt: new Date(),
          })
          .where(eq(users.id, current.id))
          .returning();
        return { user: toSafeUser(updated[0]) };
      }
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        displayName,
        role,
        preferredLanguage: 'en',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    return { user: toSafeUser(inserted[0]) };
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const resolved = await resolveUserFromToken(token);
  if (!resolved) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  req.authUser = resolved.user;
  req.sessionTokenHash = resolved.sessionTokenHash;
  next();
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      const resolved = await resolveUserFromToken(token);
      if (resolved) {
        req.authUser = resolved.user;
        req.sessionTokenHash = resolved.sessionTokenHash;
      }
    }
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.authUser) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access is required for this action.' });
    return;
  }
  next();
};
