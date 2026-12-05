import type {
  CollectGitHubResponse,
  CollectionReport,
  EvidenceItem,
  ProjectInput,
  RateLimitInfo,
} from './types';

export const COMMITS_LIMIT = 50;
export const PULLS_LIMIT = 30;
export const README_MAX_CHARS = 8000;

export interface ParsedRepo {
  owner: string;
  repo: string;
  normalizedUrl: string;
}

const SLUG_RE = /^[A-Za-z0-9_.-]{1,100}$/;

export function parseGitHubRepoUrl(rawInput: string): ParsedRepo | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let pathPart = trimmed;

  // Support owner/repo shorthand
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(\.git)?\/?$/.test(trimmed)) {
    pathPart = trimmed;
  } else {
    let urlString = trimmed;
    if (!/^https?:\/\//i.test(urlString)) {
      urlString = `https://${urlString}`;
    }
    try {
      const parsed = new URL(urlString);
      const host = parsed.hostname.toLowerCase();
      if (host !== 'github.com' && host !== 'www.github.com') {
        return null;
      }
      pathPart = parsed.pathname.replace(/^\/+/, '');
    } catch {
      return null;
    }
  }

  const segments = pathPart.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');

  if (!SLUG_RE.test(owner) || !SLUG_RE.test(repo)) {
    return null;
  }
  if (owner === '.' || owner === '..' || repo === '.' || repo === '..') {
    return null;
  }

  return {
    owner,
    repo,
    normalizedUrl: `https://github.com/${owner}/${repo}`,
  };
}

export function matchesGitHubUser(
  targetUsername: string,
  authorLogin: string | null | undefined,
  authorName: string | null | undefined,
  authorEmail: string | null | undefined,
): boolean {
  const normalizedTarget = targetUsername.trim().replace(/^@/, '').toLowerCase();
  if (!normalizedTarget) return false;

  if (authorLogin && authorLogin.trim().toLowerCase() === normalizedTarget) {
    return true;
  }
  if (authorName && authorName.trim().toLowerCase() === normalizedTarget) {
    return true;
  }
  if (authorEmail) {
    const emailLower = authorEmail.trim().toLowerCase();
    const localPart = emailLower.split('@')[0] ?? '';
    if (
      localPart === normalizedTarget ||
      localPart.endsWith(`+${normalizedTarget}`)
    ) {
      return true;
    }
  }
  return false;
}

export function isWithinDateRange(
  isoDate: string | null | undefined,
  startDate: string,
  endDate: string,
): boolean {
  if (!startDate && !endDate) return true;
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;

  if (startDate) {
    const startTs = Date.parse(`${startDate}T00:00:00.000Z`);
    if (!Number.isNaN(startTs) && ts < startTs) return false;
  }
  if (endDate) {
    const endTs = Date.parse(`${endDate}T23:59:59.999Z`);
    if (!Number.isNaN(endTs) && ts > endTs) return false;
  }
  return true;
}

function extractRateLimit(headers: Headers): RateLimitInfo {
  const limitRaw = headers.get('x-ratelimit-limit');
  const remainingRaw = headers.get('x-ratelimit-remaining');
  const resetRaw = headers.get('x-ratelimit-reset');

  const limit = limitRaw !== null ? Number(limitRaw) : null;
  const remaining = remainingRaw !== null ? Number(remainingRaw) : null;
  const resetSec = resetRaw !== null ? Number(resetRaw) : null;

  return {
    limit: Number.isFinite(limit) ? limit : null,
    remaining: Number.isFinite(remaining) ? remaining : null,
    resetAt:
      resetSec !== null && Number.isFinite(resetSec)
        ? new Date(resetSec * 1000).toISOString()
        : null,
  };
}

function truncateText(text: string, maxChars: number): { value: string; truncated: boolean } {
  if (text.length <= maxChars) {
    return { value: text, truncated: false };
  }
  return {
    value: `${text.slice(0, maxChars)}\n\n... [README ${maxChars.toLocaleString()}자 상한으로 절단됨]`,
    truncated: true,
  };
}

interface GitHubRepoApi {
  full_name: string;
  private: boolean;
  default_branch: string;
  description: string | null;
  html_url: string;
}

interface GitHubCommitApi {
  sha: string;
  html_url: string;
  author?: { login?: string } | null;
  commit?: {
    message?: string;
    author?: {
      name?: string;
      email?: string;
      date?: string;
    };
  };
}

interface GitHubPullApi {
  number: number;
  title: string;
  body?: string | null;
  state: string;
  merged_at?: string | null;
  created_at?: string;
  updated_at?: string;
  html_url: string;
  user?: { login?: string } | null;
}

interface GitHubReadmeApi {
  content?: string;
  encoding?: string;
  html_url?: string;
  name?: string;
}

