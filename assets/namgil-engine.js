/* 남길 공용 판정 엔진: 상담 앱(브라우저)과 서버(카카오톡 스킬·상담사 연결)가 같은 규칙을 쓴다. */
(function(root){
'use strict';
const CHECKED='2026-12-07';
const P=[
 {name:'남구 청년 중개보수·이사비 지원',apply:["남구청 누리집 (2027년 공고 예정)", "https://www.nam.daegu.kr"],dl:[["주민등록등본", "정부24", "https://www.gov.kr"]],amt:'최대 30만원 (중개보수·입주청소비)',docs:'임대차계약서, 중개보수·청소비 영수증, 주민등록등본',warn:'대구청년 부동산 중개수수료 지원과 함께 받을 수 있는지 확인 필요',org:'남구청년센터',lv:'남구',c:[['age',18,39],['move'],['home'],['inc',150]],
  when:['soon','2027년 시행 · 매월 선착순'],basis:'남구로 새로 전입하는 18~39세 무주택 청년 세대주, 기준중위소득 150% 이하. 중개보수·입주청소비 최대 30만원.',
  src:['프레시안 2026.11.30','https://www.pressian.com/pages/articles/2026113011533758442']},
 {name:'남구 청년임대주택',apply:["남구청 누리집 (모집 공고 예정)", "https://www.nam.daegu.kr"],dl:[],amt:'시세보다 낮은 임대료 (금액 미정)',docs:'모집 공고에서 안내 예정',warn:'',org:'남구청년센터',lv:'남구',c:[['age',18,39],['home'],['work',['재직','알바','창업']]],
  when:['soon','2027년 상반기 8호 개소 · 조례 제정 후 모집'],basis:'18~39세 무주택 근로청년 세대주 가구. 근로·사업소득이 있어야 함. 임대료는 시세보다 낮게.',
  src:['프레시안 2026.11.30','https://www.pressian.com/pages/articles/2026113011533758442']},
 {name:'대구청년 부동산 중개수수료 지원',apply:["사업 안내 기사 보기", "https://dk.breaknews.com/207104"],dl:[["주민등록등본", "정부24", "https://www.gov.kr"]],amt:'최대 30만원, 생애 1회',docs:'임대차계약서, 중개보수 영수증, 주민등록등본',warn:'남구 청년 중개보수·이사비 지원과 함께 받을 수 있는지 확인 필요',org:'대구청년센터',lv:'대구시',c:[['age',19,39],['move'],['home'],['inc',150]],
  when:['next','2027년 공고 예상 (2026년엔 4.1~11.30 접수)'],basis:'2026년 이후 대구로 전입했거나 대구 안에서 이사한 19~39세 무주택 청년 세대주, 기준중위소득 150% 이하, 임대차 거래금액 1억 5천만원 이하. 1인 최대 30만원, 생애 1회.',
  src:['브레이크뉴스 2026.4.2','https://dk.breaknews.com/207104']},
 {name:'청년월세 지원',apply:["복지로에서 신청", "https://www.bokjiro.go.kr"],dl:[["가족관계증명서", "전자가족관계등록시스템", "https://efamily.scourt.go.kr"], ["주민등록등본", "정부24", "https://www.gov.kr"]],amt:'월 최대 20만원, 최대 24개월',docs:'임대차계약서, 주민등록등본, 최근 3개월 월세 이체 내역, 가족관계증명서',warn:'',org:'복지로·주소지 행정복지센터',lv:'국가',c:[['age',19,34],['rent'],['inc',60]],
  when:['next','2027년 봄 접수 예상 (2026년엔 3.30~5.29)'],basis:'부모와 따로 사는 19~34세 무주택 청년, 청년가구 중위소득 60%·원가구 100% 이하. 월 최대 20만원, 최대 24개월. 복지로나 주소지 행정복지센터에서 신청.',
  src:['복지로 공지 2026.3.20','https://www.bokjiro.go.kr/ssis-tbu/cms/pc/customer/notice/1309500_1141.html']},
 {name:'청년내일저축계좌',apply:["복지로에서 신청", "https://www.bokjiro.go.kr"],dl:[["소득 증빙", "홈택스", "https://www.hometax.go.kr"]],amt:'정부가 월 30만원 적립 (본인 월 10만원 저축)',docs:'근로·사업소득 증빙, 신분증 (복지로 신청)',warn:'',org:'복지로·보건복지상담센터 129',lv:'국가',c:[['age',15,39],['work',['재직','알바','창업']],['inc',50]],
  when:['next','2027년 5월쯤 모집 예상 (2026년엔 5.4~5.20, 연 1회)'],basis:'근로·사업소득이 있는 15~39세, 가구 소득인정액 중위소득 50% 이하. 월 10만원 저축 시 정부가 월 30만원 적립.',
  src:['정책브리핑 2026','https://m.korea.kr/news/reporterView.do?newsId=148964255']},
 {name:'남구다운 청년 창업 지원',apply:["2026 공고문 보기", "https://www.venturesquare.net/announcement/1119312"],dl:[],amt:'사업화 자금 최대 2,000만원 (자부담 5% 이상)',docs:'사업 참여 신청서, 사업계획서 (공고문 참조)',warn:'',org:'남구청년센터',lv:'남구',c:[['age',18,39],['work',['창업']]],
  when:['next','2027년 가을 공고 예상 (2026년엔 10.2~11.12)'],basis:'남구에서 창업하려는 청년 예비창업자(팀). 재직 중인 청년은 예비창업 유형에서 제외. 사업화 자금 최대 2,000만원.',
  src:['벤처스퀘어 공고 2026.10','https://www.venturesquare.net/announcement/1119312']},
 {name:'대구 청년카페 취트키',apply:["대구취트키.kr에서 신청", "https://xn--2e0bu9hps0a9pc89c.kr"],dl:[],amt:'무료 프로그램',docs:'온라인 신청 후 상담',warn:'',org:'대구청년센터',lv:'대구시',c:[['age',15,39],['work',['구직','알바']]],
  when:['next','2027년 모집 공고 대기'],basis:'15~39세 미취업 청년 대상 진로상담·멘토링·취업 프로그램. 35~39세는 정원의 30% 안에서 참여.',
  src:['쿠키뉴스 2026.4.6','https://www.kukinews.com/article/view/kuk202604060027']}
];
const CRISIS=/죽고\s*싶|자살|사라지고\s*싶|살기\s*싫|그만\s*살/;
// 받침 여부: 끝의 괄호·공백은 건너뛰고, 숫자는 읽는 소리(영·일·삼·육·칠·팔)로 판단
const HASB=w=>{const t=String(w).replace(/[\s)\]』」.,·]+$/,'');const ch=t.slice(-1),c=t.charCodeAt(t.length-1);
 if(c>=44032&&c<=55203)return (c-44032)%28>0; if(/[0-9]/.test(ch))return '013678'.includes(ch); return false};
