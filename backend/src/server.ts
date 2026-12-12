import './config';
import express from 'express';
import cors from 'cors';
import routes from './routes';
import { init } from './database/db';
import { errorHandler } from './middleware/auth';

init();
const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.APP_URL || true })); app.use(express.json({ limit: '100kb' }));
app.use((_q, s, n) => { s.setHeader('X-Content-Type-Options', 'nosniff'); s.setHeader('X-Frame-Options', 'DENY'); n(); });
app.get('/api/health', (_q, s) => s.json({ ok: true, ai: process.env.ANTHROPIC_API_KEY ? 'claude' : 'local-faq' }));
app.use('/api', routes);
app.use(errorHandler);
const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`Citris Banking API on http://localhost:${port} (AI: ${process.env.ANTHROPIC_API_KEY ? 'Claude API' : 'local FAQ fallback'})`));
