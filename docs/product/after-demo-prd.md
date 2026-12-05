# After Demo MVP PRD (Product Requirements Document)

- 작성일: 2026-12-05
- 브랜치: `sjungwon03/after-demo-mvp`
- 기반 문서: [After Demo 기능 기획안](./after-demo-feature-plan.md), [국내 Git 기반 개발 행사 조사 · 2025](../research/korea-git-events-2025/README.md)
- 문서 성격: **구현·배포용 MVP 제품 요구사항 정의서(PRD)**이며, 사용자 실측·시장 수요 검증 완료 보고가 아니다.

---

## 1. 제품 개요 및 목표

**After Demo**는 해커톤·외부 팀 프로젝트 종료 후, 공개 GitHub 저장소의 제한된 작업 기록(커밋·PR·README)과 본인 회고를 결합해 **근거가 연결된 개인 경험 카드**와 **선택적 면접 답변 초안**을 정리·수정·Markdown 내보내기까지 완료할 수 있게 돕는 웹 애플리케이션이다.

### 1.1 타깃 사용자 및 제약
- **대상**: 해커톤·외부 개발 행사·장기 개발 프로그램에서 **공개 GitHub 저장소에 코드 또는 문서 작업 기록이 남은 참여자**.
- **입력 제약 (MVP)**:
  - **공개 GitHub 저장소만 지원**한다. 비공개 저장소 OAuth 연동, GitHub Personal Access Token(PAT) 입력, GitLab, 다중 저장소 연동은 MVP에서 제외한다.
  - 코드와 문서가 모두 있을 필요는 없으며, README/문서 커밋만 있는 참여자도 사용할 수 있다.
- **맥락 인용 원칙**:
  - [국내 Git 기반 행사 조사](../research/korea-git-events-2025/README.md)의 22개 공개 사례(해커톤 19개 + 장기 개발·기여 프로그램 3개)와 주요 5개 행사 공개 참가 규모 참고 합계(약 2,692명)는 **배경 맥락 사례**일 뿐이며, 전국 전수조사·고유 사용자 수·유료 수요·시장 규모로 주장하지 않는다.
  - 본 제품 UI·문서·시연에서는 **없는 사용자 실측치, 시간 절감 수치, 실제 면접 합격·성과를 절대 주장하지 않는다.**

---

## 2. 엄격한 제품 가드레일 (Non-Negotiable Rules)

1. **AI 객관적 기여율·팀원 순위 기능 완전 제외**: 커밋 수·변경 라인 수·작성자 일치로 개인 기여 비율이나 팀원 순위를 산정·표시하지 않는다.
2. **기여 인증 오인 방지 및 3단계 확인 상태 구분**:
   - Git 작성자(username/이름/이메일) 일치나 링크 첨부는 **실제 기여 인증이 아님**을 UI에 상시 고지한다(병합·스쿼시·페어 프로그래밍·공유 계정·오프라인 기여 한계 명시).
   - 모든 카드 문장·주장은 아래 3가지 확인 상태 중 하나로 명시적 구분 표시한다.
     - `자기보고`: 사용자 회고/직접 편집 입력만 존재하며 원문 기록과 연결되지 않음.
     - `자료 첨부·미대조`: 커밋/PR/README/배포 링크가 첨부되었으나 해당 주장과의 일치 여부는 대조하지 않음.
     - `해당 주장과 원문 대조`: 첨부된 커밋 메시지/PR 제목·본문/README 발췌 텍스트 범위 내에서 사용자가 대조 확인함(대조 범위 외 사실이나 외부 성과를 보증하지 않음).
   - 사용자가 카드 문장을 수정하면 기존 대조 상태가 깨질 수 있으므로 `재확인 필요` 플래그를 표시한다.