const COP=w=>HASB(w)?'이에요':'예요';
const JO=w=>HASB(w)?'은':'는';
function parseRules(t){
 const o={};
 const m=t.match(/(\d{2})\s*(살|세)/);if(m)o.age=+m[1];
 if(/대명|봉덕|이천|남구 (거주|살)|살아요$/.test(t)&&!/이사/.test(t))o.move=false;
 if(/이사|전입/.test(t))o.move=true;
 if(/월세/.test(t)){o.rent=true;o.home=true}
 if(/전세/.test(t)){o.rent=false;o.home=true}
 if(/부모|본가|기숙사/.test(t)){o.home=false;o.rent=false}
 if(/취준|구직|취업 ?준비|미취업/.test(t))o.work='구직';
 if(/알바|아르바이트/.test(t))o.work='알바';
 if(/회사|재직|직장/.test(t))o.work='재직';
 if(/창업/.test(t))o.work='창업';
 if(/50% 이하|수급|차상위/.test(t))o.income='l50';
 else if(/50~150/.test(t))o.income='m150';
 else if(/넘어|초과/.test(t))o.income='high';
 else if(/모름|모르|건너뛰/.test(t))o.income='?';
 return o;
}
function smallTalk(t){
 if(/^(안녕|하이|ㅎㅇ|헬로|반가)/.test(t))return {intent:'greet',reply:'안녕하세요! 반가워요. 나이, 사는 곳, 요즘 하는 일을 알려 주면 받을 수 있는 정책을 찾아 드릴게요.'};
 if(/고마|감사|땡큐|ㄱㅅ/.test(t))return {intent:'thanks',reply:'천만에요! 더 궁금한 게 있으면 언제든 물어봐 주세요.'};
 if(/누구|뭐 ?하는|뭘 ?할 ?수|어떻게 ?써|사용법/.test(t))return {intent:'ask_service',reply:'저는 남구 청년정책 길 안내원 디딤이에요. 내 상황을 말해 주면 국가·대구시·남구 정책 중 받을 수 있는 걸 근거와 함께 찾아 드려요.'};
 if(/ㅋㅋ|ㅎㅎ|힘들|피곤|심심|막막/.test(t))return {intent:'smalltalk',reply:'그 마음 알 것 같아요. 제가 도울 수 있는 건 받을 수 있는 정책을 찾아 드리는 거예요. 같이 찾아볼까요?'};
 const pol=P.find(p=>t.includes(p.name.replace(/ 지원$/,''))||p.name.split(' ').some(w=>w.length>2&&t.includes(w)));
 if(pol&&/\?|뭐|알려|어때|언제|얼마|어떻게/.test(t))return {intent:'ask_policy',reply:`${pol.name}에서 받을 수 있는 것은 ${pol.amt}${COP(pol.amt)}. 신청 시기: ${pol.when[1]}. 내 조건을 알려 주면 받을 수 있는지도 확인해 드릴게요.`};
 return {intent:'other',reply:''};
}
function HOW(k,a,p){
 if(k==='inc')return `<b>가구 소득이 기준 중위소득 ${a}% 이하인지</b> 확인이 필요해요. 2026년 1인 가구 기준 중위소득(100%)은 월 약 256만원이에요. 정확한 소득 판정은 신청하면 기관이 계산해 줘요.${p.apply&&/복지로/.test(p.apply[0])?' 미리 보려면 복지로의 자가점검을 써 보세요.':''}`;
 if(k==='age')return '나이를 알려 주면 바로 확인돼요.';
 if(k==='move')return '남구로 새로 전입하는지(전입신고) 알려 주세요.';
 if(k==='home'||k==='rent')return '지금 사는 집이 월세·전세인지, 부모님 집인지 알려 주세요.';
 if(k==='work')return '요즘 하는 일(취업 준비, 알바, 회사, 창업)을 알려 주세요.';
 return '담당 기관에 확인이 필요해요.'}
