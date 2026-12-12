import { Router } from 'express';
import auth from './auth';
import admin from './admin';
import customer from './customer';
import honeypot from './honeypot';
import security from './security';

const r = Router();
r.use(auth, admin, customer, honeypot, security);
export default r;