3. **무추론·무창작(Anti-Hallucination) 원칙**:
   - 기록이나 사용자 입력에 없는 역할, 성과 수치, 인과관계, 기술 선택 이유, 배움을 AI나 규칙 로직이 절대 지어내지 않는다.
   - 팀 전체 성과를 개인 성과로 임의 전환하지 않는다.
   - 근거가 부족한 항목은 `근거 부족 · 추가 확인 필요` 또는 `미기재`로 노출하고 빈칸을 허용한다.
4. **심사 체험용 실제 예시 공개 저장소 제공 (Mock 성공 시연 금지)**:
   - 원클릭 예시 버튼으로 2025년 조사에서 확인된 실제 공개 GitHub 저장소를 입력해 **실제 GitHub 공개 REST API를 호출**한다.
   - 추천 예시 저장소 (2026-12-05 공개 API 응답 실확인):
     - 예시 1 (다수 팀원·PR·README 보유, 개인화 비교 시연 가능): `https://github.com/PillTipKR/Pilltip` (계정 예시: `GiyunKim00` 또는 `Martinel2`, SW중심대학 디지털 경진대회 2025 SW부문 출전팀 공개 저장소)
     - 예시 2 (단기 해커톤 백엔드·PR·README 보유): `https://github.com/Couque-d-Asse/Backend` (계정 예시: `jys0615`, K-HTML 해커톤 2025 출품 저장소)
   - 고정(hardcoded) 더미 결과나 가짜 AI 응답으로 분석 성공을 시연하지 않는다.
5. **Gemini 키 없는 체험 모드 명시**:
   - 사용자가 Gemini API 키를 입력하지 않아도 1~3단계 전체 흐름(실제 공개 GitHub 수집 → 작업 후보 분류 → 회고 입력 → 규칙 기반 카드 정리·편집 → Markdown 내보내기 → 템플릿 기반 면접 질문 구조화)을 체험할 수 있다.
   - 이때 화면 상단, 카드 생성 영역, 면접 준비 영역, Markdown 내보내기 메타 헤더에 **"AI 미실행 (규칙 기반 정리 모드)"** 상태를 명확히 표시한다.

---

## 3. AI BYOK (Gemini) 요구사항 및 보안·기술 검증

### 3.1 최신 공식 Google Gemini 문서 검증 결과 (2026-12-05 확인)
- **공식 문서 출처**:
  - Models: `https://ai.google.dev/gemini-api/docs/models`
  - Choosing a model: `https://ai.google.dev/gemini-api/docs/choosing-a-model`
  - Quickstart: `https://ai.google.dev/gemini-api/docs/quickstart`
  - Structured outputs: `https://ai.google.dev/gemini-api/docs/structured-output`
  - API keys: `https://ai.google.dev/gemini-api/docs/api-key`
  - API errors & Troubleshooting: `https://ai.google.dev/gemini-api/docs/api-errors`, `https://ai.google.dev/gemini-api/docs/troubleshooting`
- **권장 공식 SDK**: `@google/genai` (JavaScript/TypeScript, Node.js 22+ 권장 — 로컬 확인: `Node v22.23.2`).
- **선택 모델**:
  - **기본 모델**: **`gemini-4-hydrogen`**
    - 선정 이유: 공식 문서 기준 **Free 및 Paid API 티어 모두 지원**(BYOK 무료 AI Studio 키 호환), 1M 컨텍스트, 빠르고 비용 효율적이며, 공식 비교에서 `gemini-3.8-flash` 대비 근거 없는 주장(fabricated claims)을 5배 이상 줄이고 누락된 맥락을 추측 대신 플래깅하는 특성이 After Demo의 무창작 원칙과 직결된다.
  - **선택 보조 모델(사용자 선택 가능)**: **`gemini-3.5-flash-lite`** (Free/Paid API 티어 지원, 초저지연 JSON 구조화 출력).
  - **기본값 제외 모델**: `gemini-4-neon`, `gemini-4-carbon`(Paid API 티어 전용이라 무료 BYOK 키에서 실패 위험), `gemini-4-argon`(2026-12-15 deprecated 예정), Gemini 1.5/2.0 계열(deprecated/EOL).
