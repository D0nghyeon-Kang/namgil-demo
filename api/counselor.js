// 상담사 화면용 API. 헤더 x-passcode 가 Vercel 환경 변수 COUNSELOR_PASSCODE 와 같아야 한다.
const crypto = require('crypto');
const T = require('./_lib/tickets');
const store = require('./_lib/store');

function authed(req) {
  const want = process.env.COUNSELOR_PASSCODE || '';
  const got = String(req.headers['x-passcode'] || '');
  if (!want || got.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.COUNSELOR_PASSCODE) return res.status(503).json({ error: 'COUNSELOR_PASSCODE not set' });
  if (!authed(req)) return res.status(401).json({ error: 'passcode' });
  try {
    if (req.method === 'GET') return res.status(200).json({ persistent: store.persistent, tickets: await T.listTickets(50) });
    if (req.method === 'POST') {
      const { id, text, action } = req.body || {};
      if (!String(text || '').trim()) return res.status(400).json({ error: 'empty answer' });
      const t = await T.answerTicket(id, text, action === 'edit' ? 'edit' : 'approve');
      if (!t) return res.status(404).json({ error: 'not found' });
      return res.status(200).json(t);
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'store' });
  }
};
