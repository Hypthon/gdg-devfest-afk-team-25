import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyGeminiError, sanitizeSensitiveText } from '../gemini';
import { isWithinDateRange, matchesGitHubUser, parseGitHubRepoUrl } from '../github';
import { exportCardToMarkdown } from '../markdown';
import {
  buildRuleBasedCard,
  buildRuleBasedInterviewTemplate,
  detectFollowUpQuestions,
} from '../rule-engine';
import type { CollectionReport, EvidenceItem, ProjectInput } from '../types';

test('parseGitHubRepoUrl parses standard URLs, tree URLs, and owner/repo shorthand', () => {
  assert.deepEqual(parseGitHubRepoUrl('https://github.com/PillTipKR/Pilltip'), {
    owner: 'PillTipKR',
    repo: 'Pilltip',
    normalizedUrl: 'https://github.com/PillTipKR/Pilltip',
  });
  assert.deepEqual(parseGitHubRepoUrl('https://github.com/Couque-d-Asse/Backend/tree/main'), {
    owner: 'Couque-d-Asse',
    repo: 'Backend',
    normalizedUrl: 'https://github.com/Couque-d-Asse/Backend',
  });
  assert.deepEqual(parseGitHubRepoUrl('Couque-d-Asse/Backend.git'), {
    owner: 'Couque-d-Asse',
    repo: 'Backend',
    normalizedUrl: 'https://github.com/Couque-d-Asse/Backend',
  });
  assert.equal(parseGitHubRepoUrl('https://gitlab.com/foo/bar'), null);
  assert.equal(parseGitHubRepoUrl('not-a-repo'), null);
});

test('matchesGitHubUser matches login, author name, and noreply email case-insensitively', () => {
  assert.equal(matchesGitHubUser('@GiyunKim00', 'giyunkim00', null, null), true);
  assert.equal(matchesGitHubUser('jys0615', null, 'jys0615', null), true);
  assert.equal(
    matchesGitHubUser('sjungwon03', null, 'Other', '12345+sjungwon03@users.noreply.github.com'),
    true,
  );
  assert.equal(matchesGitHubUser('alice', 'bob', 'Bob', 'bob@example.com'), false);
});

test('isWithinDateRange filters ISO timestamps accurately', () => {
  assert.equal(isWithinDateRange('2025-10-09T12:00:00Z', '2025-07-01', '2025-12-31'), true);
  assert.equal(isWithinDateRange('2025-06-30T23:59:59Z', '2025-07-01', '2025-12-31'), false);
  assert.equal(isWithinDateRange('2026-01-01T00:00:00Z', '2025-07-01', '2025-12-31'), false);
});

test('sanitizeSensitiveText redacts exact API key and AIza patterns', () => {
  const dummyKey = 'AIzaSyInvalidTestKey000000';
  const raw = `Error calling API with key=${dummyKey} and header x-gemini-api-key: ${dummyKey}`;
  const sanitized = sanitizeSensitiveText(raw, dummyKey);
  assert.equal(sanitized.includes(dummyKey), false);
  assert.equal(sanitized.includes('[REDACTED_KEY]'), true);
});

test('classifyGeminiError classifies 401/invalid_key, 403, 429, and network errors without leaking key', () => {
  const dummyKey = 'AIzaSySecretLeakCheck999999';

  const invalidKey = classifyGeminiError(
    { status: 400, message: `API_KEY_INVALID for ${dummyKey}` },
    dummyKey,
  );
  assert.equal(invalidKey.payload.code, 'invalid_key');
  assert.equal(JSON.stringify(invalidKey).includes(dummyKey), false);

  const perm = classifyGeminiError({ status: 403, message: 'PERMISSION_DENIED' }, dummyKey);
  assert.equal(perm.payload.code, 'permission_denied');

  const quota = classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED' }, dummyKey);
  assert.equal(quota.payload.code, 'quota_exceeded');
  assert.equal(quota.payload.retryable, true);

  const net = classifyGeminiError(new Error('fetch failed ETIMEDOUT'), dummyKey);
  assert.equal(net.payload.code, 'network_error');
  assert.equal(net.payload.retryable, true);
});

