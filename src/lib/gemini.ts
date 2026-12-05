import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type {
  AiErrorPayload,
  CardClaim,
  CollectionReport,
  EvidenceItem,
  GeminiModelId,
  InterviewBundle,
  PortfolioCard,
  ProjectInput,
  ReflectionInput,
} from './types';

export const ALLOWED_GEMINI_MODELS = new Set<GeminiModelId>([
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
]);

export function sanitizeSensitiveText(input: string, apiKey?: string): string {
  let out = input;
  if (apiKey && apiKey.trim().length >= 4) {
    const escaped = apiKey.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'g'), '[REDACTED_KEY]');
  }
  out = out.replace(/AIza[0-9A-Za-z_-]{8,}/g, '[REDACTED_KEY]');
  out = out.replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED_KEY]');
  out = out.replace(/(x-(?:goog|gemini)-api-key\s*[:=]\s*)[^\s,"'}]+/gi, '$1[REDACTED_KEY]');
  return out;
}

export function classifyGeminiError(error: unknown, apiKey?: string): {
  status: number;
  payload: AiErrorPayload;
} {
  const errObj = error as {
    status?: number;
    code?: number | string;
    message?: string;
    cause?: { code?: string; message?: string };
    name?: string;
  };

  const rawStatus =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.code === 'number'
        ? errObj.code
        : 0;
  const rawMessage = sanitizeSensitiveText(
    [errObj?.message, errObj?.cause?.message].filter(Boolean).join(' '),
    apiKey,
  );
  const lower = rawMessage.toLowerCase();

  if (
    rawStatus === 401 ||
    (rawStatus === 400 &&
      (lower.includes('api_key_invalid') ||
        lower.includes('api key not valid') ||
        lower.includes('invalid api key') ||
        lower.includes('authentication'))) ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: 401,
      payload: {
        code: 'invalid_key',
        message: '유효하지 않거나 만료된 Gemini API 키입니다.',
        detail:
          'Google AI Studio에서 발급한 API 키를 다시 확인하거나, 키 지우기 후 규칙 기반 모드로 계속 진행할 수 있습니다.',
        retryable: false,
      },
    };
  }

  if (
    rawStatus === 403 ||
    rawStatus === 402 ||
    lower.includes('permission_denied') ||
    lower.includes('permission denied') ||
    lower.includes('payment_required')
  ) {
    return {
      status: 403,
      payload: {
        code: 'permission_denied',
        message: 'API 키 권한 또는 프로젝트 설정 때문에 요청이 거부되었습니다.',
        detail:
          '선택한 모델 접근 권한, 프로젝트 인증 상태, 결제/키 제한 설정을 확인해 주세요. (제한 없는 표준 키는 거부될 수 있습니다.)',
        retryable: false,
      },
    };
  }

  if (
    rawStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate_limit_exceeded') ||
    lower.includes('quota_exceeded') ||
    lower.includes('too_many_requests') ||
    lower.includes('quota')
  ) {
    return {
      status: 429,
      payload: {
        code: 'quota_exceeded',
        message: 'Gemini API 요청 한도(RPM/TPM) 또는 일일 쿼터를 초과했습니다.',
        detail:
          '잠시 후 다시 시도하거나, Gemini 키 없이 규칙 기반 정리 모드로 바로 계속 작업할 수 있습니다.',
        retryable: true,
      },
    };
  }

  if (
    rawStatus === 0 ||
    rawStatus >= 500 ||
    errObj?.name === 'AbortError' ||
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('unavailable')
  ) {
    return {
      status: 503,
      payload: {
        code: 'network_error',
        message: '네트워크 또는 Gemini 서비스 일시 오류가 발생했습니다.',
        detail:
          '연결 상태를 확인한 뒤 다시 시도하거나 규칙 기반 모드로 전환해 작업을 이어갈 수 있습니다.',
        retryable: true,
      },
    };
  }

  return {
    status: rawStatus >= 400 && rawStatus < 500 ? rawStatus : 502,
    payload: {
      code: 'invalid_request',
      message: 'Gemini API 요청 처리 중 오류가 발생했습니다.',
      detail:
        rawMessage.slice(0, 180) ||
        '입력 내용을 확인한 뒤 다시 시도하거나 규칙 기반 모드로 계속 진행해 주세요.',
      retryable: false,
    },
  };
}

const CardOutputSchema = z.object({
  projectIntro: z.string().min(1),
  claims: z
    .array(
      z.object({
        section: z.enum(['role', 'decision', 'result_limit', 'learning']),
        text: z.string().min(1),
        attribution: z.enum(['self', 'co', 'team']),
        evidenceIds: z.array(z.string()),
        isMissingPlaceholder: z.boolean().optional(),
      }),
    )
    .min(1),
  nextChecks: z.array(z.string()).max(5),
});

