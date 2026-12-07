// 상담사 연결: 조건값만 담은 상담 건을 만들고, 상담사가 답하면 같은 번호로 확인한다.
// 이름·연락처는 받지 않는다. 상담 건은 30일 뒤 자동으로 지워진다.
const crypto = require('crypto');
const E = require('../../assets/namgil-engine.js');
const store = require('./store');

const TTL = 60 * 60 * 24 * 30;
// 상담 대기열 목록 키. 시험 중 만든 상담 건을 목록에서 빼려고 v2로 새로 시작(옛 건은 30일 뒤 자동 삭제).
const LIST = 'tickets:v2';
const KEYS = ['age', 'home', 'rent', 'work', 'move', 'income'];

function cleanState(S) {
  const o = E.emptyState();
  if (!S || typeof S !== 'object') return o;
  if (Number.isInteger(S.age) && S.age >= 13 && S.age <= 49) o.age = S.age;
  for (const k of ['home', 'rent', 'move']) if (typeof S[k] === 'boolean') o[k] = S[k];
  if (['구직', '알바', '재직', '창업'].includes(S.work)) o.work = S.work;
  if (['l50', 'm150', 'high', '?'].includes(S.income)) o.income = S.income;
  return o;
}

function summarize(S) {
  return E.evaluate(S).map(x => ({
    name: x.p.name, lv: x.p.lv, st: x.st,
    missing: x.r.filter(([v]) => v === 'q').map(([, l]) => l)
  }));
}

function draftAnswer(S) {
  const rs = E.evaluate(S);
  const ok = rs.filter(x => x.st === 'ok'), q = rs.filter(x => x.st === 'q');
  const lines = ['안녕하세요, 남구청년센터 상담사입니다. 남길이가 정리한 조건을 확인했어요.'];
  if (ok.length) lines.push('자격이 맞는 정책: ' + ok.map(x => `${x.p.name}(${x.p.when[1]})`).join(', ') + '.');
  if (q.length) lines.push('확인이 필요한 정책: ' + q.map(x => `${x.p.name} — ${x.r.filter(([v]) => v === 'q').map(([, l]) => l).join(', ')} 확인 필요`).join('; ') + '.');
  lines.push('궁금한 점은 남구청년센터로 편하게 물어 주세요.');
  return lines.join('\n');
}

function newId() {
  const n = crypto.randomInt(0, 10000).toString().padStart(4, '0');
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ'[crypto.randomInt(0, 23)];
  return `N${a}-${n}`;
}

async function createTicket({ S, note, channel }) {
  const state = cleanState(S);
  const id = newId();
  const t = {
    id, channel: channel === 'kakao' ? 'kakao' : 'web', status: 'waiting',
    createdAt: new Date().toISOString(),
    state, results: summarize(state), draft: draftAnswer(state),
    note: String(note || '').replace(/[<>]/g, '').slice(0, 300),
    answer: null
  };
  await store.setJSON('ticket:' + id, t, TTL);
  await store.pushId(LIST, id);
  return t;
}

async function getTicket(id) {
  if (!/^N[A-Z]-\d{4}$/.test(String(id || ''))) return null;
  return store.getJSON('ticket:' + id);
}

async function answerTicket(id, text, by) {
  const t = await getTicket(id);
  if (!t) return null;
  t.answer = { text: String(text || '').replace(/[<>]/g, '').slice(0, 1000), at: new Date().toISOString(), by: by || 'approve' };
  t.status = 'answered';
  await store.setJSON('ticket:' + id, t, TTL);
  return t;
}

async function listTickets(n = 50) {
  const ids = await store.listIds(LIST, n);
  const out = [];
  for (const id of ids) { const t = await store.getJSON('ticket:' + id); if (t) out.push(t); }
  return out;
}

const publicView = t => t && ({ id: t.id, status: t.status, createdAt: t.createdAt, answer: t.answer });

module.exports = { createTicket, getTicket, answerTicket, listTickets, publicView, cleanState, KEYS };
