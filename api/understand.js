// 남길 · 말 이해 API: 상담 앱이 쓴다. 키는 Vercel 환경 변수 GEMINI_API_KEY에만 있다. 입력 문장은 저장하지 않는다.
const { understandText } = require('./_lib/gemini');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI not configured' });
  const text = String((req.body && req.body.text) || '').slice(0, 300).trim();
  if (!text) return res.status(400).json({ error: 'empty' });
  const policies = String((req.body && req.body.policies) || '').slice(0, 4000);
  try {
    const out = await understandText(text, policies);
    return res.status(200).json({ ai: true, ...out });
  } catch (e) {
    return res.status(502).json({ error: 'upstream' });
  }
};