- **호출 인터페이스**:
  - 서버 Route Handler에서 `@google/genai`의 `new GoogleGenAI({ apiKey })`로 요청별 일회성 클라이언트 생성.
  - 공식 문서 권장 Interactions API(`ai.interactions.create` + JSON Schema `response_format`) 또는 설치된 SDK 버전의 `ai.models.generateContent`(`responseMimeType: "application/json"`, `responseSchema`) 중 2단계 설치 패키지 타입·동작을 검증한 안정 메서드를 사용하고, 응답은 `zod` 스키마로 엄격 검증한다.

### 3.2 BYOK 키 수명주기 및 절대 보안 원칙
- **클라이언트 메모리 전용 유지**:
  - 사용자가 입력한 Gemini API 키는 **React 컴포넌트 메모리 상태(세션 메모리)에서만 유지**한다.
  - `localStorage`, `sessionStorage`, Cookie, IndexedDB, URL 쿼리/해시, 숨겨진 form state 직렬화에 **절대 저장하지 않는다**.
  - **"키 지우기" 버튼**을 항상 제공하고, 입력 필드는 기본 마스킹(`type="password"`) + 표시 토글을 지원한다.
- **서버 API 라우트 경유 시 비영속 처리**:
  - 브라우저는 Next.js 서버 Route Handler(`/api/ai/card`, `/api/ai/interview`)로 요청 시 HTTP 요청 헤더 `x-gemini-api-key`로 키를 전달한다(URL 파라미터 전달 금지).
  - 서버는 해당 요청 처리 스코프 안에서만 키를 사용해 Gemini API를 호출하고 즉시 메모리 참조를 해제한다.
  - 서버 환경변수(`process.env.GEMINI_API_KEY` 등)를 공유 키로 폴백하거나 저장하지 않는다.
  - `Cache-Control: no-store` 헤더를 강제한다.
- **절대 비노출 범위**:
  - 저장소 파일, 공유 환경변수, 서버/클라이언트 콘솔 로그, URL, 분석 이벤트, HTTP 오류 응답 본문, UI 에러 메시지, Markdown 내보내기 결과에 **API 키 원문 또는 일부를 절대 기록·노출하지 않는다**(에러 메시지 sanitize 필터 적용).
- **오류 상태 처리 (`ai.google.dev/gemini-api/docs/api-errors` 기준)**:
  - `401 authentication` / `400 invalid_request` (`API_KEY_INVALID`): **"잘못되었거나 만료된 Gemini API 키입니다."** 안내 (자동 재시도 안 함, 키 수정/지우기 안내).
  - `403 permission_denied` / `402 payment_required`: **"API 키 권한 또는 프로젝트 설정(인증·결제·키 제한)을 확인해 주세요."** 안내 (2026-05-28 이후 AI Studio Auth 키 및 제한 없는 Standard 키 거부 정책 참고 안내 포함).
  - `429 rate_limit_exceeded` / `quota_exceeded` / `too_many_requests`: **"요청 한도 또는 일일 쿼터를 초과했습니다."** 안내 + 즉시 **규칙 기반 모드 전환** 선택지 제공.
  - `500`/`503`/`504` / Fetch 네트워크 오류 / 타임아웃: **"네트워크 또는 Gemini 서비스 일시 오류"** 안내 + 재시도 또는 규칙 기반 계속하기 버튼 제공.

---

## 4. 핵심 제품 흐름 (3단계 사용자 여정)

