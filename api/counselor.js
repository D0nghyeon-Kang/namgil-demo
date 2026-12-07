// 상담사 화면용 API. 헤더 x-passcode 가 Vercel 환경 변수 COUNSELOR_PASSCODE 와 같아야 한다.
const crypto = require('crypto');
const T = require('./_lib/tickets');
const store = require('./_lib/store');

// 상담사 비밀번호(COUNSELOR_PASSCODE)와 심사·시연용 비밀번호(DEMO_PASSCODE) 둘 다 받는다.
// 심사용 비밀번호는 제안서에만 적고, 상담사 비밀번호는 공개하지 않는다.
function same(a, b) {
  return a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
function authed(req) {
  const got = String(req.headers['x-passcode'] || '');
  if (!got) return false;
  return [process.env.COUNSELOR_PASSCODE, process.env.DEMO_PASSCODE].filter(Boolean).some(w => same(got, w));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.COUNSELOR_PASSCODE && !process.env.DEMO_PASSCODE) return res.status(503).json({ error: 'COUNSELOR_PASSCODE not set' });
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
