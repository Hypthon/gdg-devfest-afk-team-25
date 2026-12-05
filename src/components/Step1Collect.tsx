'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  GitCommitHorizontal,
  GitPullRequest,
  Loader2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  DEMO_REPO_PRESETS,
  type CollectGitHubResponse,
  type DemoRepoPreset,
} from '@/lib/types';

interface Step1CollectProps {
  repoUrl: string;
  username: string;
  startDate: string;
  endDate: string;
  demoUrl: string;
  onFieldChange: (
    field: 'repoUrl' | 'username' | 'startDate' | 'endDate' | 'demoUrl',
    value: string,
  ) => void;
  onCollect: (override?: {
    repoUrl: string;
    username: string;
    startDate: string;
    endDate: string;
    demoUrl: string;
  }) => Promise<void>;
  loading: boolean;
  collected: CollectGitHubResponse | null;
  errorMessage: string | null;
  onProceedToStep2: () => void;
}

export function Step1Collect({
  repoUrl,
  username,
  startDate,
  endDate,
  demoUrl,
  onFieldChange,
  onCollect,
  loading,
  collected,
  errorMessage,
  onProceedToStep2,
}: Step1CollectProps) {
  const [showReadme, setShowReadme] = useState(false);

  const handlePresetClick = async (preset: DemoRepoPreset) => {
    onFieldChange('repoUrl', preset.repoUrl);
    onFieldChange('username', preset.username);
    onFieldChange('startDate', preset.startDate);
    onFieldChange('endDate', preset.endDate);
    onFieldChange('demoUrl', '');
    await onCollect({
      repoUrl: preset.repoUrl,
      username: preset.username,
      startDate: preset.startDate,
      endDate: preset.endDate,
      demoUrl: '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCollect();
  };

  const report = collected?.report ?? null;

  return (
    <div className="space-y-6">
      {/* Scope & constraint notice */}
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-indigo-950">
        <p className="font-semibold">1단계 · 공개 GitHub 저장소 기록 제한 수집</p>
        <p className="mt-1 text-xs leading-relaxed text-indigo-900">
          MVP는 <strong>공개 GitHub 저장소만</strong> 지원하며 비공개 저장소 OAuth 연동이나 PAT(토큰)
          입력은 제외했습니다. 코드 또는 문서(README 등) 중 본인 작업 기록이 남아 있는 참여자를
          대상으로 합니다.
        </p>
      </div>

      {/* Real public example presets */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            심사·체험용 실제 공개 저장소 원클릭 조회
          </h2>
          <span className="text-xs text-slate-500">
            고정 더미 데이터가 아닌 실제 GitHub 공개 REST API를 호출합니다
          </span>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {DEMO_REPO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={loading}
              data-testid={`preset-${preset.id}`}
              onClick={() => void handlePresetClick(preset)}
              className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-50"
            >
              <span className="text-sm font-semibold text-slate-900">{preset.label}</span>
              <span className="mt-0.5 text-xs text-indigo-700">{preset.eventContext}</span>
              <span className="mt-1 text-xs text-slate-600">
                계정 예시: <code className="rounded bg-white px-1 py-0.5">{preset.username}</code> ·
                기간: {preset.startDate} ~ {preset.endDate}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">{preset.note}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label
              htmlFor="repo-url-input"
              className="block text-sm font-medium text-slate-800"
            >
              공개 GitHub 저장소 URL <span className="text-rose-600">*</span>
            </label>
            <input
              id="repo-url-input"
              type="text"
              required
              value={repoUrl}
              onChange={(e) => onFieldChange('repoUrl', e.target.value)}
              placeholder="https://github.com/owner/repo 또는 owner/repo"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="username-input"
              className="block text-sm font-medium text-slate-800"
            >
              본인 GitHub 계정 (username 또는 커밋 작성자명) <span className="text-rose-600">*</span>
            </label>
            <input
              id="username-input"
              type="text"
              required
              value={username}
              onChange={(e) => onFieldChange('username', e.target.value)}
              placeholder="예: GiyunKim00"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="demo-url-input"
              className="block text-sm font-medium text-slate-800"
            >
              배포 / 팀 데모 링크 (선택 맥락)
            </label>
            <input
              id="demo-url-input"
              type="url"
              value={demoUrl}
              onChange={(e) => onFieldChange('demoUrl', e.target.value)}
              placeholder="https://... (자동 크롤링·대조하지 않으며 자료 첨부로 표기)"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="start-date-input"
              className="block text-sm font-medium text-slate-800"
            >
              활동 시작일 (선택)
            </label>
            <input
              id="start-date-input"
              type="date"
              value={startDate}
              onChange={(e) => onFieldChange('startDate', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="end-date-input"
              className="block text-sm font-medium text-slate-800"
            >
              활동 종료일 (선택)
            </label>
            <input
              id="end-date-input"
              type="date"
              value={endDate}
              onChange={(e) => onFieldChange('endDate', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            수집 상한: 기본 브랜치 최근 커밋 최대 50건 · PR 최대 30건 · README 최대 8,000자 (비인증
            GitHub API 60 req/hr 제한 준수)
          </p>
          <button
            type="submit"
            disabled={loading}
            data-testid="collect-submit-btn"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                공개 GitHub 기록 조회 중...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                공개 기록 수집하기
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error banner */}
      {errorMessage && (
        <div
          role="alert"
          data-testid="collect-error-banner"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">공개 저장소 조회 실패 (확인 불가)</p>
            <p className="mt-1 text-xs leading-relaxed text-rose-800">{errorMessage}</p>
            {report?.rateLimit.remaining !== null && report?.rateLimit.remaining !== undefined && (
              <p className="mt-1 text-xs text-rose-700">
                GitHub API 잔여 한도: {report.rateLimit.remaining} / {report.rateLimit.limit ?? '?'}
                {report.rateLimit.resetAt
                  ? ` (리셋: ${new Date(report.rateLimit.resetAt).toLocaleTimeString('ko-KR')})`
                  : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Collection report & candidate preview */}
      {collected && report && report.status !== 'error' && (
        <div className="space-y-4">
          <div
            data-testid="collection-report"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  수집 결과 · {collected.project.owner}/{collected.project.repo}
                </h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    report.status === 'partial'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {report.status === 'partial' ? '부분 조회' : '조회 완료'}
                </span>
              </div>
              <a
                href={report.repoHtmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
              >
                GitHub 저장소 열기
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {report.repoDescription && (
              <p className="mt-1.5 text-xs text-slate-600">{report.repoDescription}</p>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">커밋 (기본 브랜치: {report.branch})</div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {report.commitsFetched} / {report.commitsLimit}건
                </div>
                <div className="text-xs text-slate-600">
                  계정 일치 {report.commitsMatchedCount}건
                  {report.commitsTruncated ? ' · 상한 절단' : ''}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Pull Requests</div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {report.pullsFetched} / {report.pullsLimit}건
                </div>
                <div className="text-xs text-slate-600">
                  계정 일치 {report.pullsMatchedCount}건
                  {report.pullsTruncated ? ' · 상한 절단' : ''}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">README 문서</div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {report.readmeIncluded ? '포함' : '미포함'}
                </div>
                <div className="text-xs text-slate-600">
                  {report.readmeTruncated
                    ? `${report.readmeMaxChars.toLocaleString()}자 절단`
                    : report.readmeIncluded
                      ? '전문 수집 (8,000자 이내)'
                      : '루트 README 없음'}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">GitHub 비인증 API 잔여 한도</div>
                <div className="mt-1 text-lg font-bold text-slate-900">
                  {report.rateLimit.remaining ?? '?'} / {report.rateLimit.limit ?? 60}
                </div>
                <div className="text-xs text-slate-600">
                  {report.rateLimit.resetAt
                    ? `리셋 ${new Date(report.rateLimit.resetAt).toLocaleTimeString('ko-KR')}`
                    : '헤더 미제공'}
                </div>
              </div>
            </div>

            {report.warnings.length > 0 && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  수집 범위 · 누락/절단 및 확인 사항
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-amber-900">
                  {report.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Attribution guardrail callout */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <strong className="text-slate-900">귀속 한계 고지:</strong> Git 작성자 일치와 링크
              첨부는 <strong>실제 기여 인증이 아닙니다.</strong> 병합·스쿼시·페어 프로그래밍·공유
              계정·문서 외 기여는 기록과 다를 수 있으며, AI 객관적 기여율·팀원 순위는 산정하지
              않습니다.
            </div>

            {collected.readmeExcerpt && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowReadme((p) => !p)}
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  {showReadme ? 'README 발췌 접기' : '수집된 README 발췌 미리보기'}
                </button>
                {showReadme && (
                  <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-3 text-xs whitespace-pre-wrap text-slate-100">
                    {collected.readmeExcerpt}
                  </pre>
                )}
              </div>
            )}

            {/* Preview top candidates */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">
                  수집된 작업 후보 ({collected.evidence.length}건 · 계정 일치{' '}
                  {collected.evidence.filter((e) => e.matchedUser).length}건)
                </h4>
                <button
                  type="button"
                  data-testid="proceed-step2-btn"
                  onClick={onProceedToStep2}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  2단계: 귀속 확인 · 3질문 회고로 이동
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {collected.evidence.slice(0, 8).map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1 px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2">
                      {item.type === 'commit' ? (
                        <GitCommitHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                      ) : item.type === 'pr' ? (
                        <GitPullRequest className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      ) : (
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-slate-900">{item.title}</span>
                          {item.matchedUser && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[11px] font-medium text-indigo-800">
                              계정 일치 (참고용)
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          작성자: {item.authorLogin ?? item.authorName ?? '미상'}
                          {item.date ? ` · ${item.date.slice(0, 10)}` : ''}
                        </div>
                      </div>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-medium text-indigo-600 hover:underline"
                    >
                      원문 보기
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
              {collected.evidence.length > 8 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  나머지 {collected.evidence.length - 8}건은 2단계 귀속 검수 목록에서 전체 확인·분류할
                  수 있습니다.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