### 단계 1: 공개 GitHub 기록 수집 및 작업 후보 확인
- **입력**:
  - 공개 GitHub 저장소 URL (`https://github.com/{owner}/{repo}` — 브랜치/트리 URL 붙여넣기도 `owner/repo`로 정규화 파싱)
  - 본인 GitHub 계정 (`username` 또는 커밋 작성자명, 대소문자 무시 매칭)
  - 활동 기간 (`시작일` ~ `종료일`, 기본값은 미지정 또는 사용자 선택, 기간 필터 적용 여부 명시)
  - 선택 입력: 배포/팀 데모 링크 (선택 맥락으로만 저장, 자동 크롤링/성과 대조는 하지 않으며 `자료 첨부·미대조`로 표기)
  - 심사 체험용 원클릭 예시 버튼 2개 (`PillTipKR/Pilltip`, `Couque-d-Asse/Backend`)
- **수집 범위 및 명시적 상한 (GitHub Public REST API, 비인증 60 req/hr 대응)**:
  - 저장소 메타정보 1회 조회 (`/repos/{owner}/{repo}`) — 비공개/존재하지 않는 저장소 시 `404`/`403` 사유 명시.
  - 커밋 목록 최대 **50건** 조회 (`/repos/{owner}/{repo}/commits?per_page=50`, `since`/`until` 기간 필터 적용). 50건 도달 시 **절단(truncated) 경고** 표시.
  - Pull Requests 최대 **30건** 조회 (`/repos/{owner}/{repo}/pulls?state=all&per_page=30`). 기간·작성자 필터 및 상한 절단 여부 명시.
  - README 조회 (`/repos/{owner}/{repo}/readme`), 최대 **8,000자**로 절단하며 절단 시 명시.
  - 응답 헤더 `x-ratelimit-remaining`, `x-ratelimit-limit`, `x-ratelimit-reset`을 파싱해 **GitHub API 잔여 한도 및 리셋 시각**을 UI에 표시.
  - **빈 결과 vs 조회 실패 구분**: 조회 성공했으나 매칭 기록 0건인 경우("해당 기간·계정으로 일치하는 공개 커밋/PR 없음 — 기여 부재를 뜻하지 않음")와 API 오류/403 rate-limit/404 접근 불가를 명확히 분리 표시.
  - **개인 작업 후보 제시**: 계정 매칭 커밋·PR 및 README 근거 항목을 후보 리스트로 제시하고, 매칭되지 않은 기타 저장소 커밋/PR도 사용자가 직접 선택해 "공동/팀 성과" 또는 "내 작업(다른 이메일/스쿼시 커밋)"으로 편입할 수 있도록 토글 제공.

### 단계 2: 귀속 구분 · 핵심 3질문 회고 · 개인 경험 카드 생성 및 수정
- **귀속 구분 검수**:
  - 각 작업 후보에 대해 사용자가 **`본인` / `공동` / `팀 성과` / `제외`**를 선택·수정할 수 있다.
  - 상단에 귀속 한계 배너를 표시한다: *"Git 작성자 일치는 실제 기여 인증이 아닙니다. 병합·스쿼시·페어 작업·공유 계정·문서 외 기여는 기록과 다를 수 있으므로 직접 분류해 주세요."*
- **핵심 3질문 회고 (빈칸·미기재 허용)**:
  1. **① 내가 맡은 일**: 이 프로젝트에서 본인이 직접 맡아 수행한 역할과 범위는 무엇인가요?
  2. **② 문제에서 무엇을 왜 바꿨나**: 작업 중 막혔거나 고민한 문제에서 어떤 선택을 했고, 왜 그렇게 바꿨나요?
  3. **③ 결과와 배운 점**: 확인된 결과·한계와 이번 경험에서 배운 점은 무엇인가요? (수치나 결과가 없으면 비워 두셔도 됩니다)
- **꼭 필요한 누락만 추가 질문 (최대 2개)**:
  - 3질문 답변과 선택된 작업 후보를 점검해 핵심 공백(예: 선택한 변경의 이유 누락, 공동 작업에서 본인 담당 경계 미기재, 결과/한계 미기재)이 있을 때만 **짧은 추가 질문 1~2개**를 생성(AI 모드: Gemini 구조화 출력 / 비AI 모드: 규칙 기반 공백 감지). 추가 질문도 건너뛰기/미기재 허용.
