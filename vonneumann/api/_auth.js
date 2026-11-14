// Gemeinsame Hilfsfunktionen für den Zugangsschutz.
// Der Code steht NUR hier auf dem Server (Umgebungsvariable ACCESS_CODE),
// nie im Browser-Quelltext.
const crypto = require('crypto');

const ACCESS_CODE = String(process.env.ACCESS_CODE || '1945');
const SECRET = String(process.env.SESSION_SECRET || 'vn45-' + ACCESS_CODE);
const COOKIE = 'vn_auth';

function token() {
  return crypto.createHmac('sha256', SECRET).update('zugang:' + ACCESS_CODE).digest('hex');
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

function isLoggedIn(req) {
  return safeEqual(readCookie(req, COOKIE), token());
}

function isHttps(req) {
  return (req.headers['x-forwarded-proto'] || '').includes('https') || !!process.env.VERCEL;
}

function setCookie(req, res, value, maxAge) {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? safeJson(req.body) : req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return safeJson(Buffer.concat(chunks).toString('utf8'));
}
function safeJson(s) { try { return JSON.parse(s || '{}'); } catch { return {}; } }

function json(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

module.exports = { ACCESS_CODE, token, safeEqual, isLoggedIn, setCookie, readBody, json };
