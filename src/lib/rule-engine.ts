import type {
  CardClaim,
  CollectionReport,
  EvidenceItem,
  FollowUpAnswer,
  InterviewBundle,
  InterviewQA,
  PortfolioCard,
  ProjectInput,
  ReflectionInput,
} from './types';

export function detectFollowUpQuestions(
  evidence: EvidenceItem[],
  reflection: Pick<ReflectionInput, 'roleAnswer' | 'decisionAnswer' | 'resultLearningAnswer'>,
): Omit<FollowUpAnswer, 'answer'>[] {
  const candidates: Omit<FollowUpAnswer, 'answer'>[] = [];
  const coItems = evidence.filter((e) => e.attribution === 'co');
  const selfItems = evidence.filter((e) => e.attribution === 'self');

  const roleText = reflection.roleAnswer.trim();
  const decisionText = reflection.decisionAnswer.trim();
  const resultText = reflection.resultLearningAnswer.trim();

  if (coItems.length > 0 && !/(내가|본인|담당|직접|분담)/.test(roleText)) {
    candidates.push({
      id: 'followup-co-boundary',
      question:
        '공동 작업으로 분류한 항목에서 본인이 직접 맡아 실행한 경계는 어디까지였나요? (모호하면 비워 두셔도 됩니다)',
      reason: `공동 작업 항목 ${coItems.length}건이 선택되었으나 본인 담당 경계가 짧거나 미기재 상태입니다.`,
    });
  }

  const hasReasonCue = /(때문|위해|이유|대신|비교|대안|고려|트레이드오프|한계|오류|문제)/.test(
    decisionText,
  );
  if (!decisionText || (decisionText.length < 25 && !hasReasonCue)) {
    candidates.push({
      id: 'followup-decision-reason',
      question:
        '해당 방식이나 구현을 선택한 가장 핵심 이유(또는 포기한 대안) 한 가지만 적을 수 있나요? (기억나지 않으면 미기재 가능)',
      reason: '문제 해결에서 "왜 그렇게 바꿨는지"에 대한 선택 이유 근거가 부족합니다.',
    });
  }

  if (!resultText && (selfItems.length > 0 || coItems.length > 0)) {
    candidates.push({
      id: 'followup-result-limit',
      question:
        '확인된 동작 결과나 아쉬웠던 한계가 있다면 적어 주세요. (확인된 수치·결과가 없으면 비워 두세요)',
      reason: '결과·한계·배운 점 항목이 비어 있어 미기재로 남게 됩니다.',
    });
  }

  // Max 2 follow-up questions strictly per PRD
  return candidates.slice(0, 2);
}

function splitSentences(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);
}