- **개인 경험 카드 생성 및 직접 수정**:
  - 카드 섹션 구성:
    1. 프로젝트 소개 & 팀 결과물 링크 (저장소 링크 + 선택 배포/데모 링크)
    2. 내 역할과 행동 (`본인`/`공동` 분류 항목 기반)
    3. 주요 결정과 이유
    4. 결과 및 한계 (팀 성과 분리 표기, 근거 없는 수치 생성 금지)
    5. 배운 점 (사용자 미기재 시 `미기재` 유지)
    6. 연결된 근거 목록 (커밋 SHA/PR 번호/README 링크 + 수집 범위 요약)
  - **문장별 근거 & 확인 상태 표시**: 각 주장 항목마다 연결된 근거 링크(커밋/PR/README)와 확인 상태 배지(`자기보고` / `자료 첨부·미대조` / `해당 주장과 원문 대조`)를 표시하고, 사용자가 원문 대조 여부를 직접 체크·변경할 수 있다.
  - **직접 수정·삭제**: 모든 문장은 인라인 편집·삭제 가능하며, 기존 대조 문장을 수정하면 `재확인 필요` 상태를 표시한다.

### 단계 3: Markdown 내보내기 및 선택적 면접 예상 질문·답변 초안
- **Markdown 내보내기**:
  - 최종 편집 버전을 기반으로 Markdown 생성 (클립보드 복사 + `after-demo-{repo}-{username}.md` 파일 다운로드).
  - 포함 내용: 생성 모드(`Gemini {model}` 또는 `AI 미실행 · 규칙 기반`), 수집 범위·기간·절단/제한 고지, 카드 섹션별 최종 문장, 문장별 확인 상태(`자기보고` / `자료 첨부·미대조` / `해당 주장과 원문 대조`), 출처 링크(커밋/PR/README/선택 데모 링크), (생성한 경우) 면접 예상 질문·답변 초안.
  - **Gemini API 키는 절대 포함하지 않는다.**
- **선택적 면접 예상 질문 3개 + 근거 기반 답변 초안**:
  - 카드 완성 후 사용자가 원할 때 **"면접 질문·답변 초안 생성"** 버튼으로 실행.
  - **예상 질문 3개**: 담당 범위·경계, 선택 이유/대안, 난관·결과 확인·한계/개선점 축에서 카드 문장과 연결해 생성.
  - **답변 초안 구조**: `상황` → `본인 행동` → `선택 이유` → `결과·한계` 4단 구조.
  - 각 질문·답변마다 **연결된 카드 문장 ID·근거 링크**, **원문 근거 vs 사용자 보충 입력 구분**, **근거 부족 항목(`추가 질문 / 미기재`)**을 명시한다.
  - 사용자가 답변 초안을 직접 수정·보충할 수 있으며, 카드 문장이 이후 수정되면 면접 질문·답변에 `카드 수정됨 · 재확인 필요` 배지를 표시한다.
  - 키가 없는 규칙 기반 모드에서는 카드 섹션과 빈칸 여부에 맞춘 **고정 구조화 질문 3개 + 근거 인용 템플릿 초안**을 제공하고 **"AI 미실행 (규칙 기반 템플릿)"** 상태를 명시한다.

---

## 5. 기술 스택 및 아키텍처

