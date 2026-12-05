'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  ATTRIBUTION_LABELS,
  SECTION_LABELS,
  VERIFICATION_LABELS,
  type AiErrorPayload,
  type AttributionType,
  type CardClaim,
  type CardSectionType,
  type EvidenceItem,
  type GeminiModelId,
  type PortfolioCard,
  type ReflectionInput,
  type VerificationStatus,
} from '@/lib/types';

interface Step2CardBuilderProps {
  evidence: EvidenceItem[];
  onAttributionChange: (id: string, attribution: AttributionType) => void;
  reflection: ReflectionInput;
  onReflectionChange: (
    field: 'roleAnswer' | 'decisionAnswer' | 'resultLearningAnswer',
    value: string,
  ) => void;
  onFollowUpAnswerChange: (id: string, answer: string) => void;
  hasApiKey: boolean;
  model: GeminiModelId;
  card: PortfolioCard | null;
  generating: boolean;
  aiError: AiErrorPayload | null;
  onGenerateWithGemini: () => Promise<void>;
  onGenerateRuleBased: () => void;
  onUpdateProjectIntro: (value: string) => void;
  onUpdateClaim: (id: string, patch: Partial<CardClaim>, markEdited?: boolean) => void;
  onDeleteClaim: (id: string) => void;
  onAddClaim: (section: CardSectionType) => void;
  onProceedToStep3: () => void;
}

const ATTRIBUTIONS: AttributionType[] = ['self', 'co', 'team', 'excluded'];
const SECTIONS: CardSectionType[] = ['role', 'decision', 'result_limit', 'learning'];

