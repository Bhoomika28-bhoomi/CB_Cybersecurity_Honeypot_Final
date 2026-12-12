import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { SECRET } from '../config';
import { data } from '../database/db';
import { trackUnauthorizedRouteAccess } from '../services/securityEngine';

export interface AuthReq extends Request {
  user?: any;
}

const isProtectedAdminPath = (req: Request) =>
  req.originalUrl.startsWith('/api/admin') || req.originalUrl.startsWith('/api/security');

// Verifies the token, reloads the user from the database and rejects revoked/suspended sessions.
export function auth(req: AuthReq, res: Response, next: NextFunction) {
  try {
    const { id, v } = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET) as {
      id: string;
      v: number;
    };
    const user = data().users.find(u => u.id === id);
    if (!user || user.tokenVersion !== v) throw new Error('revoked');
    if (user.role === 'customer' && user.status !== 'active') {
      return res.status(403).json({ error: `This account is ${user.status}. Contact Citris Banking.` });
    }
    req.user = user;
    next();
  } catch {
    if (isProtectedAdminPath(req)) {
      trackUnauthorizedRouteAccess({
        sourceIp: req.ip || '127.0.0.1',
        path: req.originalUrl,
        actorRole: 'anonymous',
      });
    }
    res.status(401).json({ error: 'Please sign in again.' });
  }
}

export const role = (r: 'admin' | 'customer') => (req: AuthReq, res: Response, next: NextFunction) => {
  if (req.user?.role === r) return next();
  if (r === 'admin') {
    trackUnauthorizedRouteAccess({
      sourceIp: req.ip || '127.0.0.1',
      path: req.originalUrl,
      actorRole: req.user?.role || 'unknown',
      actorEmail: req.user?.email,
    });
  }
  return res.status(403).json({ error: 'You do not have permission to do this.' });
};

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
}