### 5.1 기술 스택 (35분 구현·배포 최적화)
| 영역 | 선택 기술 | 선정 이유 |
|---|---|---|
| 프레임워크 | **Next.js (App Router) + TypeScript** | 단일 저장소에서 UI + 서버 API Route Handler(GitHub 수집, Gemini BYOK 프록시) 동시 구현, Vercel 무설정 배포 |
| 스타일링 | **Tailwind CSS** | 별도 디자인 시스템 세팅 없이 깔끔한 3단계 워크스페이스·배지·카드 UI 신속 구현 |
| AI SDK | **`@google/genai`** | 공식 Google Gemini JS/TS SDK, Node 22+ 호환, `gemini-4-hydrogen` / `gemini-3.5-flash-lite` 지원 |
| 스키마 검증 | **`zod`** | 입력 검증, API 페이로드 검증, Gemini JSON 응답 런타임 검증 |
| 상태 관리 | **React Client State (`useState` / `useReducer`)** | DB·로그인 없이 세션 메모리 내 3단계 흐름 관리, BYOK 키 비영속 보안 보장 |
| 테스트 | **Node 내장 `node:test` (`tsx` 또는 `tsc` 기반) + `tsc --noEmit` + `next build`** | 무거운 테스트 러너 설정 없이 핵심 순수 로직(URL 파서, 필터, 규칙 기반 생성, Markdown, 키 비노출) 신속 검증 |

### 5.2 시스템 아키텍처
```text
[Browser (React Client, Session Memory Only)]
  ├─ Step 1: Repo URL / Username / Date Range / Example Buttons
  ├─ BYOK Panel: Gemini API Key (Memory only, Clear button, Model selector)
  ├─ Step 2: Candidate Attribution (Self/Co/Team) + 3 Questions + Follow-up + Editable Card
  └─ Step 3: Markdown Export + Optional Interview Q&A (3 questions)
         │
         ├── POST /api/github/collect (Next.js Route Handler)
         │     └─ Public GitHub REST API (repo, commits<=50, pulls<=30, readme<=8KB)
         │     └─ Returns normalized evidence + scope/truncation/rate-limit metadata
         │
         ├── POST /api/ai/card (Next.js Route Handler, Cache-Control: no-store)
         │     └─ Header: x-gemini-api-key (ephemeral per-request, never logged/stored)
         │     └─ Calls @google/genai (gemini-4-hydrogen) with anti-hallucination prompt & JSON schema
         │
         └── POST /api/ai/interview (Next.js Route Handler, Cache-Control: no-store)
               └─ Header: x-gemini-api-key (ephemeral per-request, never logged/stored)
               └─ Generates 3 grounded interview Q&As (Situation/Action/Reason/Result-Limit)
```

### 5.3 핵심 데이터 모델 (세션 메모리 타입)
- `ProjectInput`: `{ repoUrl, owner, repo, username, startDate?, endDate?, demoUrl? }`
- `CollectionReport`: `{ status: 'ok' | 'partial' | 'error', fetchedAt, branch, commitsLimit: 50, commitsFetched, commitsTruncated, pullsLimit: 30, pullsFetched, pullsTruncated, readmeIncluded, readmeTruncated, rateLimit: { limit, remaining, resetAt }, warnings: string[], errorReason? }`
- `EvidenceItem`: `{ id, type: 'commit' | 'pr' | 'readme', title, summary, url, authorLogin?, authorName?, date?, matchedUser: boolean, attribution: 'self' | 'co' | 'team' | 'excluded' }`
- `ReflectionInput`: `{ roleAnswer, decisionAnswer, resultLearningAnswer, followUpAnswers: { id, question, answer }[] }`
- `VerificationStatus`: `'self_reported' | 'evidence_attached_unverified' | 'matched_against_source'`
- `CardClaim`: `{ id, section: 'role' | 'decision' | 'result_limit' | 'learning', text, attribution: 'self' | 'co' | 'team', evidenceIds: string[], verificationStatus: VerificationStatus, needsRecheck: boolean, isMissingPlaceholder?: boolean }`
- `PortfolioCard`: `{ mode: 'gemini' | 'rule_based', model?: string, projectIntro, repoUrl, demoUrl?, claims: CardClaim[], nextChecks: string[], updatedAt }`
- `InterviewQA`: `{ id, focus, question, linkedClaimIds: string[], evidenceIds: string[], draft: { situation, action, reason, resultAndLimit }, missingInfo: string[], userSupplement: string, needsRecheck: boolean }`

---

## 6. 범위 축소 조정 및 미구현 범위 (35분 MVP 기준)

