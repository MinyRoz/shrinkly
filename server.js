'use strict';

const path = require('path');
const crypto = require('crypto');
const express = require('express');

const db = require('./db');
const { parseUserAgent } = require('./useragent');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ALPHABET =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

// Generate a random short code using crypto for unbiased characters.
function generateCode(length = 6) {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return code;
}

// Only http(s) URLs are accepted, to avoid javascript:/data: redirects.
function normalizeUrl(input) {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return url.toString();
}

// A custom alias must be URL-safe and not collide with reserved routes.
const RESERVED = new Set(['api', 'stats', 'health', 'favicon.ico']);
function isValidCustomCode(code) {
  return /^[A-Za-z0-9_-]{3,32}$/.test(code) && !RESERVED.has(code);
}

const findByCode = db.prepare('SELECT * FROM links WHERE code = ?');
const insertLink = db.prepare(
  'INSERT INTO links (code, target_url) VALUES (?, ?)'
);
const insertClick = db.prepare(`
  INSERT INTO clicks (link_id, referrer, browser, os, device)
  VALUES (?, ?, ?, ?, ?)
`);

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

// Create a short link.
app.post('/api/shorten', (req, res) => {
  const target = normalizeUrl(req.body && req.body.url);
  if (!target) {
    return res
      .status(400)
      .json({ error: 'Please provide a valid http(s) URL.' });
  }

  let code = (req.body && req.body.customCode || '').trim();
  if (code) {
    if (!isValidCustomCode(code)) {
      return res.status(400).json({
        error:
          'Custom alias must be 3–32 chars (letters, numbers, - or _) and not reserved.',
      });
    }
    if (findByCode.get(code)) {
      return res.status(409).json({ error: 'That alias is already taken.' });
    }
  } else {
    // Find a free random code (collisions are astronomically rare, but loop anyway).
    do {
      code = generateCode(6);
    } while (findByCode.get(code));
  }

  insertLink.run(code, target);
  const shortUrl = `${req.protocol}://${req.get('host')}/${code}`;
  res.status(201).json({ code, shortUrl, target });
});

// List all links with their click counts.
app.get('/api/links', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT l.code, l.target_url, l.created_at,
              COUNT(c.id) AS clicks
         FROM links l
         LEFT JOIN clicks c ON c.link_id = l.id
        GROUP BY l.id
        ORDER BY l.created_at DESC`
    )
    .all();
  res.json(rows);
});

// Analytics for a single link.
app.get('/api/stats/:code', (req, res) => {
  const link = findByCode.get(req.params.code);
  if (!link) return res.status(404).json({ error: 'Link not found.' });

  const total = db
    .prepare('SELECT COUNT(*) AS n FROM clicks WHERE link_id = ?')
    .get(link.id).n;

  const groupBy = (column) =>
    db
      .prepare(
        `SELECT COALESCE(NULLIF(${column}, ''), 'Unknown') AS label,
                COUNT(*) AS count
           FROM clicks WHERE link_id = ?
          GROUP BY label ORDER BY count DESC`
      )
      .all(link.id);

  const timeline = db
    .prepare(
      `SELECT date(clicked_at) AS day, COUNT(*) AS count
         FROM clicks WHERE link_id = ?
        GROUP BY day ORDER BY day ASC`
    )
    .all(link.id);

  const recent = db
    .prepare(
      `SELECT clicked_at, referrer, browser, os, device
         FROM clicks WHERE link_id = ?
        ORDER BY clicked_at DESC LIMIT 25`
    )
    .all(link.id);

  res.json({
    code: link.code,
    target_url: link.target_url,
    created_at: link.created_at,
    total_clicks: total,
    timeline,
    browsers: groupBy('browser'),
    os: groupBy('os'),
    devices: groupBy('device'),
    referrers: groupBy('referrer'),
    recent,
  });
});

app.get('/health', (_req, res) => res.json({ ok: true }));

// ---------------------------------------------------------------------------
// Redirect (must come last so it doesn't shadow API/static routes)
// ---------------------------------------------------------------------------

app.get('/:code', (req, res, next) => {
  const link = findByCode.get(req.params.code);
  if (!link) return next(); // fall through to 404

  const { browser, os, device } = parseUserAgent(req.get('user-agent'));
  let referrer = req.get('referer') || '';
  try {
    if (referrer) referrer = new URL(referrer).hostname;
  } catch {
    /* keep raw value */
  }

  insertClick.run(link.id, referrer, browser, os, device);
  res.redirect(link.target_url);
});

app.use((_req, res) => res.status(404).send('Not found'));

app.listen(PORT, () => {
  console.log(`Shrinkly running at http://localhost:${PORT}`);
});
