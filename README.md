# After Demo MVP (`gdg-devfest-afk-team-25`)

공개 GitHub 저장소의 제한된 작업 기록(커밋·PR·README)과 본인 회고를 결합해 **근거가 연결된 개인 경험 카드**, **Markdown 내보내기**, **선택적 근거 기반 면접 예상 질문 3개·답변 초안**을 정리·수정할 수 있는 MVP 웹 앱입니다.

## 핵심 기능 (3단계 흐름)

1. **공개 GitHub 기록 제한 수집 (`/api/github/collect`)**
   - 공개 GitHub 저장소 전용 (비공개 OAuth·PAT 입력 MVP 제외)
   - 수집 상한 명시: 기본 브랜치 최근 커밋 최대 50건 · PR 최대 30건 · README 최대 8,000자 (절단 여부 및 비인증 API 60 req/hr 잔여 한도 표시)
   - 심사·체험용 실제 공개 저장소 원클릭 버튼 제공 (`PillTipKR/Pilltip`, `Couque-d-Asse/Backend` — 실제 GitHub 공개 API 호출)
2. **귀속 확인 · 핵심 3질문 회고 · 개인 경험 카드 생성 및 수정**
   - 본인 단독 / 공동 작업 / 팀 성과 / 제외 직접 구분 (AI 객관적 기여율·팀원 순위 기능 제외)
   - 핵심 3질문(맡은 일 / 문제에서 무엇을 왜 바꿨나 / 결과·배움) + 꼭 필요한 누락 시 최대 2개 추가 질문
   - 확인 상태 3종 구분: `자기보고` / `자료 첨부 · 미대조` / `해당 주장과 원문 대조` (문장 수정 시 `재확인 필요` 표시)
   - Gemini API 키 없이도 **AI 미실행 (규칙 기반 정리·편집 모드)**로 전 과정 체험 가능
3. **Markdown 내보내기 및 선택적 면접 예상 질문 3개 (`/api/ai/interview`)**
   - 최종 편집 내용, 수집 범위·한계, 확인 상태, 출처 링크를 유지한 Markdown 복사 및 `.md` 다운로드
   - 카드 근거 기반 면접 예상 질문 3개와 `상황 → 본인 행동 → 선택 이유 → 결과·한계` 답변 초안(근거 부족 항목은 `근거 부족(추가 확인 질문 필요)` / `미기재` 표시)

## Gemini BYOK 보안 원칙

- 공식 SDK `@google/genai` 사용 (기본 모델 `gemini-4-hydrogen`, 보조 `gemini-3.5-flash-lite`)
- 사용자가 입력한 Gemini API 키는 **브라우저 React 세션 메모리에만 유지**되며 `localStorage`, `sessionStorage`, 쿠키, URL, 서버 환경변수, 로그, 오류 응답, Markdown 결과에 저장·노출하지 않습니다.
- 서버 API 라우트(`/api/ai/card`, `/api/ai/interview`)는 `x-gemini-api-key` 헤더로 전달받아 해당 요청 처리 수명 동안만 메모리에서 사용하고 즉시 폐기합니다 (`Cache-Control: no-store`).

## 로컬 실행 및 검증

```bash
pnpm install
pnpm run typecheck
pnpm run test
pnpm run build
pnpm run start
```

## 문서

- [After Demo MVP PRD](docs/product/after-demo-prd.md)
- [After Demo 기능 기획안](docs/product/after-demo-feature-plan.md)
- [국내 Git 기반 개발 행사 조사 · 2025](docs/research/korea-git-events-2025/README.md)