35분 내 완성도 높은 구현·검증·배포를 위해 아래 항목은 명시적으로 범위를 조정·제외한다.

| 구분 | 항목 | 조정 사유 및 처리 방침 |
|---|---|---|
| 제외 (MVP 밖) | 비공개 GitHub OAuth / PAT 입력, GitLab, 다중 저장소 | 인증·보안·토큰 관리 부담이 커 공개 단일 저장소 검증을 우선 |
| 제외 (영구 가드레일) | AI 객관적 기여율 산정, 팀원 순위/점수화 | Git 기록만으로 기여 비율의 진실성을 판정 불가 |
| 축소 | 커밋 파일 diff 전체 수집 | GitHub 비인증 API 60 req/hr 한도 소진을 막기 위해 커밋 목록(최대 50)·PR(최대 30)·README 본문(최대 8,000자)만 수집하고, 파일별 세부 diff 미조회 사실을 UI에 명시 |
| 축소 | 서버 DB·로그인·이력 저장 | 35분 MVP 및 BYOK 비영속 보안 원칙에 따라 세션 메모리 + Markdown 내보내기만 제공 |
| 축소 | 외부 배포/데모 링크 자동 크롤링·검증 | 선택 맥락 링크로만 보존하고 `자료 첨부·미대조`로 표기 |
| 축소 | 음성 모의면접·답변 점수화·실시간 스트리밍 | 텍스트 기반 근거 연결 Q&A 3개 편집·내보내기에 집중 |

---

## 7. 로컬 환경·배포 현황 및 35분 구현·배포 계획

### 7.1 로컬 환경 점검 결과 (2026-12-05 확인)
- **툴체인**: `Node v22.23.2`, `npm 10.9.8`, `pnpm 12.21.0` — Next.js + `@google/genai` 개발 즉시 가능.
- **Git / GitHub**: `origin = https://github.com/sjungwon03/gdg-devfest-afk-team-25.git`, `gh auth status` 활성 계정 `sjungwon03` (`repo`, `workflow` 스코프 확인), `git ls-remote --heads origin` 정상 동작. 기존 `sjungwon03-ai` 403 이력은 해결됨.
- **Vercel CLI**: 로컬에 `vercel` CLI **미설치** (`which vercel` 미발견, 글로벌 패키지 없음) 및 로컬 인증 디렉터리(`~/Library/Application Support/com.vercel.cli`, `~/.vercel`) **미존재**.
  - **배포 리스크 및 대응**: 인증 우회·토큰 추출 금지 원칙에 따라, 2단계에서 Vercel 배포를 진행하려면 코디네이터/사용자가 (a) Vercel CLI 설치 후 로그인(`vercel login`) 또는 배포 토큰 제공, 또는 (b) GitHub 저장소와 Vercel 프로젝트 연결 중 하나를 확인해 주어야 한다. 만약 배포 인증이 미확보된 경우 로컬 프로덕션 빌드(`pnpm build`) 및 `next start` 검증 완료 상태로 즉시 에스컬레이션/보고한다.

### 7.2 35분 구현·배포 타임박스 계획 (2단계)
1. **0~6분 — 프로젝트 초기화 및 핵심 타입·유틸 구축**:
   - Next.js(App Router) + TypeScript + Tailwind + `@google/genai` + `zod` 세팅(`package.json`, `tsconfig.json`, `next.config.ts`).
   - 공통 타입(`src/lib/types.ts`), GitHub URL 파서·수집 정규화(`src/lib/github.ts`), 규칙 기반 카드·면접·Markdown 생성기(`src/lib/rule-engine.ts`, `src/lib/markdown.ts`).
2. **6~15분 — 서버 API 라우트 구현**:
   - `POST /api/github/collect`: 공개 GitHub REST API 수집, 범위/절단/rate-limit 헤더 파싱, 404/403/빈 결과 구분.
   - `POST /api/ai/card` & `POST /api/ai/interview`: BYOK 헤더(`x-gemini-api-key`) 수신, `@google/genai`(`gemini-4-hydrogen` 기본) 호출, 엄격 무창작 시스템 프롬프트 + JSON Schema + Zod 파싱, 오류 코드 매핑 및 키 비노출 sanitize.
