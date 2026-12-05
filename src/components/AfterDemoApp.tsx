'use client';

import { useMemo, useState } from 'react';
import { GitBranch } from 'lucide-react';
import { ByokPanel } from './ByokPanel';
import { Step1Collect } from './Step1Collect';
import { Step2CardBuilder } from './Step2CardBuilder';
import { Step3ExportInterview } from './Step3ExportInterview';
import { exportCardToMarkdown } from '@/lib/markdown';
import {
  buildRuleBasedCard,
  buildRuleBasedInterviewTemplate,
  detectFollowUpQuestions,
} from '@/lib/rule-engine';
import type {
  AiErrorPayload,
  AttributionType,
  CardClaim,
  CardSectionType,
  CollectGitHubResponse,
  EvidenceItem,
  GeminiModelId,
  InterviewAnswerDraft,
  InterviewBundle,
  PortfolioCard,
  ReflectionInput,
} from '@/lib/types';

export function AfterDemoApp() {
  // Active step: 1 | 2 | 3
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // BYOK Gemini key: React session memory ONLY (never persisted anywhere)
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState<GeminiModelId>('gemini-4-hydrogen');

  // Step 1 form state
  const [repoUrl, setRepoUrl] = useState('');
  const [username, setUsername] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [demoUrl, setDemoUrl] = useState('');

  const [collectLoading, setCollectLoading] = useState(false);
  const [collectError, setCollectError] = useState<string | null>(null);
  const [collected, setCollected] = useState<CollectGitHubResponse | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);

  // Step 2 reflection & card state
  const [roleAnswer, setRoleAnswer] = useState('');
  const [decisionAnswer, setDecisionAnswer] = useState('');
  const [resultLearningAnswer, setResultLearningAnswer] = useState('');
  const [followUpAnswerMap, setFollowUpAnswerMap] = useState<Record<string, string>>({});

  const [card, setCard] = useState<PortfolioCard | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [cardAiError, setCardAiError] = useState<AiErrorPayload | null>(null);

  // Step 3 interview state
  const [interview, setInterview] = useState<InterviewBundle | null>(null);
  const [generatingInterview, setGeneratingInterview] = useState(false);
  const [interviewError, setInterviewError] = useState<AiErrorPayload | null>(null);

  const hasApiKey = apiKey.trim().length > 0;

  const reflection: ReflectionInput = useMemo(() => {
    const detected = detectFollowUpQuestions(evidence, {
      roleAnswer,
      decisionAnswer,
      resultLearningAnswer,
    });
    return {
      roleAnswer,
      decisionAnswer,
      resultLearningAnswer,
      followUpAnswers: detected.map((item) => ({
        ...item,
        answer: followUpAnswerMap[item.id] ?? '',
      })),
    };
  }, [evidence, roleAnswer, decisionAnswer, resultLearningAnswer, followUpAnswerMap]);

  const handleFieldChange = (
    field: 'repoUrl' | 'username' | 'startDate' | 'endDate' | 'demoUrl',
    value: string,
  ) => {
    if (field === 'repoUrl') setRepoUrl(value);
    if (field === 'username') setUsername(value);
    if (field === 'startDate') setStartDate(value);
    if (field === 'endDate') setEndDate(value);
    if (field === 'demoUrl') setDemoUrl(value);
  };

  const handleCollect = async (override?: {
    repoUrl: string;
    username: string;
    startDate: string;
    endDate: string;
    demoUrl: string;
  }) => {
    const payload = override ?? { repoUrl, username, startDate, endDate, demoUrl };
    setCollectLoading(true);
    setCollectError(null);

    try {
      const res = await fetch('/api/github/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as CollectGitHubResponse & { error?: string };

      if (!res.ok) {
        setCollected(data.report ? data : null);
        setEvidence([]);
        setCollectError(
          data.report?.errorMessage ??
            data.error ??
            '공개 GitHub 저장소 정보를 불러오지 못했습니다.',
        );
        return;
      }

      setCollected(data);
      setEvidence(data.evidence);
      setCard(null);
      setInterview(null);
      setCardAiError(null);
      setInterviewError(null);
    } catch {
      setCollectError('네트워크 오류로 GitHub 공개 API를 호출하지 못했습니다.');
    } finally {
      setCollectLoading(false);
    }
  };

  const handleAttributionChange = (id: string, attribution: AttributionType) => {
    setEvidence((prev) =>
      prev.map((item) => (item.id === id ? { ...item, attribution } : item)),
    );
  };

  const handleReflectionChange = (
    field: 'roleAnswer' | 'decisionAnswer' | 'resultLearningAnswer',
    value: string,
  ) => {
    if (field === 'roleAnswer') setRoleAnswer(value);
    if (field === 'decisionAnswer') setDecisionAnswer(value);
    if (field === 'resultLearningAnswer') setResultLearningAnswer(value);
  };

  const handleFollowUpAnswerChange = (id: string, answer: string) => {
    setFollowUpAnswerMap((prev) => ({ ...prev, [id]: answer }));
  };

  const handleGenerateRuleBasedCard = () => {
    if (!collected) return;
    setCardAiError(null);
    const nextCard = buildRuleBasedCard(collected.project, collected.report, evidence, reflection);
    setCard(nextCard);
    setInterview(null);
    setInterviewError(null);
  };

  const handleGenerateGeminiCard = async () => {
    if (!collected) return;
    if (!hasApiKey) {
      handleGenerateRuleBasedCard();
      return;
    }

    setGeneratingCard(true);
    setCardAiError(null);

    try {
      const res = await fetch('/api/ai/card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          model,
          project: collected.project,
          report: collected.report,
          evidence,
          reflection,
          readmeExcerpt: collected.readmeExcerpt,
        }),
      });
      const data = (await res.json()) as { card?: PortfolioCard; error?: AiErrorPayload };
      if (!res.ok || !data.card) {
        setCardAiError(
          data.error ?? {
            code: 'network_error',
            message: 'Gemini 경험 카드 생성에 실패했습니다.',
            detail: '규칙 기반 모드로 전환해 계속 작업할 수 있습니다.',
            retryable: true,
          },
        );
        return;
      }
      setCard(data.card);
      setInterview(null);
      setInterviewError(null);
    } catch {
      setCardAiError({
        code: 'network_error',
        message: '네트워크 오류로 Gemini API 요청을 완료하지 못했습니다.',
        detail: '연결 상태를 확인하거나 규칙 기반 모드로 계속 진행해 주세요.',
        retryable: true,
      });
    } finally {
      setGeneratingCard(false);
    }
  };

  const markInterviewNeedsRecheck = () => {
    setInterview((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => ({ ...item, needsRecheck: true })),
          }
        : null,
    );
  };

  const handleUpdateProjectIntro = (value: string) => {
    setCard((prev) =>
      prev ? { ...prev, projectIntro: value, updatedAt: new Date().toISOString() } : null,
    );
    markInterviewNeedsRecheck();
  };

  const handleUpdateClaim = (
    id: string,
    patch: Partial<CardClaim>,
    markEdited = false,
  ) => {
    setCard((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        claims: prev.claims.map((c) => {
          if (c.id !== id) return c;
          const nextNeedsRecheck =
            patch.needsRecheck !== undefined
              ? patch.needsRecheck
              : markEdited &&
                  (c.verificationStatus === 'matched_against_source' ||
                    c.evidenceIds.length > 0)
                ? true
                : c.needsRecheck;
          return {
            ...c,
            ...patch,
            isEdited: markEdited ? true : c.isEdited,
            needsRecheck: nextNeedsRecheck,
          };
        }),
      };
    });
    if (markEdited) {
      markInterviewNeedsRecheck();
    }
  };

  const handleDeleteClaim = (id: string) => {
    setCard((prev) =>
      prev
        ? {
            ...prev,
            updatedAt: new Date().toISOString(),
            claims: prev.claims.filter((c) => c.id !== id),
          }
        : null,
    );
    markInterviewNeedsRecheck();
  };

  const handleAddClaim = (section: CardSectionType) => {
    setCard((prev) => {
      if (!prev) return null;
      const newClaim: CardClaim = {
        id: `manual-${Date.now()}`,
        section,
        text: '',
        attribution: 'self',
        evidenceIds: [],
        verificationStatus: 'self_reported',
        needsRecheck: false,
        isEdited: true,
      };
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        claims: [...prev.claims, newClaim],
      };
    });
    markInterviewNeedsRecheck();
  };

  const handleGenerateInterviewWithGemini = async () => {
    if (!collected || !card || !hasApiKey) return;
    setGeneratingInterview(true);
    setInterviewError(null);

    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          model,
          project: collected.project,
          evidence,
          card,
        }),
      });
      const data = (await res.json()) as {
        interview?: InterviewBundle;
        error?: AiErrorPayload;
      };
      if (!res.ok || !data.interview) {
        setInterviewError(
          data.error ?? {
            code: 'network_error',
            message: '면접 질문 생성에 실패했습니다.',
            detail: '규칙 기반 셀프 점검 템플릿을 참고하거나 다시 시도해 주세요.',
            retryable: true,
          },
        );
        return;
      }
      setInterview(data.interview);
    } catch {
      setInterviewError({
        code: 'network_error',
        message: '네트워크 오류로 면접 질문 생성을 완료하지 못했습니다.',
        detail: '잠시 후 다시 시도하거나 규칙 기반 템플릿을 확인해 주세요.',
        retryable: true,
      });
    } finally {
      setGeneratingInterview(false);
    }
  };

  const handleShowRuleBasedInterviewTemplate = () => {
    if (!card) return;
    setInterviewError(null);
    setInterview(buildRuleBasedInterviewTemplate(card));
  };

  const handleUpdateInterviewDraft = (
    qaId: string,
    field: keyof InterviewAnswerDraft,
    value: string,
  ) => {
    setInterview((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === qaId
                ? { ...item, draft: { ...item.draft, [field]: value } }
                : item,
            ),
          }
        : null,
    );
  };

  const handleUpdateInterviewSupplement = (qaId: string, value: string) => {
    setInterview((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === qaId ? { ...item, userSupplement: value } : item,
            ),
          }
        : null,
    );
  };

  const markdown = useMemo(() => {
    if (!collected || !card) return '';
    return exportCardToMarkdown({
      project: collected.project,
      report: collected.report,
      evidence,
      card,
      interview,
    });
  }, [collected, card, evidence, interview]);

  const canEnterStep2 = Boolean(collected && collected.report.status !== 'error');
  const canEnterStep3 = Boolean(canEnterStep2 && card);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <GitBranch className="h-4 w-4" />
              </span>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">After Demo</h1>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                MVP · 공개 GitHub 전용
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              공개 GitHub 작업 기록과 본인 회고를 근거 중심으로 정리해 수정 가능한 개인 경험 카드,
              Markdown, 선택적 면접 답변 초안을 만듭니다.
            </p>
          </div>

          {/* 3-Step navigation */}
          <nav aria-label="진행 단계" className="flex items-center gap-1.5">
            {(
              [
                [1, '1. 기록 수집', true],
                [2, '2. 귀속 · 카드', canEnterStep2],
                [3, '3. 내보내기 · 면접', canEnterStep3],
              ] as const
            ).map(([num, label, enabled]) => (
              <button
                key={num}
                type="button"
                disabled={!enabled}
                data-testid={`step-tab-${num}`}
                onClick={() => setStep(num)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  step === num
                    ? 'bg-indigo-600 text-white'
                    : enabled
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'cursor-not-allowed bg-slate-50 text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <ByokPanel
          apiKey={apiKey}
          onApiKeyChange={(val) => {
            setApiKey(val);
            setCardAiError(null);
            setInterviewError(null);
          }}
          onClearKey={() => {
            setApiKey('');
            setCardAiError(null);
            setInterviewError(null);
          }}
          model={model}
          onModelChange={setModel}
        />

        {step === 1 && (
          <Step1Collect
            repoUrl={repoUrl}
            username={username}
            startDate={startDate}
            endDate={endDate}
            demoUrl={demoUrl}
            onFieldChange={handleFieldChange}
            onCollect={handleCollect}
            loading={collectLoading}
            collected={collected}
            errorMessage={collectError}
            onProceedToStep2={() => setStep(2)}
          />
        )}

        {step === 2 && collected && (
          <Step2CardBuilder
            evidence={evidence}
            onAttributionChange={handleAttributionChange}
            reflection={reflection}
            onReflectionChange={handleReflectionChange}
            onFollowUpAnswerChange={handleFollowUpAnswerChange}
            hasApiKey={hasApiKey}
            model={model}
            card={card}
            generating={generatingCard}
            aiError={cardAiError}
            onGenerateWithGemini={handleGenerateGeminiCard}
            onGenerateRuleBased={handleGenerateRuleBasedCard}
            onUpdateProjectIntro={handleUpdateProjectIntro}
            onUpdateClaim={handleUpdateClaim}
            onDeleteClaim={handleDeleteClaim}
            onAddClaim={handleAddClaim}
            onProceedToStep3={() => setStep(3)}
          />
        )}

        {step === 3 && collected && card && (
          <Step3ExportInterview
            project={collected.project}
            evidence={evidence}
            card={card}
            markdown={markdown}
            hasApiKey={hasApiKey}
            model={model}
            interview={interview}
            generatingInterview={generatingInterview}
            interviewError={interviewError}
            onGenerateInterviewWithGemini={handleGenerateInterviewWithGemini}
            onShowRuleBasedTemplate={handleShowRuleBasedInterviewTemplate}
            onUpdateInterviewDraft={handleUpdateInterviewDraft}
            onUpdateInterviewSupplement={handleUpdateInterviewSupplement}
          />
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 text-[11px] leading-relaxed text-slate-500">
          <p>
            After Demo MVP는 AI 객관적 기여율 산정·팀원 순위 기능을 제공하지 않으며, Git 작성자
            일치와 링크 첨부를 실제 기여 인증으로 취급하지 않습니다. 사용자 실측 시간 절감·채용
            성과를 보장하지 않습니다.
          </p>
        </div>
      </footer>
    </div>
  );
}
