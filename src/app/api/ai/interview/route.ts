import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ALLOWED_GEMINI_MODELS,
  classifyGeminiError,
  generateInterviewWithGemini,
} from '@/lib/gemini';
import type { GeminiModelId } from '@/lib/types';

const InterviewRequestSchema = z.object({
  model: z.enum(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']).default('gemini-4-hydrogen'),
  project: z.object({
    repoUrl: z.string(),
    owner: z.string(),
    repo: z.string(),
    username: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    demoUrl: z.string(),
  }),
  evidence: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['commit', 'pr', 'readme']),
      title: z.string(),
      summary: z.string(),
      url: z.string(),
      authorLogin: z.string().nullable(),
      authorName: z.string().nullable(),
      date: z.string().nullable(),
      matchedUser: z.boolean(),
      attribution: z.enum(['self', 'co', 'team', 'excluded']),
    }),
  ),
  card: z.object({
    mode: z.enum(['gemini', 'rule_based']),
    model: z.enum(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']).nullable(),
    projectIntro: z.string(),
    repoUrl: z.string(),
    demoUrl: z.string(),
    claims: z.array(
      z.object({
        id: z.string(),
        section: z.enum(['role', 'decision', 'result_limit', 'learning']),
        text: z.string(),
        attribution: z.enum(['self', 'co', 'team']),
        evidenceIds: z.array(z.string()),
        verificationStatus: z.enum([
          'self_reported',
          'evidence_attached_unverified',
          'matched_against_source',
        ]),
        needsRecheck: z.boolean(),
        isEdited: z.boolean(),
        isMissingPlaceholder: z.boolean().optional(),
      }),
    ),
    nextChecks: z.array(z.string()),
    updatedAt: z.string(),
  }),
});

export async function POST(request: Request) {
  const apiKey = (request.headers.get('x-gemini-api-key') ?? '').trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: {
          code: 'missing_key',
          message: 'Gemini API 키가 입력되지 않았습니다.',
          detail:
            'AI 미실행 상태입니다. Gemini API 키를 입력하면 카드 근거 기반 예상 질문 3개와 답변 초안을 생성할 수 있습니다.',
          retryable: false,
        },
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let parsedBody: z.infer<typeof InterviewRequestSchema>;
  try {
    const json = await request.json();
    const parsed = InterviewRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_request',
            message: '면접 질문 생성 요청 형식이 올바르지 않습니다.',
            detail: '2단계 개인 경험 카드를 먼저 생성한 뒤 다시 시도해 주세요.',
            retryable: false,
          },
        },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    parsedBody = parsed.data;
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'invalid_request',
          message: '요청 JSON을 파싱할 수 없습니다.',
          detail: '다시 시도해 주세요.',
          retryable: false,
        },
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const model: GeminiModelId = ALLOWED_GEMINI_MODELS.has(parsedBody.model)
    ? parsedBody.model
    : 'gemini-4-hydrogen';

  try {
    const interview = await generateInterviewWithGemini({
      apiKey,
      model,
      project: parsedBody.project,
      evidence: parsedBody.evidence,
      card: parsedBody.card,
    });
    return NextResponse.json(
      { interview },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_output',
            message: 'Gemini 응답이 기대한 면접 질문 3개 JSON 형식과 일치하지 않습니다.',
            detail: '다시 시도하거나 규칙 기반 셀프 점검 템플릿을 참고해 주세요.',
            retryable: true,
          },
        },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    const classified = classifyGeminiError(error, apiKey);
    return NextResponse.json(
      { error: classified.payload },
      { status: classified.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
