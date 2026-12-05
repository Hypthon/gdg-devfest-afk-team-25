import type { Source, Context } from './model';
export const exampleContext: Context = { title: '캠퍼스 길찾기 서비스 개선', type: '학교 수업', url: '' };
export function exampleSources(): Source[] {
  return [
    { id: 'example-brief', name: '수업 과제 안내.md', kind: '과제 안내', isExample: true, content: '체험용 가상 자료입니다.\nHCI 팀 프로젝트: 캠퍼스 길찾기 서비스 개선\n요구사항: 사용자 관찰을 바탕으로 문제를 정의하고 프로토타입을 제작한다. 중간 피드백 이후 수정 내용과 사용성 테스트 결과를 보고서에 남긴다.\n팀 결과물과 개인이 담당한 작업을 구분해 작성한다.' },
    { id: 'example-draft', name: '중간 보고서.md', kind: '초안', isExample: true, content: '체험용 가상 자료입니다.\n초기 설계: 길찾기 전에 학번, 학과, 방문 목적을 필수로 입력하도록 했다.\n사용자 관찰: 참여자 3명 중 2명이 길찾기 화면에 도달하기 전에 입력 단계에서 멈췄다.\n문제: 빠르게 강의실 위치를 찾으려는 사용자에게 초기 입력이 부담이 되었다.\n팀 작업: 서비스 화면 설계, 프로토타입 제작, 테스트를 나누어 진행했다. 담당자별 작업 내역은 별도 기록하지 않았다.' },
    { id: 'example-feedback', name: '중간 발표 피드백.txt', kind: '피드백', isExample: true, content: '체험용 가상 자료입니다.\n교수 피드백: 길찾기에 학번과 방문 목적이 반드시 필요한지 검토하세요.\n화면을 수정했다는 설명뿐 아니라 어떤 대안 중 무엇을 선택했는지 기록하세요.\n수정 후 사용성 검증에서는 같은 과제와 조건으로 비교할 필요가 있습니다.' },
    { id: 'example-final', name: '최종 보고서.md', kind: '최종 결과물', isExample: true, content: '체험용 가상 자료입니다.\n변경: 학번과 방문 목적의 필수 입력을 제거하고 바로 목적지를 검색할 수 있도록 첫 화면을 수정했다.\n최종 결과물: 검색 화면과 강의실 안내 프로토타입을 완성했다.\n테스트: 수정한 프로토타입에서 목적지 검색부터 길찾기 화면까지 이동할 수 있는지 팀 내부에서 확인했다.\n한계: 외부 참여자를 대상으로 한 수정 전후 소요 시간과 완료율 비교는 진행하지 못했다.\n개인별 담당 범위와 필수 입력 제거를 선택한 이유는 최종 보고서에 기록하지 않았다.' },
  ];
}

const personalSources = (): Source[] => [
  { id: 'personal-plan', name: '독서 기록 앱 기획.md', kind: '과제 안내', isExample: true, content: '체험용 가상 자료입니다. 개인 프로젝트로 책과 독서 메모를 저장하는 웹 앱을 만들었다. 나는 화면 설계, 프론트엔드 구현과 테스트를 혼자 맡았다. 서버 기능은 만들지 않고 브라우저 저장소를 사용했다.' },
  { id: 'personal-bug', name: '중복 저장 오류 재현.txt', kind: '초안', isExample: true, content: '체험용 가상 자료입니다. 문제: 저장 버튼을 빠르게 두 번 누르면 같은 메모가 두 개 생겼다. 5회의 수동 재현 중 5회 발생했다. 원인은 저장 중에도 버튼이 활성화되어 같은 요청을 다시 처리하는 것이었다.' },
  { id: 'personal-final', name: '수정 및 테스트 기록.md', kind: '최종 결과물', isExample: true, content: '체험용 가상 자료입니다. 수행 업무: 저장 상태를 관리하고 처리 중 버튼을 비활성화했다. 선택 이유: 클릭 사이의 시간을 제한하는 방식보다 실제 저장 상태로 중복 입력을 막는 방식이 느린 환경에도 적합하다고 판단했다. 결과: 같은 브라우저에서 빠른 연속 클릭을 10회 시험했을 때 중복 메모는 생기지 않았다. 한계: 다른 기기와 브라우저에서는 시험하지 않았다. 학습: 화면 상태와 데이터 처리 상태를 함께 설계해야 함을 배웠다. 사용자 만족도나 유지율은 측정하지 않았다.' },
];
const hackathonSources = (): Source[] => [
  { id: 'hackathon-brief', name: '행사 데모 소개.md', kind: '과제 안내', isExample: true, content: '체험용 가상 자료입니다. 해커톤에서 행사장 접근성 안내 웹을 4명이 만들었다. 팀 결과물은 입구와 엘리베이터, 이동 경로를 확인하는 지도 화면이다. 구현은 브라우저 데모이며 실제 현장 이동 검증은 하지 않았다.' },
  { id: 'hackathon-role', name: '내 작업 메모.md', kind: '개인 메모', isExample: true, content: '체험용 가상 자료입니다. 나는 지도 필터 화면과 오류 안내 문구를 구현했다. 팀원은 경로 데이터와 지도 API 연동을 맡았다. 내 작업 범위는 경로 탐색 알고리즘을 포함하지 않는다. 문제: 엘리베이터 정보가 없을 때 빈 화면이 나타났다. 결정: 경로가 없다고 단정하는 대신 정보 부족 안내와 확인할 연락처를 표시했다. 이유: 데이터가 없다는 사실을 이동 불가능으로 오해하지 않게 하려는 목적이었다.' },
  { id: 'hackathon-review', name: '현장 피드백과 테스트.txt', kind: '피드백', isExample: true, content: '체험용 가상 자료입니다. 내부 점검: 정상 데이터, 누락 데이터, API 오류의 3가지 상태에서 안내 문구를 확인했다. 참가자 피드백: 안내 정보의 최신 날짜를 보여주면 좋겠다. 다음 검증: 실제 이동 경로와 안내 정보가 일치하는지 확인하고 정보 갱신일을 표시하기. 배운 점: 정보 부족과 실제 이용 불가를 구분하는 오류 안내가 중요했다. 이동 시간 단축이나 안전성 향상은 측정하지 않았다.' },
];
export const exampleCases = {
  school: { title: '학교 수업', description: '길찾기 과제의 초안과 교수 피드백으로 개선 과정을 정리해요. 빠진 개인 역할은 질문으로 확인해요.', context: exampleContext, sources: exampleSources },
  personal: { title: '개인 프로젝트', description: '독서 앱의 중복 저장 오류를 고친 과정과 테스트 범위를 포트폴리오로 만들어요.', context: { title: '독서 기록 앱 중복 저장 문제 해결', type: '개인 프로젝트', url: '' } as Context, sources: personalSources },
  hackathon: { title: '해커톤', description: '접근성 안내 웹에서 내가 만든 필터와 오류 안내를 팀 전체 성과와 나누어 정리해요.', context: { title: '행사장 접근성 안내 웹', type: '해커톤', url: '' } as Context, sources: hackathonSources },
};
