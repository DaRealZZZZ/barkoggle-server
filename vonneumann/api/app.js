// Liefert die geschützte Lern-Website nur mit gültigem Login-Cookie aus.
const fs = require('fs');
const path = require('path');
const { isLoggedIn } = require('./_auth');

const FILES = {
  'app.html': 'text/html; charset=utf-8',
  'app.css': 'text/css; charset=utf-8',
  'app.js': 'application/javascript; charset=utf-8',
};

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const f = url.searchParams.get('f') || 'app.html';

  if (!isLoggedIn(req)) {
    if (f === 'app.html') {
      res.statusCode = 302;
      res.setHeader('Location', '/');
      return res.end();
    }
    res.statusCode = 401;
    return res.end('Kein Zugang');
  }
  if (!FILES[f]) {
    res.statusCode = 404;
    return res.end('Nicht gefunden');
  }
  const file = path.join(process.cwd(), 'private', f);
  res.statusCode = 200;
  res.setHeader('Content-Type', FILES[f]);
  res.setHeader('Cache-Control', 'private, no-store');
  res.end(fs.readFileSync(file));
};