const CARD_JSON_SCHEMA = {
  type: 'object',
  properties: {
    projectIntro: { type: 'string' },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          section: {
            type: 'string',
            enum: ['role', 'decision', 'result_limit', 'learning'],
          },
          text: { type: 'string' },
          attribution: {
            type: 'string',
            enum: ['self', 'co', 'team'],
          },
          evidenceIds: {
            type: 'array',
            items: { type: 'string' },
          },
          isMissingPlaceholder: { type: 'boolean' },
        },
        required: ['section', 'text', 'attribution', 'evidenceIds'],
      },
    },
    nextChecks: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['projectIntro', 'claims', 'nextChecks'],
};

const InterviewOutputSchema = z.object({
  items: z
    .array(
      z.object({
        focus: z.string().min(1),
        question: z.string().min(1),
        linkedClaimIds: z.array(z.string()),
        evidenceIds: z.array(z.string()),
        draft: z.object({
          situation: z.string().min(1),
          action: z.string().min(1),
          reason: z.string().min(1),
          resultAndLimit: z.string().min(1),
        }),
        missingInfo: z.array(z.string()),
      }),
    )
    .length(3),
});

const INTERVIEW_JSON_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          focus: { type: 'string' },
          question: { type: 'string' },
          linkedClaimIds: { type: 'array', items: { type: 'string' } },
          evidenceIds: { type: 'array', items: { type: 'string' } },
          draft: {
            type: 'object',
            properties: {
              situation: { type: 'string' },
              action: { type: 'string' },
              reason: { type: 'string' },
              resultAndLimit: { type: 'string' },
            },
            required: ['situation', 'action', 'reason', 'resultAndLimit'],
          },
          missingInfo: { type: 'array', items: { type: 'string' } },
        },
        required: ['focus', 'question', 'linkedClaimIds', 'evidenceIds', 'draft', 'missingInfo'],
      },
    },
  },
  required: ['items'],
};

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

