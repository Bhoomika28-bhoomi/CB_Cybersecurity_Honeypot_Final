import path from 'path';
import dotenv from 'dotenv';
import crypto from 'crypto';
dotenv.config({ path: path.join(__dirname, '../../.env') });
export const PROD = process.env.NODE_ENV === 'production';
if (!process.env.JWT_SECRET) {
  if (PROD) { console.error('JWT_SECRET is required in production.'); process.exit(1); }
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('JWT_SECRET not set: using a random secret for this run (everyone is signed out on restart). Set it in .env.');
}
export const SECRET = process.env.JWT_SECRET as string;
export const APP_URL = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
export const passwordOk = (p: string) => /^(?=.*[A-Za-z])(?=.*\d).{10,128}$/.test(p || '');
export const PASSWORD_RULE = 'Password must be 10+ characters and include a letter and a number.';