export function buildRuleBasedCard(
  project: ProjectInput,
  report: CollectionReport,
  evidence: EvidenceItem[],
  reflection: ReflectionInput,
): PortfolioCard {
  const activeEvidence = evidence.filter((e) => e.attribution !== 'excluded');
  const selfEvidence = activeEvidence.filter((e) => e.attribution === 'self');
  const coEvidence = activeEvidence.filter((e) => e.attribution === 'co');
  const teamEvidence = activeEvidence.filter((e) => e.attribution === 'team');

  const personalEvidenceIds = [...selfEvidence, ...coEvidence].map((e) => e.id);
  const claims: CardClaim[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}-${seq++}`;

  // 1. Role & Action
  const roleLines = splitSentences(reflection.roleAnswer);
  if (roleLines.length > 0) {
    for (const line of roleLines) {
      const linked = personalEvidenceIds.slice(0, 4);
      claims.push({
        id: nextId('claim'),
        section: 'role',
        text: line,
        attribution: selfEvidence.length > 0 ? 'self' : coEvidence.length > 0 ? 'co' : 'self',
        evidenceIds: linked,
        verificationStatus: linked.length > 0 ? 'evidence_attached_unverified' : 'self_reported',
        needsRecheck: false,
        isEdited: false,
      });
    }
  } else if (selfEvidence.length > 0 || coEvidence.length > 0) {
    const primary = [...selfEvidence, ...coEvidence].slice(0, 3);
    for (const item of primary) {
      claims.push({
        id: nextId('claim'),
        section: 'role',
        text: `${item.attribution === 'self' ? '본인 단독' : '공동 작업'} 후보 기록: ${item.title}`,
        attribution: item.attribution === 'co' ? 'co' : 'self',
        evidenceIds: [item.id],
        verificationStatus: 'evidence_attached_unverified',
        needsRecheck: false,
        isEdited: false,
      });
    }
  } else {
    claims.push({
      id: nextId('claim'),
      section: 'role',
      text: '미기재 — 본인 역할 회고 입력 또는 작업 후보(본인/공동) 선택이 필요합니다.',
      attribution: 'self',
      evidenceIds: [],
      verificationStatus: 'self_reported',
      needsRecheck: false,
      isEdited: false,
      isMissingPlaceholder: true,
    });
  }

  // Co-work follow-up answer if present
  const coFollowUp = reflection.followUpAnswers.find(
    (f) => f.id === 'followup-co-boundary' && f.answer.trim(),
  );
  if (coFollowUp) {
    claims.push({
      id: nextId('claim'),
      section: 'role',
      text: `공동 작업 내 본인 담당 경계: ${coFollowUp.answer.trim()}`,
      attribution: 'co',
      evidenceIds: coEvidence.slice(0, 3).map((e) => e.id),
      verificationStatus:
        coEvidence.length > 0 ? 'evidence_attached_unverified' : 'self_reported',
      needsRecheck: false,
      isEdited: false,
    });
  }

  // 2. Decision & Reason
  const decisionLines = splitSentences(reflection.decisionAnswer);
  const reasonFollowUp = reflection.followUpAnswers.find(
    (f) => f.id === 'followup-decision-reason' && f.answer.trim(),
  );
  if (decisionLines.length > 0) {
    for (const line of decisionLines) {
      const linked = personalEvidenceIds.slice(0, 3);
      claims.push({
        id: nextId('claim'),
        section: 'decision',
        text: line,
        attribution: selfEvidence.length > 0 ? 'self' : coEvidence.length > 0 ? 'co' : 'self',
        evidenceIds: linked,
        verificationStatus: linked.length > 0 ? 'evidence_attached_unverified' : 'self_reported',
        needsRecheck: false,
        isEdited: false,
      });
    }
  }
  if (reasonFollowUp) {
    claims.push({
      id: nextId('claim'),
      section: 'decision',
      text: `보충된 선택 이유: ${reasonFollowUp.answer.trim()}`,
      attribution: 'self',
      evidenceIds: [],
      verificationStatus: 'self_reported',
      needsRecheck: false,
      isEdited: false,
    });
  }
  if (decisionLines.length === 0 && !reasonFollowUp) {
    claims.push({
      id: nextId('claim'),
      section: 'decision',
      text: '미기재 — 문제 해결 시 무엇을 왜 바꿨는지 사용자 입력이 없습니다(기록만으로 이유를 추론하지 않음).',
      attribution: 'self',
      evidenceIds: [],
      verificationStatus: 'self_reported',
      needsRecheck: false,
      isEdited: false,
      isMissingPlaceholder: true,
    });
  }

  // 3. Result & Limit + Team outcome separation
  const resultLines = splitSentences(reflection.resultLearningAnswer);
  const resultFollowUp = reflection.followUpAnswers.find(
    (f) => f.id === 'followup-result-limit' && f.answer.trim(),
  );

  const learningCandidates: string[] = [];
  const resultCandidates: string[] = [];
  for (const line of resultLines) {
    if (/(배웠|배움|느꼈|깨달|개선하고 싶|다음에는|아쉬웠)/.test(line)) {
      learningCandidates.push(line);
    } else {
      resultCandidates.push(line);
    }
  }
  if (resultFollowUp) {
    resultCandidates.push(resultFollowUp.answer.trim());
  }

  if (resultCandidates.length > 0) {
    for (const line of resultCandidates) {
      claims.push({
        id: nextId('claim'),
        section: 'result_limit',
        text: line,
        attribution: selfEvidence.length > 0 ? 'self' : 'co',
        evidenceIds: [],
        verificationStatus: 'self_reported',
        needsRecheck: false,
        isEdited: false,
      });
    }
  } else {
    claims.push({
      id: nextId('claim'),
      section: 'result_limit',
      text: '미기재 — 확인된 개인 결과·한계 입력이 없습니다(커밋 기록만으로 성과 수치나 인과를 추론하지 않음).',
      attribution: 'self',
      evidenceIds: [],
      verificationStatus: 'self_reported',
      needsRecheck: false,
      isEdited: false,
      isMissingPlaceholder: true,
    });
  }

  if (teamEvidence.length > 0) {
    const readmeItem = teamEvidence.find((e) => e.type === 'readme');
    const teamRefIds = (readmeItem ? [readmeItem, ...teamEvidence.filter((e) => e.id !== readmeItem.id)] : teamEvidence)
      .slice(0, 3)
      .map((e) => e.id);
    claims.push({
      id: nextId('claim'),
      section: 'result_limit',
      text: `팀 성과 참고(개인 성과와 분리): 저장소 ${project.owner}/${project.repo}에 팀 기록 ${teamEvidence.length}건이 연결되어 있습니다.`,
      attribution: 'team',
      evidenceIds: teamRefIds,
      verificationStatus: 'evidence_attached_unverified',
      needsRecheck: false,
      isEdited: false,
    });
  }

  // 4. Learning
  if (learningCandidates.length > 0) {
    for (const line of learningCandidates) {
      claims.push({
        id: nextId('claim'),
        section: 'learning',
        text: line,
        attribution: 'self',
        evidenceIds: [],
        verificationStatus: 'self_reported',
        needsRecheck: false,
        isEdited: false,
      });
    }
  } else {
    claims.push({
      id: nextId('claim'),
      section: 'learning',
      text: '미기재 — 배운 점은 필수 강제 항목이 아니며 필요 시 직접 입력할 수 있습니다.',
      attribution: 'self',
      evidenceIds: [],
      verificationStatus: 'self_reported',
      needsRecheck: false,
      isEdited: false,
      isMissingPlaceholder: true,
    });
  }

  const nextChecks: string[] = [];
  if (personalEvidenceIds.length > 0) {
    nextChecks.push(
      '첨부된 커밋·PR 링크를 열어 각 문장과 원문 일치 여부를 확인한 뒤 확인 상태를 업데이트하세요.',
    );
  }
  if (report.commitsTruncated || report.pullsTruncated) {
    nextChecks.push(
      '수집 상한(커밋 50건·PR 30건)으로 절단된 기간 외 작업이 있다면 직접 문장을 추가하세요.',
    );
  }
  if (project.demoUrl) {
    nextChecks.push(
      '선택 첨부한 배포/데모 링크는 자동 크롤링·대조되지 않았으므로 제출 전 유효성을 직접 확인하세요.',
    );
  }

  const projectIntro = report.repoDescription
    ? `${project.owner}/${project.repo} — ${report.repoDescription}`
    : `${project.owner}/${project.repo} 공개 GitHub 저장소 기반 개인 경험 정리 (저장소 설명 미기재)`;

  return {
    mode: 'rule_based',
    model: null,
    projectIntro,
    repoUrl: report.repoHtmlUrl,
    demoUrl: project.demoUrl,
    claims,
    nextChecks,
    updatedAt: new Date().toISOString(),
  };
}

export function buildRuleBasedInterviewTemplate(
  card: PortfolioCard,
): InterviewBundle {
  const roleClaims = card.claims.filter((c) => c.section === 'role' && !c.isMissingPlaceholder);
  const decisionClaims = card.claims.filter(
    (c) => c.section === 'decision' && !c.isMissingPlaceholder,
  );
  const resultClaims = card.claims.filter(
    (c) => (c.section === 'result_limit' || c.section === 'learning') && !c.isMissingPlaceholder,
  );

  const items: InterviewQA[] = [
    {
      id: 'rule-q1',
      focus: '담당 범위와 팀 경계',
      question:
        '이 프로젝트에서 본인이 직접 맡아 구현·수행한 범위와 다른 팀원이 맡은 영역은 어떻게 나뉘었나요?',
      linkedClaimIds: roleClaims.map((c) => c.id),
      evidenceIds: Array.from(new Set(roleClaims.flatMap((c) => c.evidenceIds))).slice(0, 4),
      draft: {
        situation: card.projectIntro,
        action:
          roleClaims.length > 0
            ? roleClaims.map((c) => c.text).join(' / ')
            : '근거 부족(추가 확인 질문 필요) — 본인 역할 문장을 먼저 보완해 주세요.',
        reason: '근거 부족(추가 확인 질문 필요) — 역할 분담 기준이나 우선순위를 직접 보충하세요.',
        resultAndLimit:
          resultClaims.length > 0
            ? resultClaims[0].text
            : '미기재 — 확인된 결과·한계가 입력되지 않았습니다.',
      },
      missingInfo: [
        ...(roleClaims.length === 0 ? ['본인 단독/공동 작업 문장 미기재'] : []),
        '팀 내 역할 분담 기준은 카드에 별도 기재되지 않아 직접 보충 필요',
      ],
      userSupplement: '',
      needsRecheck: false,
    },
    {
      id: 'rule-q2',
      focus: '문제 해결 선택 이유와 대안',
      question:
        '작업 중 겪은 문제에서 지금의 방식을 선택한 이유와 비교했던 다른 대안은 무엇이었나요?',
      linkedClaimIds: decisionClaims.map((c) => c.id),
      evidenceIds: Array.from(new Set(decisionClaims.flatMap((c) => c.evidenceIds))).slice(0, 4),
      draft: {
        situation:
          decisionClaims.length > 0
            ? '카드에 기록된 의사결정 맥락을 기준으로 설명하세요.'
            : '근거 부족(추가 확인 질문 필요) — 막혔던 문제 상황이 카드에 없습니다.',
        action:
          decisionClaims.length > 0
            ? decisionClaims.map((c) => c.text).join(' / ')
            : '미기재 — 무엇을 바꿨는지 직접 입력이 필요합니다.',
        reason:
          decisionClaims.length > 0
            ? '카드 문장에 포함된 선택 이유만 사용하고, 검토했던 대안이 있다면 아래 보충란에 추가하세요.'
            : '근거 부족(추가 확인 질문 필요) — 선택 이유가 카드에 없습니다.',
        resultAndLimit:
          resultClaims.length > 0
            ? resultClaims.map((c) => c.text).join(' / ')
            : '미기재 — 변경 이후 확인된 결과·한계가 없습니다.',
      },
      missingInfo: [
        ...(decisionClaims.length === 0 ? ['문제 해결 결정·이유 미기재'] : []),
        '포기한 대안 및 트레이드오프 근거는 추가 확인 필요',
      ],
      userSupplement: '',
      needsRecheck: false,
    },
    {
      id: 'rule-q3',
      focus: '결과 확인·한계와 다시 한다면 바꿀 점',
      question:
        '프로젝트 결과를 어떻게 확인했고, 현재 구현의 한계나 다시 진행한다면 바꾸고 싶은 점은 무엇인가요?',
      linkedClaimIds: resultClaims.map((c) => c.id),
      evidenceIds: Array.from(new Set(resultClaims.flatMap((c) => c.evidenceIds))).slice(0, 4),
      draft: {
        situation: card.projectIntro,
        action:
          roleClaims.length > 0
            ? roleClaims[0].text
            : '근거 부족(추가 확인 질문 필요) — 본인 행동 요약 미기재',
        reason:
          decisionClaims.length > 0
            ? decisionClaims[0].text
            : '근거 부족(추가 확인 질문 필요) — 선택 이유 미기재',
        resultAndLimit:
          resultClaims.length > 0
            ? resultClaims.map((c) => c.text).join(' / ')
            : '근거 부족(추가 확인 질문 필요) — 결과 확인 방법, 한계, 개선 계획을 직접 보충하세요.',
      },
      missingInfo: [
        ...(resultClaims.length === 0 ? ['결과·한계·배움 문장 미기재'] : []),
        '결과를 검증한 구체적 방법(테스트/시연/관찰)은 직접 보충 필요',
      ],
      userSupplement: '',
      needsRecheck: false,
    },
  ];

  return {
    mode: 'rule_based_template',
    model: null,
    generatedAt: new Date().toISOString(),
    items,
  };
}