export async function generateCardWithGemini(params: {
  apiKey: string;
  model: GeminiModelId;
  project: ProjectInput;
  report: CollectionReport;
  evidence: EvidenceItem[];
  reflection: ReflectionInput;
  readmeExcerpt: string | null;
}): Promise<PortfolioCard> {
  const { apiKey, model, project, report, evidence, reflection, readmeExcerpt } = params;
  const activeEvidence = evidence.filter((e) => e.attribution !== 'excluded');
  const validEvidenceIds = new Set(activeEvidence.map((e) => e.id));

  // Ephemeral client per request; never cached, logged, or persisted.
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = [
    '당신은 해커톤·팀 프로젝트 참가자의 개인 경험 카드를 정리하는 한국어 편집 보조 도구입니다.',
    '절대 규칙:',
    '1. 입력된 공개 GitHub 기록(evidence)과 사용자 회고 답변(reflection)에 없는 역할, 성과 수치, 인과관계, 기술 선택 이유, 배움을 절대 지어내지 마세요.',
    '2. 팀 전체 성과(attribution="team")를 개인 단독 성과(attribution="self")로 임의 전환하지 마세요.',
    '3. AI 기여율(%)이나 팀원 순위를 절대 산정하거나 언급하지 마세요.',
    '4. 근거가 없는 섹션(decision, result_limit, learning 등)은 창작하지 말고 "미기재 — 근거 부족(추가 확인 필요)" 문장과 isMissingPlaceholder=true로 표시하세요.',
    '5. evidenceIds에는 제공된 evidence 목록의 id만 정확히 넣고, 관련 기록이 없으면 빈 배열([])을 사용하세요.',
    '6. 간결하고 명확한 한국어 JSON만 반환하세요.',
  ].join('\n');

  const userPayload = {
    project: {
      owner: project.owner,
      repo: project.repo,
      username: project.username,
      startDate: project.startDate || null,
      endDate: project.endDate || null,
      repoDescription: report.repoDescription,
    },
    evidence: activeEvidence.slice(0, 40).map((e) => ({
      id: e.id,
      type: e.type,
      attribution: e.attribution,
      title: e.title,
      summary: e.summary,
      date: e.date,
    })),
    readmeSnippet: readmeExcerpt ? readmeExcerpt.slice(0, 2500) : null,
    reflection: {
      roleAnswer: reflection.roleAnswer,
      decisionAnswer: reflection.decisionAnswer,
      resultLearningAnswer: reflection.resultLearningAnswer,
      followUpAnswers: reflection.followUpAnswers
        .filter((f) => f.answer.trim())
        .map((f) => ({ question: f.question, answer: f.answer })),
    },
  };

  const response = await ai.models.generateContent({
    model,
    contents: `아래 입력 데이터만을 근거로 개인 경험 카드 JSON을 작성하세요.\n\n${JSON.stringify(userPayload, null, 2)}`,
    config: {
      systemInstruction,
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseJsonSchema: CARD_JSON_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('INVALID_GEMINI_OUTPUT: empty response');
  }

  const parsed = CardOutputSchema.parse(JSON.parse(extractJsonText(text)));

  const claims: CardClaim[] = parsed.claims.map((c, idx) => {
    const filteredIds = c.evidenceIds.filter((id) => validEvidenceIds.has(id));
    return {
      id: `ai-claim-${idx + 1}`,
      section: c.section,
      text: c.text.trim(),
      attribution: c.attribution,
      evidenceIds: filteredIds,
      verificationStatus:
        filteredIds.length > 0 ? 'evidence_attached_unverified' : 'self_reported',
      needsRecheck: false,
      isEdited: false,
      isMissingPlaceholder: Boolean(c.isMissingPlaceholder),
    };
  });

  return {
    mode: 'gemini',
    model,
    projectIntro: parsed.projectIntro.trim(),
    repoUrl: report.repoHtmlUrl,
    demoUrl: project.demoUrl,
    claims,
    nextChecks: parsed.nextChecks.map((s) => s.trim()).filter(Boolean),
    updatedAt: new Date().toISOString(),
  };
}

export async function generateInterviewWithGemini(params: {
  apiKey: string;
  model: GeminiModelId;
  project: ProjectInput;
  evidence: EvidenceItem[];
  card: PortfolioCard;
}): Promise<InterviewBundle> {
  const { apiKey, model, project, evidence, card } = params;
  const validClaimIds = new Set(card.claims.map((c) => c.id));
  const validEvidenceIds = new Set(
    evidence.filter((e) => e.attribution !== 'excluded').map((e) => e.id),
  );

  // Ephemeral client per request; never cached, logged, or persisted.
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = [
    '당신은 개발자 경험 카드의 근거만을 바탕으로 면접 예상 질문 3개와 답변 초안을 구성하는 한국어 코치입니다.',
    '절대 규칙:',
    '1. 정확히 3개의 질문을 생성하세요 (담당 범위·경계 / 선택 이유·대안 / 난관·결과 확인·한계 중 카드 내용에 맞는 3가지).',
    '2. 답변 초안은 반드시 situation(상황), action(본인 행동), reason(선택 이유), resultAndLimit(결과·한계) 4개 필드로 구성하세요.',
    '3. 카드와 제공된 근거에 없는 역할, 성과 수치, 트래픽, 속도 향상, 이유, 대안은 절대 지어내지 마세요.',
    '4. 근거가 부족한 항목은 해당 필드에 "근거 부족(추가 확인 질문 필요) — ..." 또는 "미기재"라고 명시하고 missingInfo 배열에 부족 항목을 구체적으로 적으세요.',
    '5. 팀 성과를 개인 성과로 바꾸지 마세요.',
    '6. linkedClaimIds와 evidenceIds에는 제공된 id만 사용하세요.',
  ].join('\n');

  const userPayload = {
    project: {
      owner: project.owner,
      repo: project.repo,
      username: project.username,
      intro: card.projectIntro,
    },
    claims: card.claims.map((c) => ({
      id: c.id,
      section: c.section,
      attribution: c.attribution,
      verificationStatus: c.verificationStatus,
      text: c.text,
      evidenceIds: c.evidenceIds,
    })),
    evidence: evidence
      .filter((e) => e.attribution !== 'excluded')
      .slice(0, 30)
      .map((e) => ({
        id: e.id,
        type: e.type,
        title: e.title,
        summary: e.summary,
      })),
  };

  const response = await ai.models.generateContent({
    model,
    contents: `아래 경험 카드와 근거만을 사용해 면접 예상 질문 3개와 4단 답변 초안 JSON을 작성하세요.\n\n${JSON.stringify(userPayload, null, 2)}`,
    config: {
      systemInstruction,
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseJsonSchema: INTERVIEW_JSON_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('INVALID_GEMINI_OUTPUT: empty response');
  }

  const parsed = InterviewOutputSchema.parse(JSON.parse(extractJsonText(text)));

  return {
    mode: 'gemini',
    model,
    generatedAt: new Date().toISOString(),
    items: parsed.items.map((item, idx) => ({
      id: `ai-q-${idx + 1}`,
      focus: item.focus.trim(),
      question: item.question.trim(),
      linkedClaimIds: item.linkedClaimIds.filter((id) => validClaimIds.has(id)),
      evidenceIds: item.evidenceIds.filter((id) => validEvidenceIds.has(id)),
      draft: {
        situation: item.draft.situation.trim(),
        action: item.draft.action.trim(),
        reason: item.draft.reason.trim(),
        resultAndLimit: item.draft.resultAndLimit.trim(),
      },
      missingInfo: item.missingInfo.map((m) => m.trim()).filter(Boolean),
      userSupplement: '',
      needsRecheck: false,
    })),
  };
}
