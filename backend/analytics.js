import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

/*
 * ZIWAN YATTRA - standalone analytics API
 * Runs as a SEPARATE Render web service. Does not modify server.js,
 * service.js, or service-ai.js.
 */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(express.json({ limit: '8kb', strict: true }));

const PORT = Number(process.env.PORT || 3100);
const SUPABASE_URL = process.env.SUPABASE_URL?.trim();
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY?.trim();
const ADMIN_TOKEN = process.env.ANALYTICS_ADMIN_TOKEN?.trim();
const allowedOrigins = (process.env.ANALYTICS_ALLOWED_ORIGINS || 'https://ziwanyattra.com,https://www.ziwanyattra.com')
  .split(',').map(x => x.trim()).filter(Boolean);

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !ADMIN_TOKEN) {
  console.error('Missing SUPABASE_URL, SUPABASE_SECRET_KEY, or ANALYTICS_ADMIN_TOKEN.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(origin && !allowedOrigins.includes(origin) ? 403 : 204);
  next();
});

const eventLimiter = rateLimit({ windowMs: 60_000, limit: 40, standardHeaders: 'draft-7', legacyHeaders: false });
const adminLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });
const allowedEvents = new Set(['page_view', 'tool_use', 'search', 'ai_open', 'ai_message', 'feedback', 'custom']);
const cleanText = (value, max = 120) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';

app.get('/health', (_req, res) => res.json({ ok: true, service: 'ziwan-analytics', version: '1.0.0' }));

app.post('/api/events', eventLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const eventName = cleanText(body.event_name, 32);
    if (!allowedEvents.has(eventName)) return res.status(400).json({ ok: false, error: 'Unsupported event_name' });

    const sessionId = cleanText(body.session_id, 64);
    if (!/^[a-zA-Z0-9_-]{12,64}$/.test(sessionId)) return res.status(400).json({ ok: false, error: 'Invalid session_id' });

    const pagePath = cleanText(body.page_path, 240);
    if (!pagePath.startsWith('/') || pagePath.startsWith('//')) return res.status(400).json({ ok: false, error: 'Invalid page_path' });

    const metadata = body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata) ? body.metadata : {};
    const safeMetadata = {};
    for (const [key, value] of Object.entries(metadata).slice(0, 12)) {
      if (!/^[a-zA-Z0-9_-]{1,32}$/.test(key)) continue;
      if (typeof value === 'string') safeMetadata[key] = cleanText(value, 100);
      else if (typeof value === 'number' && Number.isFinite(value)) safeMetadata[key] = value;
      else if (typeof value === 'boolean') safeMetadata[key] = value;
    }

    const referrerDomain = (() => {
      try { return req.body.referrer ? new URL(req.body.referrer).hostname.slice(0, 120) : null; }
      catch { return null; }
    })();

    const { error } = await supabase.from('zy_analytics_events').insert({
      event_name: eventName,
      page_path: pagePath,
      session_id: sessionId,
      referrer_domain: referrerDomain,
      metadata: safeMetadata
    });
    if (error) throw error;
    return res.status(202).json({ ok: true });
  } catch (error) {
    console.error('Analytics event error:', error.message);
    return res.status(500).json({ ok: false, error: 'Could not save event' });
  }
});

function requireAdmin(req, res, next) {
  const supplied = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!supplied || supplied !== ADMIN_TOKEN) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  next();
}

app.get('/api/admin/summary', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const days = Math.min(90, Math.max(1, Number.parseInt(req.query.days, 10) || 7));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await supabase.from('zy_analytics_events')
      .select('event_name,page_path,session_id,created_at')
      .gte('created_at', since).order('created_at', { ascending: false }).limit(10000);
    if (error) throw error;
    const events = data || [];
    const countBy = (key) => events.reduce((acc, row) => {
      const value = row[key] || 'unknown'; acc[value] = (acc[value] || 0) + 1; return acc;
    }, {});
    const uniqueSessions = new Set(events.map(row => row.session_id)).size;
    return res.json({ ok: true, days, total_events: events.length, unique_sessions: uniqueSessions,
      events_by_type: countBy('event_name'), top_pages: Object.entries(countBy('page_path'))
        .sort((a, b) => b[1] - a[1]).slice(0, 15).map(([page, views]) => ({ page, views })) });
  } catch (error) {
    console.error('Analytics summary error:', error.message);
    return res.status(500).json({ ok: false, error: 'Could not load summary' });
  }
});

app.use((_req, res) => res.status(404).json({ ok: false, error: 'Not found' }));
app.listen(PORT, () => console.log(`ZIWAN YATTRA Analytics listening on ${PORT}`));