3. **15~26분 — 3단계 프론트엔드 UI 구현**:
   - 상단 헤더 + BYOK 세션 키 패널(마스킹, 모델 선택, 키 지우기, "AI 미실행" vs "Gemini BYOK 연결됨" 상태 배지).
   - Step 1: 공개 저장소 입력, 원클릭 실제 예시 저장소 2종, 수집 범위/절단/rate-limit 리포트, 작업 후보 리스트.
   - Step 2: 본인/공동/팀/제외 분류 + 귀속 한계 고지, 핵심 3질문 + 최대 2개 누락 추가 질문, 경험 카드 인라인 편집·삭제·확인 상태 전환·재확인 플래그.
   - Step 3: Markdown 미리보기/복사/다운로드 + 선택적 면접 예상 질문 3개 & 4단 답변 초안 편집.
4. **26~31분 — 자동 검증 및 실제 공개 API 스모크 테스트**:
   - 단위 테스트 실행(파서, 규칙 엔진, Markdown 생성, 키 비노출/오류 매핑).
   - `pnpm exec tsc --noEmit` 및 `pnpm build` 통과 확인.
   - 로컬 서버 기동 후 실제 공개 저장소(`Couque-d-Asse/Backend`, `PillTipKR/Pilltip`) 호출 및 비AI 모드 전체 흐름·잘못된 키 오류 처리 확인.
5. **31~35분 — Git 커밋·Push 및 Vercel 배포 확인**:
   - 변경사항 커밋 및 브랜치 push, Vercel 배포 가능 상태 확인 후 배포(인증 미확보 시 정확한 차단 사유 보고).

---

## 8. 검증 체크리스트 (2단계 완료 기준)

- [ ] **공개 GitHub 수집**: 실제 예시 저장소(`PillTipKR/Pilltip`, `Couque-d-Asse/Backend`)로 실제 GitHub API 호출 성공, 수집 상한(커밋 50/PR 30/README 8,000자)·절단 여부·잔여 rate-limit 표시.
- [ ] **오류/빈 결과 구분**: 존재하지 않는 저장소(404), rate-limit(403), 매칭 커밋 0건(조회 성공·빈 결과)이 각각 다른 명확한 메시지로 표시됨.
- [ ] **귀속 구분·가드레일**: 본인/공동/팀/제외 분류 가능, Git 작성자 일치 ≠ 실제 기여 인증 고지, AI 기여율·팀원 순위 기능 미존재.
- [ ] **확인 상태 3종 & 수정 추적**: `자기보고` / `자료 첨부·미대조` / `해당 주장과 원문 대조` 구분 표시, 문장 수정 시 `재확인 필요` 표시.
- [ ] **규칙 기반(무키) 체험**: Gemini 키 없이 1~3단계 전체 완주 가능하며 모든 단계와 Markdown 출력에 **"AI 미실행 (규칙 기반)"** 상태 명시.
- [ ] **BYOK 보안**: 코드베이스 전체에서 `localStorage`/`sessionStorage`/쿠키/URL/로그/오류 응답/Markdown에 Gemini API 키 기록·노출 없음 확인, "키 지우기" 동작, 잘못된 키(400/401)·권한(403)·쿼터(429)·네트워크 오류 상태 분기 확인.
- [ ] **면접 Q&A 3개**: 카드 문장·근거 링크 연결, `상황→본인 행동→선택 이유→결과·한계` 구조, 근거 부족 시 `추가 질문/미기재` 표시, 카드 수정 시 재확인 플래그 연동.
- [ ] **빌드·타입·테스트**: `tsc --noEmit`, 단위 테스트, `pnpm build` 에러 없이 통과.