const ASK=[
 ['age','몇 살인지 알려 줄래요? 정책마다 나이 기준이 달라서요.',['24살','29살','35살']],
 ['home','지금 어떻게 살고 있어요?',['원룸 월세','전세','부모님 집']],
 ['work','요즘은 무슨 일을 하고 있어요?',['취업 준비 중','알바 중','회사 다녀요','창업 준비 중']],
 ['move','남구에 이미 살고 있어요, 아니면 이사 올 예정이에요?',['대명동 살아요','남구로 이사 예정']],
 ['income','소득도 여쭤봐도 될까요? 정책마다 기준이 달라서 물어보는 거예요. 말하기 싫으면 건너뛰어도 괜찮아요.',['중위소득 50% 이하','50~150%','150% 넘어요','건너뛰기']]
];
function incV(S,lim){const i=S.income;if(i==null||i==='?')return 'q';if(i==='l50')return 'y';if(i==='high')return 'n';return lim>=150?'y':lim>50?'q':'n'}
function checkWith(p,S){let st='ok';const r=[];
 for(const [k,a,b] of p.c){let v;
  if(k==='age')v=S.age==null?'q':(S.age>=a&&S.age<=b?'y':'n');
  if(k==='move')v=S.move==null?'q':S.move?'y':'n';
  if(k==='home')v=S.home==null?'q':S.home?'y':'n';
  if(k==='rent')v=S.rent==null?'q':S.rent?'y':'n';
  if(k==='work')v=S.work==null?'q':(a.includes(S.work)?'y':'n');
  if(k==='inc')v=incV(S,a);
  r.push([v,{age:`${a}~${b}세`,move:'신규 전입',home:'무주택·독립',rent:'월세',work:'근로·활동',inc:`소득 중위 ${a}% 이하`}[k],k,a]);
  if(v==='n')st='no';else if(v==='q'&&st!=='no')st='q'}
 return {st,r}}
function evaluate(S){const rank={ok:0,q:1,no:2},wr={open:0,soon:1,next:2};return P.map(p=>({p,...checkWith(p,S)})).sort((a,b)=>rank[a.st]-rank[b.st]||wr[a.p.when[0]]-wr[b.p.when[0]])}
function nextAsk(S){return ASK.find(([k])=>S[k]===null)||null}
const LABEL={age:'나이',home:'사는 곳',work:'하는 일',move:'남구',income:'소득'};
function factText(k,S){const v=S[k];if(v===null||v===undefined)return null;
 if(k==='age')return v+'살';
 if(k==='home')return S.rent?'월세 (독립)':S.rent===false&&v?'전세 (독립)':v?'독립 거주':'부모님 집';
 if(k==='work')return ({구직:'취업 준비',알바:'알바',재직:'회사 다님',창업:'창업 준비'})[v];
 if(k==='move')return v?'이사 올 예정':'이미 살아요';
 if(k==='income')return ({l50:'중위 50% 이하',m150:'중위 50~150%',high:'중위 150% 초과','?':'말하지 않음'})[v];}
function emptyState(){return {age:null,home:null,rent:null,work:null,move:null,income:null}}
const POLICY_CTX=()=>P.map(p=>`- ${p.name}(${p.lv}): ${p.basis} 받을 수 있는 것: ${p.amt}. 신청 시기: ${p.when[1]}. 준비 서류: ${p.docs}.`).join('\n');
const API={CHECKED,P,CRISIS,JO,COP,parseRules,smallTalk,HOW,ASK,checkWith,evaluate,nextAsk,LABEL,factText,emptyState,POLICY_CTX};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.NamgilEngine=API;
})(typeof window!=='undefined'?window:globalThis);
