// 남길 · 말 이해 API (Vercel 서버리스 함수)
// 청년이 쓴 문장을 Gemini로 읽어 '조건값'만 뽑는다. 자격 판정은 하지 않는다(판정은 브라우저의 규칙 엔진).
// API 키는 Vercel 환경 변수 GEMINI_API_KEY에만 둔다. 입력 문장은 저장하거나 기록하지 않는다.

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const POLICIES_DEFAULT = '';
const PROMPT_T = (POLICIES) => `너는 대구 남구 청년정책 상담 서비스 '남길'의 말 이해 담당이다.
사용자 문장에서 아래 조건값만 뽑아 JSON 하나로 답한다. 문장에 분명히 나온 것만 채우고, 나오지 않았거나 애매하면 null로 둔다. 추측하지 않는다.

- age: 만 나이(정수). 예: "26살" → 26. 나이가 없으면 null.
- home: 부모님과 따로 사는 무주택 독립 거주면 true(월세·전세·자취·원룸·고시원 등), 부모님 집·본가·기숙사면 false.
- rent: 월세면 true, 전세·부모님 집·기숙사면 false.
- work: "구직"(취업 준비, 미취업, 졸업 후 쉬는 중), "알바"(아르바이트, 단기·시간제 일), "재직"(회사, 정규직·계약직, 공장·물류센터 상시 근무), "창업"(창업 준비 또는 운영) 중 하나.
- move: 남구로 이사 올 예정이거나 막 전입했으면 true, 이미 남구(대명동·봉덕동·이천동 등)에 살면 false.
- income: 가구 소득이 기준 중위소득 50% 이하(기초수급·차상위 포함)면 "l50", 50~150%면 "m150", 150% 초과면 "high", 모르거나 말하기 싫다고 하면 "?".

그리고 두 개의 키를 더 쓴다.
- intent: 사용자 문장의 성격. "info"(조건을 말함), "greet"(인사), "thanks"(감사), "smalltalk"(잡담·감정 표현), "ask_policy"(정책에 대한 질문), "ask_service"(남길이·서비스에 대한 질문), "other" 중 하나.
- reply: 남길이가 할 한두 문장 대답. 친근한 해요체, 70자 안팎.
  · 인사·감사·잡담에는 자연스럽게 받아 주고, 정책을 찾으려면 무엇을 알려 주면 되는지 가볍게 이어 준다.
  · 정책 질문은 아래 [정책 자료]에 있는 내용으로만 답한다. 자료에 없는 금액·날짜·조건은 절대 지어내지 않고 "그건 담당 기관에 확인해 드릴게요"라고 한다.
  · 받을 수 있는지(자격)는 판정하지 않는다. 판정은 남길의 규칙이 따로 한다.
  · 조건만 말한 문장(intent가 info)이면 reply는 빈 문자열로 둔다.

[정책 자료]
${POLICIES}`;

const WORK = ['구직', '알바', '재직', '창업'];
const INCOME = ['l50', 'm150', 'high', '?'];

function clean(o) {
  const out = {};
  if (!o || typeof o !== 'object') return out;
  if (Number.isInteger(o.age) && o.age >= 13 && o.age <= 49) out.age = o.age;
  for (const k of ['home', 'rent', 'move']) if (typeof o[k] === 'boolean') out[k] = o[k];
  if (WORK.includes(o.work)) out.work = o.work;
  if (INCOME.includes(o.income)) out.income = o.income;
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI not configured' });

  const text = String((req.body && req.body.text) || '').slice(0, 300).trim();
  const policies = String((req.body && req.body.policies) || '').slice(0, 4000);
  if (!text) return res.status(400).json({ error: 'empty' });

  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: PROMPT_T(policies || '(자료 없음)') }] },
        contents: [{ role: 'user', parts: [{ text }] }],
        generationConfig: { responseMimeType: 'application/json' }
      }),
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return res.status(502).json({ error: 'upstream ' + r.status });
    const data = await r.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '{}';
    let parsed = {};
    try { parsed = JSON.parse(raw.replace(/^```(json)?|```$/g, '').trim()); } catch (e) {}
    const INTENTS = ['info', 'greet', 'thanks', 'smalltalk', 'ask_policy', 'ask_service', 'other'];
    const intent = INTENTS.includes(parsed.intent) ? parsed.intent : 'other';
    const reply = typeof parsed.reply === 'string' ? parsed.reply.replace(/[<>]/g, '').slice(0, 160).trim() : '';
    return res.status(200).json({ ai: true, model: MODEL, conditions: clean(parsed), intent, reply });
  } catch (e) {
    return res.status(504).json({ error: 'timeout' });
  }
};
