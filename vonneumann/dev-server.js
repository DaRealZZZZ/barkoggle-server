// Lokaler Testserver: verhält sich wie Vercel (gleiche API-Dateien).
// Start:  node dev-server.js   ->  http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const login = require('./api/login');
const logout = require('./api/logout');
const app = require('./api/app');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/api/login') return await login(req, res);
    if (p === '/api/logout') return await logout(req, res);
    if (p === '/app') { req.url = '/api/app?f=app.html'; return await app(req, res); }
    if (p.startsWith('/app/')) { req.url = '/api/app?f=' + encodeURIComponent(p.slice(5)); return await app(req, res); }

    const file = path.join(__dirname, 'public', p === '/' ? 'index.html' : path.normalize(p).replace(/^([/\\])+/, ''));
    if (!file.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404; return res.end('Nicht gefunden');
    }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch (e) {
    console.error(e); res.statusCode = 500; res.end('Fehler');
  }
}).listen(process.env.PORT || 3000, () => console.log('Läuft auf http://localhost:' + (process.env.PORT || 3000)));
