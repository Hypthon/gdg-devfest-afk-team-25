import { NextResponse } from 'next/server';
import { z } from 'zod';
import { collectPublicGitHubRepo } from '@/lib/github';

const CollectRequestSchema = z.object({
  repoUrl: z.string().min(1).max(300),
  username: z.string().max(100).optional().default(''),
  startDate: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/)
    .optional()
    .default(''),
  endDate: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/)
    .optional()
    .default(''),
  demoUrl: z.string().max(300).optional().default(''),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CollectRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: '입력 형식이 올바르지 않습니다. 공개 GitHub 저장소 URL과 날짜 형식(YYYY-MM-DD)을 확인해 주세요.',
        },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const result = await collectPublicGitHubRepo(parsed.data);
    const status =
      result.report.status === 'error'
        ? result.report.errorCode === 'invalid_url'
          ? 400
          : result.report.errorCode === 'not_found_or_private'
            ? 404
            : result.report.errorCode === 'rate_limited' || result.report.errorCode === 'forbidden'
              ? 403
              : 502
        : 200;

    return NextResponse.json(result, {
      status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      { error: '요청 본문을 읽는 중 오류가 발생했습니다.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
