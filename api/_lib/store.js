// 저장소: Upstash Redis(REST). Vercel 통합이 넣어 주는 환경 변수를 그대로 읽는다.
// 저장소가 아직 없으면 함수 인스턴스 메모리에 잠깐 보관한다(시연용, 재시작하면 사라짐).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const mem = globalThis.__namgilMem || (globalThis.__namgilMem = { kv: new Map(), lists: new Map() });

async function cmd(args) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(3000)
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error);
  return d.result;
}

const persistent = Boolean(URL_ && TOKEN);

async function getJSON(key) {
  if (!persistent) return mem.kv.has(key) ? JSON.parse(mem.kv.get(key)) : null;
  const v = await cmd(['GET', key]);
  return v ? JSON.parse(v) : null;
}
async function setJSON(key, value, ttlSec) {
  const v = JSON.stringify(value);
  if (!persistent) { mem.kv.set(key, v); return; }
  await cmd(ttlSec ? ['SET', key, v, 'EX', String(ttlSec)] : ['SET', key, v]);
}
async function pushId(list, id, max = 200) {
  if (!persistent) { const a = mem.lists.get(list) || []; a.unshift(id); mem.lists.set(list, a.slice(0, max)); return; }
  await cmd(['LPUSH', list, id]);
  await cmd(['LTRIM', list, '0', String(max - 1)]);
}
async function listIds(list, n = 50) {
  if (!persistent) return (mem.lists.get(list) || []).slice(0, n);
  return (await cmd(['LRANGE', list, '0', String(n - 1)])) || [];
}

module.exports = { getJSON, setJSON, pushId, listIds, persistent };
