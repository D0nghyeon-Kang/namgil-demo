# 남길 시연 사이트

**청년이 남구에 남길 첫 발자국** — 대구 남구 청년정책 AI 상담 서비스 '남길'의 시연 페이지예요.
2026 대구광역시 남구 AI 행정혁신 경진대회 출품작입니다.

▶ **https://d0nghyeon-kang.github.io/namgil-demo/**

- 상담 화면은 시연용 규칙 엔진으로 동작해요. 서버나 AI API에 연결되어 있지 않고, 입력한 내용은 저장하지 않아요.
- 정책 카드의 조건과 출처는 2026-12-07에 확인한 보도·공고를 단순화한 것이에요. 실제 신청 전에는 공고 원문을 확인해 주세요.
- 대시보드 숫자는 시연용 가상 수치예요.

## AI 연결 (Vercel)

- `api/understand.js`: 청년이 쓴 문장을 Gemini로 읽어 조건값(나이·주거·활동·전입·소득)만 뽑는 서버리스 함수예요. 자격 판정은 하지 않아요.
- Vercel 환경 변수 `GEMINI_API_KEY`(필수), `GEMINI_MODEL`(선택, 기본 `gemini-3.5-flash-lite`).
- Vercel 주소(`*.vercel.app`)에서는 상담 앱이 이 함수를 쓰고, GitHub Pages에서는 규칙 파서로만 동작해요.

로컬에서 열기: `python3 -m http.server` 후 http://localhost:8000