const VERIFICATION_STYLES: Record<VerificationStatus, string> = {
  self_reported: 'bg-slate-100 text-slate-700 ring-slate-200',
  evidence_attached_unverified: 'bg-amber-50 text-amber-800 ring-amber-200',
  matched_against_source: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

export function Step2CardBuilder({
  evidence,
  onAttributionChange,
  reflection,
  onReflectionChange,
  onFollowUpAnswerChange,
  hasApiKey,
  model,
  card,
  generating,
  aiError,
  onGenerateWithGemini,
  onGenerateRuleBased,
  onUpdateProjectIntro,
  onUpdateClaim,
  onDeleteClaim,
  onAddClaim,
  onProceedToStep3,
}: Step2CardBuilderProps) {
  const [filter, setFilter] = useState<'all' | 'matched' | 'personal'>('all');

  const evidenceMap = useMemo(() => new Map(evidence.map((e) => [e.id, e])), [evidence]);

  const filteredEvidence = useMemo(() => {
    if (filter === 'matched') return evidence.filter((e) => e.matchedUser);
    if (filter === 'personal')
      return evidence.filter((e) => e.attribution === 'self' || e.attribution === 'co');
    return evidence;
  }, [evidence, filter]);

  const counts = useMemo(
    () => ({
      self: evidence.filter((e) => e.attribution === 'self').length,
      co: evidence.filter((e) => e.attribution === 'co').length,
      team: evidence.filter((e) => e.attribution === 'team').length,
      excluded: evidence.filter((e) => e.attribution === 'excluded').length,
    }),
    [evidence],
  );

  return (
    <div className="space-y-6">
      {/* 2A. Attribution review */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              2-1. 작업 후보 귀속 확인 (본인 단독 / 공동 작업 / 팀 성과)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Git 작성자 일치·링크 첨부는 실제 기여 인증이 아닙니다. AI 객관적 기여율·팀원 순위는
              계산하지 않으며, 사용자가 직접 범위를 구분합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800">
              본인 단독 {counts.self}
            </span>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-800">
              공동 작업 {counts.co}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              팀 성과 {counts.team}
            </span>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-slate-500">
              제외 {counts.excluded}
            </span>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          {(
            [
              ['all', `전체 (${evidence.length})`],
              ['matched', `계정 일치 (${evidence.filter((e) => e.matchedUser).length})`],
              ['personal', `본인·공동 (${counts.self + counts.co})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1 text-xs font-medium ${
                filter === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
          {filteredEvidence.length === 0 ? (
            <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
              현재 필터에 해당하는 항목이 없습니다. &ldquo;전체&rdquo; 탭에서 스쿼시/공동 커밋을
              직접 선택할 수 있습니다.
            </p>
          ) : (
            filteredEvidence.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                    {item.matchedUser && (
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                        계정 일치
                      </span>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] text-indigo-600 hover:underline"
                    >
                      근거 링크
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.authorLogin ?? item.authorName ?? '작성자 미상'}
                    {item.date ? ` · ${item.date.slice(0, 10)}` : ''} — {item.summary}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label={`${item.id} 귀속 구분`}
                  className="flex shrink-0 flex-wrap gap-1"
                >
                  {ATTRIBUTIONS.map((attr) => (
                    <button
                      key={attr}
                      type="button"
                      data-testid={`attr-${item.id}-${attr}`}
                      onClick={() => onAttributionChange(item.id, attr)}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                        item.attribution === attr
                          ? attr === 'self'
                            ? 'bg-indigo-600 text-white'
                            : attr === 'co'
                              ? 'bg-sky-600 text-white'
                              : attr === 'team'
                                ? 'bg-slate-700 text-white'
                                : 'bg-slate-300 text-slate-800'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ATTRIBUTION_LABELS[attr]}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 2B. Core 3 questions + max 2 follow-ups */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          2-2. 핵심 3질문 회고 (기억에 없는 내용은 비워 두셔도 됩니다)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          입력하지 않은 이유·수치·배움은 지어내지 않고 미기재 상태로 유지합니다.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="q1-role" className="block text-sm font-medium text-slate-800">
              ① 내가 맡은 일
            </label>
            <textarea
              id="q1-role"
              rows={3}
              value={reflection.roleAnswer}
              onChange={(e) => onReflectionChange('roleAnswer', e.target.value)}
              placeholder="예: 파일 업로드/다운로드 API 분리를 위해 DTO 구조를 수정하고, 관련 컨트롤러와 문서를 정리했습니다."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="q2-decision" className="block text-sm font-medium text-slate-800">
              ② 문제에서 무엇을 왜 바꿨나
            </label>
            <textarea
              id="q2-decision"
              rows={3}
              value={reflection.decisionAnswer}
              onChange={(e) => onReflectionChange('decisionAnswer', e.target.value)}
              placeholder="예: 단일 DTO를 공용으로 쓰면서 요청·응답 필드가 혼재되는 문제가 있어, 업로드/다운로드 전용 DTO로 분리해 프론트 연동 오류를 줄이려 했습니다."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="q3-result" className="block text-sm font-medium text-slate-800">
              ③ 결과와 배운 점 (수치·결과가 없으면 빈칸 허용)
            </label>
            <textarea
              id="q3-result"
              rows={3}
              value={reflection.resultLearningAnswer}
              onChange={(e) => onReflectionChange('resultLearningAnswer', e.target.value)}
              placeholder="예: PR #1로 병합해 데모 시연에서 정상 동작을 확인했으나 자동화 테스트를 붙이지 못한 한계가 남았습니다. 초기 API 계약 명세의 중요성을 배웠습니다."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Dynamic max-2 follow-up questions only when gaps exist */}
        {reflection.followUpAnswers.length > 0 && (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/70 p-4">
            <h3 className="text-xs font-semibold text-amber-950">
              꼭 필요한 누락 확인 추가 질문 (최대 2개 · 건너뛰기 가능)
            </h3>
            <div className="mt-3 space-y-3">
              {reflection.followUpAnswers.map((fu) => (
                <div key={fu.id}>
                  <label htmlFor={fu.id} className="block text-xs font-medium text-slate-900">
                    {fu.question}
                  </label>
                  <p className="text-[11px] text-amber-800">사유: {fu.reason}</p>
                  <input
                    id={fu.id}
                    type="text"
                    value={fu.answer}
                    onChange={(e) => onFollowUpAnswerChange(fu.id, e.target.value)}
                    placeholder="비워 두면 미기재로 유지됩니다"
                    className="mt-1 w-full rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-600">
            {hasApiKey ? (
              <span>
                선택 모델 <code className="rounded bg-slate-100 px-1 py-0.5">{model}</code>로
                근거 중심 경험 카드를 생성하거나, AI 없이 규칙 기반 정리를 선택할 수 있습니다.
              </span>
            ) : (
              <span>
                현재 <strong>AI 미실행 (규칙 기반 모드)</strong>입니다. 가짜 AI 결과를 만들지 않고
                입력 내용과 근거 링크만으로 카드를 정리합니다.
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {hasApiKey && (
              <button
                type="button"
                disabled={generating}
                data-testid="generate-gemini-card-btn"
                onClick={() => void onGenerateWithGemini()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gemini 카드 생성 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Gemini로 경험 카드 생성
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              disabled={generating}
              data-testid="generate-rule-card-btn"
              onClick={onGenerateRuleBased}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                hasApiKey
                  ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Wrench className="h-4 w-4" />
              {hasApiKey
                ? 'AI 없이 규칙 기반 생성'
                : '규칙 기반 경험 카드 생성 (AI 미실행)'}
            </button>
          </div>
        </div>

        {/* AI Error Alert */}
        {aiError && (
          <div
            role="alert"
            data-testid="ai-card-error"
            className="mt-4 flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">
                  [{aiError.code}] {aiError.message}
                </p>
                <p className="mt-1 text-xs text-rose-800">{aiError.detail}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {aiError.retryable && hasApiKey && (
                <button
                  type="button"
                  onClick={() => void onGenerateWithGemini()}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  재시도
                </button>
              )}
              <button
                type="button"
                onClick={onGenerateRuleBased}
                className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
              >
                규칙 기반으로 계속하기
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2C. Editable Experience Card */}
      {card && (
        <section
          data-testid="experience-card"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">
                2-3. 개인 경험 카드 검수 · 직접 수정
              </h2>
              <span
                data-testid="card-mode-badge"
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  card.mode === 'gemini'
                    ? 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                }`}
              >
                {card.mode === 'gemini'
                  ? `Gemini BYOK (${card.model})`
                  : 'AI 미실행 · 규칙 기반 정리'}
              </span>
            </div>

            <button
              type="button"
              data-testid="proceed-step3-btn"
              onClick={onProceedToStep3}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              3단계: Markdown 내보내기 · 면접 준비
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Project intro & links */}
          <div className="mt-4 space-y-2">
            <label htmlFor="card-intro" className="block text-xs font-semibold text-slate-700">
              프로젝트 소개
            </label>
            <input
              id="card-intro"
              type="text"
              value={card.projectIntro}
              onChange={(e) => onUpdateProjectIntro(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-3 text-xs">
              <a
                href={card.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
              >
                저장소: {card.repoUrl}
                <ExternalLink className="h-3 w-3" />
              </a>
              {card.demoUrl && (
                <a
                  href={card.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-700 hover:underline"
                >
                  배포/데모 링크 (자료 첨부 · 미대조)
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Legend for 3 verification statuses */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
            <span className="font-semibold text-slate-800">확인 상태 구분:</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
              자기보고 (사용자 입력만 존재)
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200">
              자료 첨부 · 미대조 (링크 연결됨, 내용 일치 미확인)
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 ring-1 ring-emerald-200">
              해당 주장과 원문 대조 (링크 원문 범위 내 확인 완료)
            </span>
          </div>

          {/* Sections */}
          <div className="mt-5 space-y-5">
            {SECTIONS.map((section) => {
              const sectionClaims = card.claims.filter((c) => c.section === section);
              return (
                <div key={section} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {SECTION_LABELS[section]}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onAddClaim(section)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      문장 추가
                    </button>
                  </div>

                  <div className="mt-3 space-y-3">
                    {sectionClaims.length === 0 ? (
                      <p className="text-xs text-slate-500">미기재</p>
                    ) : (
                      sectionClaims.map((claim) => (
                        <div
                          key={claim.id}
                          data-testid={`claim-${claim.id}`}
                          className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <select
                                aria-label="귀속 구분"
                                value={claim.attribution}
                                onChange={(e) =>
                                  onUpdateClaim(claim.id, {
                                    attribution: e.target.value as CardClaim['attribution'],
                                  })
                                }
                                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs text-slate-800"
                              >
                                <option value="self">본인 단독</option>
                                <option value="co">공동 작업</option>
                                <option value="team">팀 성과</option>
                              </select>

                              <select
                                aria-label="확인 상태"
                                data-testid={`claim-status-${claim.id}`}
                                value={claim.verificationStatus}
                                onChange={(e) =>
                                  onUpdateClaim(claim.id, {
                                    verificationStatus: e.target.value as VerificationStatus,
                                    needsRecheck: false,
                                  })
                                }
                                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${VERIFICATION_STYLES[claim.verificationStatus]}`}
                              >
                                <option value="self_reported">
                                  {VERIFICATION_LABELS.self_reported}
                                </option>
                                <option value="evidence_attached_unverified">
                                  {VERIFICATION_LABELS.evidence_attached_unverified}
                                </option>
                                <option value="matched_against_source">
                                  {VERIFICATION_LABELS.matched_against_source}
                                </option>
                              </select>

                              {claim.isEdited && (
                                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                                  수정됨
                                </span>
                              )}

                              {claim.needsRecheck && (
                                <span
                                  data-testid={`claim-recheck-${claim.id}`}
                                  className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800"
                                >
                                  재확인 필요
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              aria-label="문장 삭제"
                              onClick={() => onDeleteClaim(claim.id)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            aria-label={`${SECTION_LABELS[section]} 문장 편집`}
                            data-testid={`claim-input-${claim.id}`}
                            value={claim.text}
                            onChange={(e) =>
                              onUpdateClaim(
                                claim.id,
                                { text: e.target.value, isMissingPlaceholder: false },
                                true,
                              )
                            }
                            className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />

                          {claim.evidenceIds.length > 0 && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium text-slate-500">
                                연결 근거:
                              </span>
                              {claim.evidenceIds.map((evId) => {
                                const ev = evidenceMap.get(evId);
                                if (!ev) return null;
                                return (
                                  <a
                                    key={evId}
                                    href={ev.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={ev.title}
                                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700 hover:border-indigo-300 hover:underline"
                                  >
                                    {ev.id}
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
