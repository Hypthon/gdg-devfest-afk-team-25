import {
  ATTRIBUTION_LABELS,
  SECTION_LABELS,
  VERIFICATION_LABELS,
  type CardSectionType,
  type CollectionReport,
  type EvidenceItem,
  type InterviewBundle,
  type PortfolioCard,
  type ProjectInput,
} from './types';

const SECTION_ORDER: CardSectionType[] = ['role', 'decision', 'result_limit', 'learning'];

export function exportCardToMarkdown(params: {
  project: ProjectInput;
  report: CollectionReport;
  evidence: EvidenceItem[];
  card: PortfolioCard;
  interview: InterviewBundle | null;
}): string {
  const { project, report, evidence, card, interview } = params;
  const evidenceMap = new Map(evidence.map((e) => [e.id, e]));

  const lines: string[] = [];

  lines.push(`# 개인 경험 카드 — ${project.owner}/${project.repo}`);
  lines.push('');
  lines.push('## 메타 및 고지');
  lines.push(
    `- **생성 모드**: ${
      card.mode === 'gemini'
        ? `Gemini BYOK (${card.model ?? 'gemini-4-hydrogen'})`
        : 'AI 미실행 (규칙 기반 정리·편집 모드)'
    }`,
  );
  lines.push(`- **대상 저장소 (공개 전용)**: ${card.repoUrl}`);
  if (card.demoUrl) {
    lines.push(`- **선택 배포/팀 데모 링크**: ${card.demoUrl} _(자료 첨부 · 미대조)_`);
  }
  lines.push(`- **입력 계정**: \`${project.username || '미기재'}\``);
  lines.push(
    `- **조회 기간**: ${
      report.dateFilterApplied
        ? `${report.startDate ?? '제한 없음'} ~ ${report.endDate ?? '제한 없음'}`
        : '기간 필터 미적용 (기본 브랜치 최근 범위)'
    }`,
  );
  lines.push(
    `- **수집 범위 및 상한**: 기본 브랜치(\`${report.branch ?? '확인 불가'}\`), 커밋 ${report.commitsFetched}/${report.commitsLimit}건${report.commitsTruncated ? ' (상한 절단)' : ''}, PR ${report.pullsFetched}/${report.pullsLimit}건${report.pullsTruncated ? ' (상한 절단)' : ''}, README ${report.readmeIncluded ? (report.readmeTruncated ? `포함 (${report.readmeMaxChars.toLocaleString()}자 절단)` : '포함') : '미포함'}, 개별 커밋 파일 diff 미조회`,
  );
  lines.push(
    '- **귀속 한계 고지**: Git 작성자 일치와 링크 첨부는 실제 기여 인증이 아닙니다. 병합·스쿼시·페어 작업·공유 계정·비코드 기여는 기록과 다를 수 있으며, 모든 항목은 사용자가 확인·분류한 내용입니다.',
  );
  lines.push('');

  lines.push('## 프로젝트 소개');
  lines.push(card.projectIntro);
  lines.push('');

  for (const section of SECTION_ORDER) {
    const sectionClaims = card.claims.filter((c) => c.section === section);
    lines.push(`## ${SECTION_LABELS[section]}`);
    if (sectionClaims.length === 0) {
      lines.push('- 미기재');
    } else {
      for (const claim of sectionClaims) {
        const statusLabel = VERIFICATION_LABELS[claim.verificationStatus];
        const attrLabel = ATTRIBUTION_LABELS[claim.attribution];
        const flags: string[] = [attrLabel, statusLabel];
        if (claim.isEdited) flags.push('사용자 수정됨');
        if (claim.needsRecheck) flags.push('재확인 필요');

        const linkedMd = claim.evidenceIds
          .map((id) => evidenceMap.get(id))
          .filter((e): e is EvidenceItem => Boolean(e))
          .map((e) => `[${e.id}](${e.url})`)
          .join(', ');

        lines.push(
          `- ${claim.text} _(${flags.join(' · ')})${linkedMd ? ` — 근거: ${linkedMd}` : ''}_`,
        );
      }
    }
    lines.push('');
  }

  // Referenced evidence section
  const referencedIds = new Set<string>();
  for (const c of card.claims) {
    for (const id of c.evidenceIds) referencedIds.add(id);
  }
  if (interview) {
    for (const qa of interview.items) {
      for (const id of qa.evidenceIds) referencedIds.add(id);
    }
  }
  const activeEvidence = evidence.filter(
    (e) => e.attribution !== 'excluded' && (referencedIds.has(e.id) || e.attribution !== 'team'),
  );

  lines.push('## 연결된 공개 기록 근거');
  if (activeEvidence.length === 0) {
    lines.push('- 연결된 공개 GitHub 기록 없음 (자기보고 중심으로 작성됨)');
  } else {
    for (const item of activeEvidence) {
      const dateStr = item.date ? item.date.slice(0, 10) : '날짜 미상';
      const authorStr = item.authorLogin ?? item.authorName ?? '작성자 미상';
      lines.push(
        `- [${item.title}](${item.url}) — 분류: ${ATTRIBUTION_LABELS[item.attribution]} | 작성자: ${authorStr} | 일자: ${dateStr}`,
      );
    }
  }
  lines.push('');

  if (card.nextChecks.length > 0) {
    lines.push('## 제출 전 확인 체크');
    for (const check of card.nextChecks) {
      lines.push(`- [ ] ${check}`);
    }
    lines.push('');
  }

  if (interview && interview.items.length > 0) {
    lines.push('---');
    lines.push('');
    lines.push('## 근거 기반 면접 예상 질문 · 답변 초안');
    lines.push(
      `- **면접 초안 생성 모드**: ${
        interview.mode === 'gemini'
          ? `Gemini BYOK (${interview.model ?? 'gemini-4-hydrogen'})`
          : 'AI 미실행 (규칙 기반 셀프 점검 템플릿 — 가짜 AI 답변 아님)'
      }`,
    );
    lines.push(
      '- **주의**: 실제 면접 질문 예측이나 합격을 보장하지 않으며, 카드 근거에 없는 수치·성과·이유는 생성하지 않았습니다.',
    );
    lines.push('');

    interview.items.forEach((qa, idx) => {
      lines.push(
        `### Q${idx + 1}. ${qa.question}${qa.needsRecheck ? ' _(카드 수정됨 · 재확인 필요)_' : ''}`,
      );
      lines.push(`- **질문 초점**: ${qa.focus}`);
      const qaEvidence = qa.evidenceIds
        .map((id) => evidenceMap.get(id))
        .filter((e): e is EvidenceItem => Boolean(e))
        .map((e) => `[${e.id}](${e.url})`)
        .join(', ');
      lines.push(`- **연결 근거**: ${qaEvidence || '연결된 외부 기록 없음 (자기보고 기반)'}`);
      lines.push(`- **상황**: ${qa.draft.situation}`);
      lines.push(`- **본인 행동**: ${qa.draft.action}`);
      lines.push(`- **선택 이유**: ${qa.draft.reason}`);
      lines.push(`- **결과·한계**: ${qa.draft.resultAndLimit}`);
      if (qa.missingInfo.length > 0) {
        lines.push(`- **근거 부족 · 추가 확인 필요**: ${qa.missingInfo.join(' / ')}`);
      }
      if (qa.userSupplement.trim()) {
        lines.push(`- **사용자 보충 답변 (자기보고)**: ${qa.userSupplement.trim()}`);
      }
      lines.push('');
    });
  }

  return lines.join('\n').trimEnd() + '\n';
}
