export type AttributionType = 'self' | 'co' | 'team' | 'excluded';

export type VerificationStatus =
  | 'self_reported'
  | 'evidence_attached_unverified'
  | 'matched_against_source';

export type CardSectionType = 'role' | 'decision' | 'result_limit' | 'learning';

export type GeminiModelId = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

export interface GeminiModelOption {
  id: GeminiModelId;
  label: string;
  badge: string;
  description: string;
}

export const GEMINI_MODEL_OPTIONS: GeminiModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    badge: '기본 · Free/Paid 티어 지원',
    description:
      '공식 문서 기준 빠르고 근거 없는 주장 억제 및 누락 맥락 플래깅에 강점이 있는 모델',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    badge: '보조 · 초저지연 경량',
    description: '빠른 응답과 구조화 JSON 출력에 적합한 경량 모델 (Free/Paid 티어 지원)',
  },
];

export interface DemoRepoPreset {
  id: string;
  label: string;
  eventContext: string;
  repoUrl: string;
  username: string;
  startDate: string;
  endDate: string;
  note: string;
}

export const DEMO_REPO_PRESETS: DemoRepoPreset[] = [
  {
    id: 'pilltip',
    label: '예시 1 · PillTipKR/Pilltip (팀원 다수 · PR/README)',
    eventContext: 'SW중심대학 디지털 경진대회 2025 SW부문 공개 저장소 사례',
    repoUrl: 'https://github.com/PillTipKR/Pilltip',
    username: 'GiyunKim00',
    startDate: '2025-07-01',
    endDate: '2026-04-01',
    note: 'Martinel2 등 다른 계정으로 바꿔 조회하면 동일 저장소에서 각자 다른 작업 후보가 표시됩니다.',
  },
  {
    id: 'couque',
    label: '예시 2 · Couque-d-Asse/Backend (해커톤 백엔드 · PR/README)',
    eventContext: 'K-HTML 해커톤 2025 출품 공개 저장소 사례',
    repoUrl: 'https://github.com/Couque-d-Asse/Backend',
    username: 'jys0615',
    startDate: '2025-08-01',
    endDate: '2026-04-10',
    note: '실제 공개 GitHub API를 호출해 커밋·PR·README를 제한 범위 내에서 수집합니다.',
  },
];

export interface ProjectInput {
  repoUrl: string;
  owner: string;
  repo: string;
  username: string;
  startDate: string;
  endDate: string;
  demoUrl: string;
}

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  resetAt: string | null;
}

export interface CollectionReport {
  status: 'ok' | 'partial' | 'error';
  fetchedAt: string;
  branch: string | null;
  repoDescription: string | null;
  repoHtmlUrl: string;
  commitsLimit: number;
  commitsFetched: number;
  commitsMatchedCount: number;
  commitsTruncated: boolean;
  pullsLimit: number;
  pullsFetched: number;
  pullsMatchedCount: number;
  pullsTruncated: boolean;
  readmeIncluded: boolean;
  readmeTruncated: boolean;
  readmeMaxChars: number;
  readmeUrl: string | null;
  dateFilterApplied: boolean;
  startDate: string | null;
  endDate: string | null;
  rateLimit: RateLimitInfo;
  warnings: string[];
  errorCode?:
    | 'invalid_url'
    | 'not_found_or_private'
    | 'rate_limited'
    | 'forbidden'
    | 'network_error';
  errorMessage?: string;
}

export interface EvidenceItem {
  id: string;
  type: 'commit' | 'pr' | 'readme';
  title: string;
  summary: string;
  url: string;
  authorLogin: string | null;
  authorName: string | null;
  date: string | null;
  matchedUser: boolean;
  attribution: AttributionType;
}

export interface CollectGitHubResponse {
  project: ProjectInput;
  report: CollectionReport;
  evidence: EvidenceItem[];
  readmeExcerpt: string | null;
}

export interface FollowUpAnswer {
  id: string;
  question: string;
  reason: string;
  answer: string;
}

export interface ReflectionInput {
  roleAnswer: string;
  decisionAnswer: string;
  resultLearningAnswer: string;
  followUpAnswers: FollowUpAnswer[];
}

export interface CardClaim {
  id: string;
  section: CardSectionType;
  text: string;
  attribution: Exclude<AttributionType, 'excluded'>;
  evidenceIds: string[];
  verificationStatus: VerificationStatus;
  needsRecheck: boolean;
  isEdited: boolean;
  isMissingPlaceholder?: boolean;
}

export interface PortfolioCard {
  mode: 'gemini' | 'rule_based';
  model: GeminiModelId | null;
  projectIntro: string;
  repoUrl: string;
  demoUrl: string;
  claims: CardClaim[];
  nextChecks: string[];
  updatedAt: string;
}

export interface InterviewAnswerDraft {
  situation: string;
  action: string;
  reason: string;
  resultAndLimit: string;
}

export interface InterviewQA {
  id: string;
  focus: string;
  question: string;
  linkedClaimIds: string[];
  evidenceIds: string[];
  draft: InterviewAnswerDraft;
  missingInfo: string[];
  userSupplement: string;
  needsRecheck: boolean;
}

export interface InterviewBundle {
  mode: 'gemini' | 'rule_based_template';
  model: GeminiModelId | null;
  generatedAt: string;
  items: InterviewQA[];
}

export type AiErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'permission_denied'
  | 'quota_exceeded'
  | 'network_error'
  | 'invalid_output'
  | 'invalid_request';

export interface AiErrorPayload {
  code: AiErrorCode;
  message: string;
  detail: string;
  retryable: boolean;
}

export const ATTRIBUTION_LABELS: Record<AttributionType, string> = {
  self: '본인 단독',
  co: '공동 작업',
  team: '팀 성과',
  excluded: '제외',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  self_reported: '자기보고',
  evidence_attached_unverified: '자료 첨부 · 미대조',
  matched_against_source: '해당 주장과 원문 대조',
};

export const SECTION_LABELS: Record<CardSectionType, string> = {
  role: '내 역할과 행동',
  decision: '주요 결정과 이유',
  result_limit: '결과 및 한계',
  learning: '배운 점',
};
