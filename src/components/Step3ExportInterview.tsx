'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  AiErrorPayload,
  EvidenceItem,
  GeminiModelId,
  InterviewAnswerDraft,
  InterviewBundle,
  PortfolioCard,
  ProjectInput,
} from '@/lib/types';

interface Step3ExportInterviewProps {
  project: ProjectInput;
  evidence: EvidenceItem[];
  card: PortfolioCard;
  markdown: string;
  hasApiKey: boolean;
  model: GeminiModelId;
  interview: InterviewBundle | null;
  generatingInterview: boolean;
  interviewError: AiErrorPayload | null;
  onGenerateInterviewWithGemini: () => Promise<void>;
  onShowRuleBasedTemplate: () => void;
  onUpdateInterviewDraft: (
    qaId: string,
    field: keyof InterviewAnswerDraft,
    value: string,
  ) => void;
  onUpdateInterviewSupplement: (qaId: string, value: string) => void;
}

export function Step3ExportInterview({
  project,
  evidence,
  card,
  markdown,
  hasApiKey,
  model,
  interview,
  generatingInterview,
  interviewError,
  onGenerateInterviewWithGemini,
  onShowRuleBasedTemplate,
  onUpdateInterviewDraft,
  onUpdateInterviewSupplement,
}: Step3ExportInterviewProps) {
  const [copied, setCopied] = useState(false);

  const evidenceMap = useMemo(() => new Map(evidence.map((e) => [e.id, e])), [evidence]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback for non-secure contexts
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownload = () => {
    const safeRepo = (project.repo || 'project').replace(/[^A-Za-z0-9_.-]/g, '_');
    const safeUser = (project.username || 'user').replace(/[^A-Za-z0-9_.-]/g, '_');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `after-demo-${safeRepo}-${safeUser}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 3A. Optional Interview 3 Q&As */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                3-1. (선택) 근거 기반 면접 예상 질문 3개 · 답변 초안
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              완성된 경험 카드({card.claims.length}개 문장)를 바탕으로{' '}
              <strong>상황 → 본인 행동 → 선택 이유 → 결과·한계</strong> 구조의 답변 초안을
              준비합니다. 근거가 없는 역할·성과·수치·이유는 절대 지어내지 않고{' '}
              <strong>근거 부족(추가 확인 질문 필요)</strong> 또는 <strong>미기재</strong>로
              표시합니다.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {hasApiKey ? (
              <button
                type="button"
                disabled={generatingInterview}
                data-testid="generate-interview-gemini-btn"
                onClick={() => void onGenerateInterviewWithGemini()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {generatingInterview ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    면접 질문 3개 생성 중...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    면접 예상 질문 3개 생성 ({model})
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                data-testid="show-rule-interview-btn"
                onClick={onShowRuleBasedTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                <ClipboardList className="h-4 w-4" />
                규칙 기반 셀프 점검 템플릿 보기 (AI 미실행)
              </button>
            )}
          </div>
        </div>

        {!hasApiKey && (
          <div
            data-testid="interview-no-key-notice"
            className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <strong>AI 미실행 상태:</strong> 상단에 Gemini API 키를 입력하면 카드 근거 기반 면접
            예상 질문 3개와 답변 초안을 생성할 수 있습니다. 키가 없는 상태에서는 가짜 AI 면접
            답변을 생성하지 않으며, 원할 경우 규칙 기반 셀프 점검 템플릿만 참고할 수 있습니다.
          </div>
        )}

        {interviewError && (
          <div
            role="alert"
            data-testid="ai-interview-error"
            className="mt-3 flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">
                  [{interviewError.code}] {interviewError.message}
                </p>
                <p className="mt-0.5 text-xs text-rose-800">{interviewError.detail}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              {interviewError.retryable && hasApiKey && (
                <button
                  type="button"
                  onClick={() => void onGenerateInterviewWithGemini()}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-800 hover:bg-rose-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  재시도
                </button>
              )}
              <button
                type="button"
                onClick={onShowRuleBasedTemplate}
                className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
              >
                규칙 기반 템플릿 보기
              </button>
            </div>
          </div>
        )}

        {interview && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="interview-mode-badge"
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  interview.mode === 'gemini'
                    ? 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200'
                    : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                }`}
              >
                {interview.mode === 'gemini'
                  ? `Gemini BYOK (${interview.model})`
                  : 'AI 미실행 · 규칙 기반 셀프 점검 템플릿 (가짜 AI 답변 아님)'}
              </span>
              <span className="text-xs text-slate-500">
                수정 내용은 아래 Markdown 내보내기에 실시간 반영됩니다.
              </span>
            </div>

            {interview.items.map((qa, idx) => (
              <div
                key={qa.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                    Q{idx + 1}
                  </span>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
                    {qa.focus}
                  </span>
                  {qa.needsRecheck && (
                    <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                      카드 수정됨 · 재확인 필요
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-sm font-semibold text-slate-900">{qa.question}</h3>

                {qa.evidenceIds.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500">연결 근거:</span>
                    {qa.evidenceIds.map((evId) => {
                      const ev = evidenceMap.get(evId);
                      if (!ev) return null;
                      return (
                        <a
                          key={evId}
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-indigo-700 hover:underline"
                        >
                          {ev.id}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {(
                    [
                      ['situation', '① 상황'],
                      ['action', '② 본인 행동'],
                      ['reason', '③ 선택 이유'],
                      ['resultAndLimit', '④ 결과 · 한계'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-xs font-semibold text-slate-700">{label}</label>
                      <textarea
                        rows={2}
                        value={qa.draft[field]}
                        onChange={(e) => onUpdateInterviewDraft(qa.id, field, e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                {qa.missingInfo.length > 0 && (
                  <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                    <span className="font-semibold">근거 부족 · 추가 확인 필요:</span>{' '}
                    {qa.missingInfo.join(' / ')}
                  </div>
                )}

                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-700">
                    사용자 보충 답변 (자기보고 — 원문 근거와 구분 저장)
                  </label>
                  <input
                    type="text"
                    value={qa.userSupplement}
                    onChange={(e) => onUpdateInterviewSupplement(qa.id, e.target.value)}
                    placeholder="카드에 없는 맥락이나 대안을 직접 보충할 수 있습니다"
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3B. Markdown Export */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              3-2. Markdown 내보내기 (최종 편집 · 출처 링크 · 확인 상태 유지)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              수집 범위·절단·귀속 한계 고지 및 각 문장의 확인 상태가 그대로 유지되며, Gemini API
              키는 절대 포함되지 않습니다.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="copy-markdown-btn"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  복사됨
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  클립보드 복사
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="download-markdown-btn"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              .md 다운로드
            </button>
          </div>
        </div>

        <pre
          data-testid="markdown-preview"
          className="mt-4 max-h-[460px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-100"
        >
          {markdown}
        </pre>
      </section>
    </div>
  );
}
