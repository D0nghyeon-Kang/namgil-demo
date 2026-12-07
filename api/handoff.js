// 청년 → 상담사 연결. POST로 접수하고, GET ?id= 로 답변을 확인한다.
const T = require('./_lib/tickets');
const store = require('./_lib/store');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      const t = await T.createTicket({ S: b.state, note: b.note, channel: 'web' });
      return res.status(201).json({ ...T.publicView(t), persistent: store.persistent });
    }
    if (req.method === 'GET') {
      const t = await T.getTicket(req.query.id);
      if (!t) return res.status(404).json({ error: 'not found' });
      return res.status(200).json(T.publicView(t));
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'store' });
  }
};
