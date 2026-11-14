const { ACCESS_CODE, token, safeEqual, setCookie, readBody, json } = require('./_auth');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { ok: false });
  const body = await readBody(req);
  const code = String((body && body.code) || '').trim();
  // kleine Wartezeit bremst Durchprobieren
  await sleep(600);
  if (!safeEqual(code, ACCESS_CODE)) return json(res, 401, { ok: false });
  setCookie(req, res, token(), 60 * 60 * 24 * 30);
  return json(res, 200, { ok: true });
};
