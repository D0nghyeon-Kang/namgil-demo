// 카카오톡 챗봇 스킬 서버 (카카오 i 오픈빌더 '스킬' 응답 2.0)
// 남구청 '대구 남구 알림톡' 채널에 챗봇을 붙이면, 오픈빌더의 폴백 블록 스킬 URL을
//   https://<배포 주소>/api/kakao  로 지정하기만 하면 된다.
// 상담 앱과 같은 판정 엔진(assets/namgil-engine.js)과 같은 Gemini 말 이해를 쓴다.
// 대화 상태(조건값)는 카카오 사용자 ID를 해시한 키로 7일 동안만 보관한다. 대화 문장은 저장하지 않는다.
const crypto = require('crypto');
const E = require('../assets/namgil-engine.js');
const store = require('./_lib/store');
const T = require('./_lib/tickets');
const { understandText } = require('./_lib/gemini');

const STATE_TTL = 60 * 60 * 24 * 7;
const strip = s => String(s || '').replace(/<[^>]+>/g, '');
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const qr = labels => labels.slice(0, 10).map(l => ({ label: cut(l, 14), action: 'message', messageText: l }));
const text = t => ({ simpleText: { text: cut(strip(t), 990) } });
const reply = (outputs, quick) => ({ version: '2.0', template: { outputs: outputs.slice(0, 3), quickReplies: quick ? qr(quick) : [] } });

const MENU = ['상담사에게 확인받기', '상담 답변 확인', '처음부터 다시'];
const WELCOME = '안녕하세요, 남구 청년정책 길 안내원 남길이예요! 나이, 사는 곳, 요즘 하는 일을 편하게 말해 주면 받을 수 있는 정책을 근거와 함께 찾아 드릴게요.';
const LAB = { ok: '자격 맞음', q: '확인 필요', no: '해당 없음' };
const WHEN = { open: '지금 신청 가능', soon: '곧 시작', next: '다음 기회' };

function userKey(body) {
  const id = body?.userRequest?.user?.id || 'anon';
  return 'kakao:' + crypto.createHash('sha256').update(String(id)).digest('hex').slice(0, 32);
}

function card(x) {
  const missing = x.r.filter(([v]) => v === 'q').map(([, l]) => l);
  const desc = [
    `${LAB[x.st]} · ${x.p.lv} · ${WHEN[x.p.when[0]]}`,
    `받을 수 있는 것: ${x.p.amt}`,
    missing.length ? `확인할 것: ${missing.join(', ')}` : `준비 서류: ${x.p.docs}`
  ].join('\n');
  const buttons = [];
  if (x.p.apply) buttons.push({ action: 'webLink', label: cut(x.p.apply[0].replace(/\s*\(.*\)$/, ''), 14), webLinkUrl: x.p.apply[1] });
  if (x.p.dl && x.p.dl[0]) buttons.push({ action: 'webLink', label: cut(x.p.dl[0][0] + ' 발급', 14), webLinkUrl: x.p.dl[0][2] });
  buttons.push({ action: 'webLink', label: '출처 보기', webLinkUrl: x.p.src[1] });
  return { title: cut(x.p.name, 40), description: cut(desc, 230), buttons: buttons.slice(0, 3) };
}

function results(S) {
  const rs = E.evaluate(S);
  const ok = rs.filter(x => x.st === 'ok'), q = rs.filter(x => x.st === 'q');
  let head = `찾았어요! 자격이 맞는 정책 ${ok.length}개, 확인이 필요한 정책 ${q.length}개예요.`;
  const now = [...ok, ...q].filter(x => x.p.when[0] === 'open');
  head += now.length ? `\n지금 신청할 수 있는 건 ${now.map(x => x.p.name).join(', ')}${E.COP(now[now.length - 1].p.name)}.` : (ok.length + q.length ? `\n지금 접수 중인 건 없지만, 2027년에 신청할 수 있는 정책 ${ok.length + q.length}개를 미리 준비할 수 있어요.` : '\n지금 접수 중인 건 없지만, 새 공고가 나오면 알려 드릴게요.');
  if (S.move) {
    const mv = [...ok, ...q].filter(x => x.p.c.some(c => c[0] === 'move')).map(x => x.p.name);
    if (mv.length) head += `\n남구로 이사 오면 ${mv.join(', ')}도 챙겨 보세요.`;
  }
  head += `\n(정책 자료 ${E.CHECKED} 확인 · 신청 전에 공고 원문을 확인해 주세요)`;
  const items = [...ok, ...q].slice(0, 10).map(card);
  const outs = [text(head)];
  if (items.length) outs.push({ carousel: { type: 'basicCard', items } });
  return reply(outs, MENU);
}

