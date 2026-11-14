const { setCookie, json } = require('./_auth');

module.exports = async (req, res) => {
  setCookie(req, res, '', 0);
  return json(res, 200, { ok: true });
};