test('rule engine produces grounded card, max 2 follow-ups, and Markdown with verification statuses', () => {
  const project: ProjectInput = {
    repoUrl: 'https://github.com/Couque-d-Asse/Backend',
    owner: 'Couque-d-Asse',
    repo: 'Backend',
    username: 'jys0615',
    startDate: '2025-08-01',
    endDate: '2026-04-10',
    demoUrl: 'https://example.com/demo',
  };
  const report: CollectionReport = {
    status: 'ok',
    fetchedAt: '2026-12-05T07:50:00Z',
    branch: 'main',
    repoDescription: 'Hackathon backend',
    repoHtmlUrl: 'https://github.com/Couque-d-Asse/Backend',
    commitsLimit: 50,
    commitsFetched: 12,
    commitsMatchedCount: 5,
    commitsTruncated: false,
    pullsLimit: 30,
    pullsFetched: 3,
    pullsMatchedCount: 3,
    pullsTruncated: false,
    readmeIncluded: true,
    readmeTruncated: false,
    readmeMaxChars: 8000,
    readmeUrl: 'https://github.com/Couque-d-Asse/Backend/blob/main/README.md',
    dateFilterApplied: true,
    startDate: '2025-08-01',
    endDate: '2026-04-10',
    rateLimit: { limit: 60, remaining: 55, resetAt: null },
    warnings: [],
  };
  const evidence: EvidenceItem[] = [
    {
      id: 'pr-1',
      type: 'pr',
      title: '[PR #1 · merged] feat: DTO 분리',
      summary: '업로드/다운로드 DTO 분리',
      url: 'https://github.com/Couque-d-Asse/Backend/pull/1',
      authorLogin: 'jys0615',
      authorName: null,
      date: '2025-08-30T05:00:00Z',
      matchedUser: true,
      attribution: 'self',
    },
    {
      id: 'readme-main',
      type: 'readme',
      title: '[README] README.md',
      summary: '프로젝트 소개',
      url: 'https://github.com/Couque-d-Asse/Backend/blob/main/README.md',
      authorLogin: null,
      authorName: null,
      date: null,
      matchedUser: false,
      attribution: 'team',
    },
  ];

  const followUps = detectFollowUpQuestions(evidence, {
    roleAnswer: 'DTO 분리 담당',
    decisionAnswer: '',
    resultLearningAnswer: '',
  });
  assert.ok(followUps.length <= 2 && followUps.length > 0);

  const card = buildRuleBasedCard(project, report, evidence, {
    roleAnswer: '첨부파일 업로드/다운로드 API 분리를 위해 DTO를 설계했습니다.',
    decisionAnswer: '요청·응답 필드 혼재 오류를 줄이기 위해 전용 DTO로 분리했습니다.',
    resultLearningAnswer: '데모에서 정상 동작을 확인했고 초기 API 명세의 중요성을 배웠습니다.',
    followUpAnswers: [],
  });

  assert.equal(card.mode, 'rule_based');
  assert.equal(card.model, null);
  assert.ok(card.claims.length >= 4);

  const template = buildRuleBasedInterviewTemplate(card);
  assert.equal(template.mode, 'rule_based_template');
  assert.equal(template.items.length, 3);

  const md = exportCardToMarkdown({
    project,
    report,
    evidence,
    card,
    interview: template,
  });

  assert.ok(md.includes('AI 미실행 (규칙 기반 정리·편집 모드)'));
  assert.ok(md.includes('실제 기여 인증이 아닙니다'));
  assert.ok(md.includes('자료 첨부 · 미대조'));
  assert.ok(md.includes('자기보고'));
  assert.ok(md.includes('https://github.com/Couque-d-Asse/Backend/pull/1'));
});