function ask(S, prefix) {
  const q = E.nextAsk(S);
  if (!q) return null;
  return reply([text((prefix ? prefix + '\n' : '') + q[1])], q[2]);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  // 선택: 오픈빌더 스킬 설정의 헤더 값과 맞춰 다른 곳에서 부르지 못하게 한다.
  if (process.env.KAKAO_SKILL_TOKEN && req.headers['x-namgil-token'] !== process.env.KAKAO_SKILL_TOKEN) return res.status(401).json({ error: 'token' });

  const body = req.body || {};
  const utter = String(body?.userRequest?.utterance || '').trim().slice(0, 300);
  const key = userKey(body);
  let st;
  try { st = (await store.getJSON(key)) || { S: E.emptyState(), ticket: null }; } catch (e) { st = { S: E.emptyState(), ticket: null }; }
  const save = async () => { try { await store.setJSON(key, st, STATE_TTL); } catch (e) {} };

  // 1) 위기 표현은 가장 먼저
  if (E.CRISIS.test(utter)) {
    return res.json(reply([text('이야기해 줘서 정말 고마워요. 많이 힘든 시간을 보내고 있는 것 같아요.\n지금 누군가와 이야기하고 싶다면 자살예방상담전화 109(24시간)나 정신건강위기상담 1577-0199(24시간)로 바로 연락할 수 있어요.\n원하면 남구청년센터 상담사와도 이어 드릴게요.')], ['상담사에게 확인받기', '정책 계속 찾기']));
  }

  // 2) 메뉴 명령
  if (!utter || /^(처음부터|다시 시작|시작|처음부터 다시)$/.test(utter)) {
    st = { S: E.emptyState(), ticket: st.ticket }; await save();
    const q = E.nextAsk(st.S);
    return res.json(reply([text(WELCOME), text(q[1])], ['26살 대명동 원룸 월세 알바', '31살 남구로 이사 예정 회사원', ...q[2]].slice(0, 6)));
  }
  if (utter === '상담사에게 확인받기') {
    try {
      const t = await T.createTicket({ S: st.S, channel: 'kakao' });
      st.ticket = t.id; await save();
      return res.json(reply([text(`남구청년센터 상담사에게 지금까지 정리한 조건만 넘겼어요. 이름과 연락처는 넘기지 않아요.\n접수번호: ${t.id}\n상담사가 답하면 '상담 답변 확인'을 눌러 확인해 주세요.`)], ['상담 답변 확인', '처음부터 다시']));
    } catch (e) {
      return res.json(reply([text('지금은 상담사 연결이 잠시 안 돼요. 잠시 뒤 다시 눌러 주세요.')], MENU));
    }
  }
  if (utter === '상담 답변 확인') {
    if (!st.ticket) return res.json(reply([text('아직 접수한 상담이 없어요. 결과를 본 뒤 \'상담사에게 확인받기\'를 눌러 주세요.')], MENU));
    const t = await T.getTicket(st.ticket).catch(() => null);
    if (!t) return res.json(reply([text('상담 기록을 찾지 못했어요. 상담은 30일 동안 보관돼요.')], MENU));
    if (t.status !== 'answered') return res.json(reply([text(`접수번호 ${t.id} 상담은 아직 상담사가 확인 중이에요. 조금만 기다려 주세요.`)], MENU));
    return res.json(reply([text(`상담사 답변이 왔어요 (접수번호 ${t.id})\n\n${t.answer.text}`)], ['처음부터 다시']));
  }
  if (utter === '정책 계속 찾기' || utter === '결과 다시 보기') {
    return res.json(ask(st.S) || results(st.S));
  }

  // 3) 말 이해: Gemini(3초 안에 못 오면 규칙) + 규칙 파서
  const rules = E.parseRules(utter), small = E.smallTalk(utter);
  let ai = null;
  try { ai = await understandText(utter, E.POLICY_CTX(), 3000); } catch (e) { ai = null; }
  const intent = ai?.intent || small.intent;
  const conds = /^ask_/.test(intent) ? { ...(ai?.conditions || {}) } : { ...rules, ...(ai?.conditions || {}) };
  const changed = Object.keys(conds).filter(k => k in st.S && conds[k] !== st.S[k]);
  Object.assign(st.S, conds);
  await save();

  const said = ai?.reply || small.reply || '';
  let prefix = '';
  if (said && (!changed.length || intent === 'smalltalk')) prefix = said;
  else if (changed.length) prefix = Object.keys(E.LABEL).filter(k => changed.includes(k) || (k === 'home' && changed.includes('rent'))).map(k => `${E.LABEL[k]}: ${E.factText(k, st.S)}`).join(' · ') + ' 알았어요!';
  else prefix = '음, 그건 제가 가진 자료로는 확인되지 않아요. 지어내지 않고, 필요하면 담당 부서에 연결해 드릴게요.';

  const next = ask(st.S, prefix);
  if (next) return res.json(next);
  if (!changed.length) return res.json(reply([text(prefix)], ['결과 다시 보기', ...MENU]));
  const r = results(st.S);
  r.template.outputs.unshift(text(prefix));
  r.template.outputs = r.template.outputs.slice(0, 3);
  return res.json(r);
};