const GITHUB_HEADERS: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'after-demo-mvp/0.1 (public-repo-collector)',
  'X-GitHub-Api-Version': '2022-11-28',
};

async function fetchGitHubJson<T>(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  rateLimit: RateLimitInfo;
  message: string | null;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetchImpl(url, {
      headers: GITHUB_HEADERS,
      cache: 'no-store',
      signal: controller.signal,
    });
    const rateLimit = extractRateLimit(res.headers);
    if (!res.ok) {
      let msg: string | null = null;
      try {
        const body = (await res.json()) as { message?: string };
        msg = body.message ?? null;
      } catch {
        msg = res.statusText || null;
      }
      return { ok: false, status: res.status, data: null, rateLimit, message: msg };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data, rateLimit, message: null };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: null,
      rateLimit: { limit: null, remaining: null, resetAt: null },
      message: isAbort
        ? 'GitHub API 응답 시간이 초과되었습니다(12초).'
        : 'GitHub API 네트워크 연결에 실패했습니다.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function collectPublicGitHubRepo(
  params: {
    repoUrl: string;
    username: string;
    startDate?: string;
    endDate?: string;
    demoUrl?: string;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<CollectGitHubResponse> {
  const fetchedAt = new Date().toISOString();
  const startDate = (params.startDate ?? '').trim();
  const endDate = (params.endDate ?? '').trim();
  const username = params.username.trim().replace(/^@/, '');
  const demoUrl = (params.demoUrl ?? '').trim();

  const parsed = parseGitHubRepoUrl(params.repoUrl);
  if (!parsed) {
    const emptyProject: ProjectInput = {
      repoUrl: params.repoUrl.trim(),
      owner: '',
      repo: '',
      username,
      startDate,
      endDate,
      demoUrl,
    };
    return {
      project: emptyProject,
      report: {
        status: 'error',
        fetchedAt,
        branch: null,
        repoDescription: null,
        repoHtmlUrl: params.repoUrl.trim(),
        commitsLimit: COMMITS_LIMIT,
        commitsFetched: 0,
        commitsMatchedCount: 0,
        commitsTruncated: false,
        pullsLimit: PULLS_LIMIT,
        pullsFetched: 0,
        pullsMatchedCount: 0,
        pullsTruncated: false,
        readmeIncluded: false,
        readmeTruncated: false,
        readmeMaxChars: README_MAX_CHARS,
        readmeUrl: null,
        dateFilterApplied: Boolean(startDate || endDate),
        startDate: startDate || null,
        endDate: endDate || null,
        rateLimit: { limit: null, remaining: null, resetAt: null },
        warnings: [],
        errorCode: 'invalid_url',
        errorMessage:
          '유효한 공개 GitHub 저장소 URL(예: https://github.com/owner/repo 또는 owner/repo)을 입력해 주세요.',
      },
      evidence: [],
      readmeExcerpt: null,
    };
  }

  const project: ProjectInput = {
    repoUrl: parsed.normalizedUrl,
    owner: parsed.owner,
    repo: parsed.repo,
    username,
    startDate,
    endDate,
    demoUrl,
  };

  const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
  const repoRes = await fetchGitHubJson<GitHubRepoApi>(baseApi, fetchImpl);

  if (!repoRes.ok || !repoRes.data) {
    const isRateLimited =
      repoRes.status === 403 &&
      (repoRes.rateLimit.remaining === 0 ||
        (repoRes.message ?? '').toLowerCase().includes('rate limit'));
    const errorCode: CollectionReport['errorCode'] =
      repoRes.status === 404
        ? 'not_found_or_private'
        : isRateLimited
          ? 'rate_limited'
          : repoRes.status === 403
            ? 'forbidden'
            : 'network_error';

    const errorMessage =
      errorCode === 'not_found_or_private'
        ? '저장소를 찾을 수 없거나 비공개 저장소입니다. MVP는 공개 GitHub 저장소만 지원합니다(비공개 OAuth·PAT 제외).'
        : errorCode === 'rate_limited'
          ? 'GitHub 비인증 공개 API 요청 한도(시간당 60회)를 초과했습니다. 리셋 시각 이후 다시 시도해 주세요.'
          : errorCode === 'forbidden'
            ? `GitHub API 접근이 거부되었습니다(HTTP 403): ${repoRes.message ?? '권한 확인 불가'}`
            : repoRes.message ?? 'GitHub 저장소 메타정보 조회에 실패했습니다.';

    return {
      project,
      report: {
        status: 'error',
        fetchedAt,
        branch: null,
        repoDescription: null,
        repoHtmlUrl: parsed.normalizedUrl,
        commitsLimit: COMMITS_LIMIT,
        commitsFetched: 0,
        commitsMatchedCount: 0,
        commitsTruncated: false,
        pullsLimit: PULLS_LIMIT,
        pullsFetched: 0,
        pullsMatchedCount: 0,
        pullsTruncated: false,
        readmeIncluded: false,
        readmeTruncated: false,
        readmeMaxChars: README_MAX_CHARS,
        readmeUrl: null,
        dateFilterApplied: Boolean(startDate || endDate),
        startDate: startDate || null,
        endDate: endDate || null,
        rateLimit: repoRes.rateLimit,
        warnings: [],
        errorCode,
        errorMessage,
      },
      evidence: [],
      readmeExcerpt: null,
    };
  }

  const branch = repoRes.data.default_branch;
  const commitQuery = new URLSearchParams({
    per_page: String(COMMITS_LIMIT),
    sha: branch,
  });
  if (startDate) commitQuery.set('since', `${startDate}T00:00:00Z`);
  if (endDate) commitQuery.set('until', `${endDate}T23:59:59Z`);

  const [commitsRes, pullsRes, readmeRes] = await Promise.all([
    fetchGitHubJson<GitHubCommitApi[]>(`${baseApi}/commits?${commitQuery.toString()}`, fetchImpl),
    fetchGitHubJson<GitHubPullApi[]>(
      `${baseApi}/pulls?state=all&per_page=${PULLS_LIMIT}&sort=updated&direction=desc`,
      fetchImpl,
    ),
    fetchGitHubJson<GitHubReadmeApi>(`${baseApi}/readme`, fetchImpl),
  ]);

  const warnings: string[] = [];
  let latestRateLimit = repoRes.rateLimit;
  for (const res of [commitsRes, pullsRes, readmeRes]) {
    if (res.rateLimit.remaining !== null) {
      if (
        latestRateLimit.remaining === null ||
        res.rateLimit.remaining < latestRateLimit.remaining
      ) {
        latestRateLimit = res.rateLimit;
      }
    }
  }

  const evidence: EvidenceItem[] = [];
  let partial = false;

  // Commits
  let commitsFetched = 0;
  let commitsMatchedCount = 0;
  let commitsTruncated = false;

  if (commitsRes.ok && Array.isArray(commitsRes.data)) {
    commitsFetched = commitsRes.data.length;
    commitsTruncated = commitsFetched >= COMMITS_LIMIT;
    if (commitsTruncated) {
      warnings.push(
        `커밋은 기본 브랜치(${branch}) 기준 최대 ${COMMITS_LIMIT}건까지만 수집했습니다. 이전 커밋은 절단되어 누락될 수 있습니다.`,
      );
    }

    for (const c of commitsRes.data) {
      const fullMessage = (c.commit?.message ?? '').trim();
      const firstLine = fullMessage.split('\n')[0] || '(커밋 메시지 없음)';
      const authorLogin = c.author?.login ?? null;
      const authorName = c.commit?.author?.name ?? null;
      const authorEmail = c.commit?.author?.email ?? null;
      const date = c.commit?.author?.date ?? null;
      const matched = matchesGitHubUser(username, authorLogin, authorName, authorEmail);
      if (matched) commitsMatchedCount += 1;

      evidence.push({
        id: `commit-${c.sha.slice(0, 7)}`,
        type: 'commit',
        title: `[Commit ${c.sha.slice(0, 7)}] ${firstLine}`,
        summary:
          fullMessage.length > 260 ? `${fullMessage.slice(0, 260)}...` : fullMessage || firstLine,
        url: c.html_url,
        authorLogin,
        authorName,
        date,
        matchedUser: matched,
        attribution: matched ? 'self' : 'team',
      });
    }
  } else {
    partial = true;
    const isEmptyRepo = commitsRes.status === 409;
    warnings.push(
      isEmptyRepo
        ? '저장소에 커밋 이력이 비어 있습니다(HTTP 409).'
        : `커밋 목록 조회에 일부 실패했습니다(HTTP ${commitsRes.status || 'network'}): ${commitsRes.message ?? '확인 불가'}`,
    );
  }

  // Pull Requests
  let pullsFetched = 0;
  let pullsMatchedCount = 0;
  let pullsTruncated = false;

  if (pullsRes.ok && Array.isArray(pullsRes.data)) {
    pullsFetched = pullsRes.data.length;
    pullsTruncated = pullsFetched >= PULLS_LIMIT;
    if (pullsTruncated) {
      warnings.push(
        `Pull Request는 최근 업데이트순 최대 ${PULLS_LIMIT}건까지만 수집했습니다. 이전 PR은 누락될 수 있습니다.`,
      );
    }

    for (const pr of pullsRes.data) {
      const refDate = pr.merged_at ?? pr.updated_at ?? pr.created_at ?? null;
      if (!isWithinDateRange(refDate, startDate, endDate)) {
        continue;
      }
      const authorLogin = pr.user?.login ?? null;
      const matched = matchesGitHubUser(username, authorLogin, null, null);
      if (matched) pullsMatchedCount += 1;

      const bodyExcerpt = (pr.body ?? '').replace(/\s+/g, ' ').trim();
      const statusLabel = pr.merged_at ? 'merged' : pr.state;

      evidence.push({
        id: `pr-${pr.number}`,
        type: 'pr',
        title: `[PR #${pr.number} · ${statusLabel}] ${pr.title}`,
        summary: bodyExcerpt
          ? bodyExcerpt.length > 260
            ? `${bodyExcerpt.slice(0, 260)}...`
            : bodyExcerpt
          : 'PR 본문 설명 없음',
        url: pr.html_url,
        authorLogin,
        authorName: null,
        date: refDate,
        matchedUser: matched,
        attribution: matched ? 'self' : 'team',
      });
    }
  } else {
    partial = true;
    warnings.push(
      `Pull Request 조회에 일부 실패했습니다(HTTP ${pullsRes.status || 'network'}): ${pullsRes.message ?? '확인 불가'}`,
    );
  }

  // README
  let readmeIncluded = false;
  let readmeTruncated = false;
  let readmeUrl: string | null = null;
  let readmeExcerpt: string | null = null;

  if (readmeRes.ok && readmeRes.data?.content) {
    try {
      const decoded = Buffer.from(readmeRes.data.content, 'base64').toString('utf8');
      const truncated = truncateText(decoded, README_MAX_CHARS);
      readmeIncluded = true;
      readmeTruncated = truncated.truncated;
      readmeExcerpt = truncated.value;
      readmeUrl = readmeRes.data.html_url ?? `${parsed.normalizedUrl}#readme`;

      if (readmeTruncated) {
        warnings.push(
          `README 본문이 ${README_MAX_CHARS.toLocaleString()}자를 초과해 앞부분만 수집했습니다.`,
        );
      }

      const previewLine =
        decoded
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line && !line.startsWith('![') && !line.startsWith('<img'))
          .slice(0, 4)
          .join(' ')
          .slice(0, 260) || 'README 문서 본문 포함';

      evidence.push({
        id: 'readme-main',
        type: 'readme',
        title: `[README] ${readmeRes.data.name ?? 'README.md'}`,
        summary: previewLine,
        url: readmeUrl,
        authorLogin: null,
        authorName: null,
        date: null,
        matchedUser: false,
        attribution: 'team',
      });
    } catch {
      partial = true;
      warnings.push('README 본문 디코딩에 실패해 제외했습니다.');
    }
  } else if (readmeRes.status === 404) {
    warnings.push('저장소 루트에 README 파일이 없어 README 수집을 건너뛰었습니다.');
  } else {
    partial = true;
    warnings.push(
      `README 조회에 실패했습니다(HTTP ${readmeRes.status || 'network'}): ${readmeRes.message ?? '확인 불가'}`,
    );
  }

  warnings.push(
    '개별 커밋의 파일별 diff 전체 내용은 GitHub 비인증 API 한도(시간당 60회) 보호를 위해 조회하지 않았습니다.',
  );

  if (commitsMatchedCount === 0 && pullsMatchedCount === 0) {
    warnings.push(
      `입력한 계정("${username}")과 일치하는 공개 커밋·PR이 조회 범위에서 0건입니다. 조회 실패가 아니며, 스쿼시 병합·다른 이메일·문서/비코드 작업 등으로 기여가 기록과 다를 수 있으므로 아래 전체 항목에서 본인/공동 작업을 직접 선택할 수 있습니다.`,
    );
  }

  // Sort matched items first, then PRs/commits by date desc, then README
  evidence.sort((a, b) => {
    if (a.type === 'readme' && b.type !== 'readme') return 1;
    if (b.type === 'readme' && a.type !== 'readme') return -1;
    if (a.matchedUser !== b.matchedUser) return a.matchedUser ? -1 : 1;
    return (b.date ?? '').localeCompare(a.date ?? '');
  });

  return {
    project,
    report: {
      status: partial ? 'partial' : 'ok',
      fetchedAt,
      branch,
      repoDescription: repoRes.data.description,
      repoHtmlUrl: repoRes.data.html_url || parsed.normalizedUrl,
      commitsLimit: COMMITS_LIMIT,
      commitsFetched,
      commitsMatchedCount,
      commitsTruncated,
      pullsLimit: PULLS_LIMIT,
      pullsFetched,
      pullsMatchedCount,
      pullsTruncated,
      readmeIncluded,
      readmeTruncated,
      readmeMaxChars: README_MAX_CHARS,
      readmeUrl,
      dateFilterApplied: Boolean(startDate || endDate),
      startDate: startDate || null,
      endDate: endDate || null,
      rateLimit: latestRateLimit,
      warnings,
    },
    evidence,
    readmeExcerpt,
  };
}
