import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ALLOWED_GEMINI_MODELS,
  classifyGeminiError,
  generateCardWithGemini,
} from '@/lib/gemini';
import type { GeminiModelId } from '@/lib/types';

const CardRequestSchema = z.object({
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
  report: z.object({
    status: z.enum(['ok', 'partial', 'error']),
    fetchedAt: z.string(),
    branch: z.string().nullable(),
    repoDescription: z.string().nullable(),
    repoHtmlUrl: z.string(),
    commitsLimit: z.number(),
    commitsFetched: z.number(),
    commitsMatchedCount: z.number(),
    commitsTruncated: z.boolean(),
    pullsLimit: z.number(),
    pullsFetched: z.number(),
    pullsMatchedCount: z.number(),
    pullsTruncated: z.boolean(),
    readmeIncluded: z.boolean(),
    readmeTruncated: z.boolean(),
    readmeMaxChars: z.number(),
    readmeUrl: z.string().nullable(),
    dateFilterApplied: z.boolean(),
    startDate: z.string().nullable(),
    endDate: z.string().nullable(),
    rateLimit: z.object({
      limit: z.number().nullable(),
      remaining: z.number().nullable(),
      resetAt: z.string().nullable(),
    }),
    warnings: z.array(z.string()),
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
  reflection: z.object({
    roleAnswer: z.string(),
    decisionAnswer: z.string(),
    resultLearningAnswer: z.string(),
    followUpAnswers: z.array(
      z.object({
        id: z.string(),
        question: z.string(),
        reason: z.string(),
        answer: z.string(),
      }),
    ),
  }),
  readmeExcerpt: z.string().nullable().optional().default(null),
});

export async function POST(request: Request) {
  const apiKey = (request.headers.get('x-gemini-api-key') ?? '').trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: {
          code: 'missing_key',
          message: 'Gemini API 키가 입력되지 않았습니다.',
          detail: '키 없이도 규칙 기반 정리 모드로 경험 카드를 생성하고 편집할 수 있습니다.',
          retryable: false,
        },
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  let parsedBody: z.infer<typeof CardRequestSchema>;
  try {
    const json = await request.json();
    const parsed = CardRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_request',
            message: '경험 카드 생성 요청 형식이 올바르지 않습니다.',
            detail: '1단계 저장소 수집 결과와 회고 입력을 확인해 주세요.',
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
    const card = await generateCardWithGemini({
      apiKey,
      model,
      project: parsedBody.project,
      report: parsedBody.report,
      evidence: parsedBody.evidence,
      reflection: parsedBody.reflection,
      readmeExcerpt: parsedBody.readmeExcerpt,
    });
    return NextResponse.json({ card }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: {
            code: 'invalid_output',
            message: 'Gemini 응답이 기대한 구조화 JSON 형식과 일치하지 않습니다.',
            detail: '다시 시도하거나 규칙 기반 모드로 카드를 생성할 수 있습니다.',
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
