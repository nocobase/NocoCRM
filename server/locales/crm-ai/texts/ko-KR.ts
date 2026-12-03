import type { AiTexts } from './en-US.js';

// The AI's words in Korean (see en-US.ts).
export const koKR: AiTexts = {
  opportunitySuffix: ' 영업 기회',
  planHeadings: {
    prep: '준비할 내용',
    questions: '질문할 내용',
    email: '이메일 초안',
  },
  stageNames: {
    contact: '초기 접촉',
    qualification: '자격 검증',
    validation: '검증',
    proposal: '제안',
    negotiation: '협상',
    contract: '계약',
    won: '수주',
    lost: '실주',
    paused: '보류',
  },
  topicNames: {
    discount: '할인',
    paymentTerms: '결제 조건',
    contractTerms: '계약 조건',
    commitment: '이행 약속',
    other: '기타',
  },
  statusNames: {
    draft: '초안',
    pending: '승인 대기 중',
    approved: '승인됨',
    rejected: '반려됨',
    withdrawn: '철회됨',
  },
  roleNames: {
    decisionMaker: '의사 결정자',
    champion: '내부 지지자',
    evaluator: '평가자',
    influencer: '영향력 행사자',
    user: '최종 사용자',
    blocker: '반대자',
    other: '기타',
  },
  dealWords: {
    noChange: '변경 없음',
    none: '없음',
    termNeedsApproval:
      '. 승인 기준을 넘어섭니다. 승인되기 전에는 약속하지 마세요.',
    resume: '후속 조치 재개',
    revisit: '재접촉',
  },
  leadWords: {
    nurtureReview: '육성 검토',
    taskNameQuote: '“{{name}}”',
    noChange: '변경 없음',
    none: '없음',
    editionExample: '프로페셔널',
    originalMessage: '원본 메시지',
    comment: '댓글',
  },
  feedbackHeadings: {
    feedback: '상대방 피드백',
    facts: '확인된 사실',
    agreed: '합의 사항',
    next: '다음 단계',
  },
  mergeLabels: {
    callIt: '지칭',
    unsaved: '새로 정리된 리드',
    thisLead: '이 리드',
    otherLead: '다른 리드',
    unsavedSummary:
      '영업 담당자가 붙여 넣은 텍스트에서 AI가 방금 정리한 것으로, 아직 리드로 저장되지 않았으며 작업과 댓글이 없습니다',
    createdOn: '{{month}}월 {{date}}일에 생성된 리드',
    leadSummary:
      '{{created}} 생성, {{updated}} 업데이트; 작업 {{tasks}}개, 댓글 {{comments}}개',
  },
  schedules: {
    leadTarget: '리드 시그널 확인',
    leadTargetDescription:
      '연락하지 않았거나, 연락이 끊겼거나, 육성 검토 시기가 된 리드를 AI가 후속 조치합니다',
    leadTitle: '리드 일일 확인',
    leadDescription:
      '매일 진행 중인 리드를 확인합니다. 연락하지 않은 새 리드, 연락이 끊긴 진행 중인 리드, 검토 시기가 된 육성 중인 리드가 대상입니다(일수는 CRM 설정의 알림을 따릅니다). AI가 각 리드를 한 번씩 후속 조치하며, 결과는 담당자의 “AI 제안”에서 기다립니다.',
    dealTarget: '영업 기회 시그널 확인',
    dealTargetDescription:
      '연락이 끊겼거나, 성사 예정일이 임박했거나 지났거나, 재개 시기가 된 영업 기회를 AI가 후속 조치합니다',
    dealTitle: '영업 기회 일일 확인',
    dealDescription:
      '매일 진행 중인 영업 기회를 확인합니다. 연락이 끊긴 영업 기회, 성사 예정일이 임박했거나 지난 영업 기회, 재개 시기가 된 보류 중인 영업 기회가 대상입니다(일수는 CRM 설정의 알림을 따릅니다). AI가 각 영업 기회를 한 번씩 후속 조치하며, 결과는 담당자의 “AI 제안”에서 기다립니다.',
    fileTarget: '파일 정리',
    fileTargetDescription:
      '어떤 레코드나 댓글에서도 더 이상 사용하지 않는 파일을 삭제합니다',
    fileTitle: '파일 일일 정리',
    fileDescription:
      '매일 파일을 확인합니다. 어떤 레코드의 파일 목록에도 없고 어떤 댓글에도 첨부되지 않은 파일은, 처음 미사용으로 발견된 지 7일이 지나고 업로드된 지 7일이 넘으면 저장된 파일까지 시스템에서 삭제됩니다. 그 사이에 다시 사용된 파일은 유지됩니다.',
    searchTarget: '검색 답변 정리',
    searchTargetDescription:
      '전역 검색에서 AI에게 물은 뒤 아무도 이어서 질문하지 않고 남겨진 대화를 삭제합니다',
    searchTitle: '검색 답변 일일 정리',
    searchDescription:
      '전역 검색에서 AI에게 물은 답변은 검색 대화 상자에만 표시되고 벗어나면 삭제되며, 이어서 질문할 때만 대화로 남습니다. 매일 그중 (창을 닫는 등으로) 남겨진 지 1시간 이상 된 것을 삭제합니다.',
    taskTarget: '작업 준비',
    taskTargetDescription: 'AI가 그날 시간이 지정된 작업을 준비합니다',
    taskTitle: '작업 일일 준비',
    taskDescription:
      '매일 아침, 오늘 아직 남아 있고 시간이 지정되어 있으며 리드, 영업 기회 또는 회사와 관련된 작업을 한 번씩 준비합니다. 목표, 현재 상황, 상대방 사람들, 최근 소식, 질문할 내용, 가져갈 것, 위험 요소, 다룰 내용을 정리합니다. 작업의 담당자와 참여자만 볼 수 있습니다.',
    signalTarget: '회사 시그널',
    signalTargetDescription:
      'AI가 영업 대상 회사에 일어난 일을 웹에서 찾습니다: 투자 유치, 채용, 경영진, 주요 비즈니스 뉴스와 위험',
    signalTitle: '회사 시그널 일일 확인',
    signalDescription:
      '매일 아침 진행 중인 영업 기회가 있거나 관심 등록된 회사를 웹에서 조사합니다. 회사별로 최대 주 1회, 한 번에 최대 20곳입니다. 발견된 시그널은 출처와 함께 회사에 기록되며, 회사 담당자와 진행 중인 영업 기회의 담당자에게 알립니다. 웹 검색이 가능한 모델이 필요합니다.',
  },
  guidance: {
    companyLabel: '회사명',
    profile: `# 회사 프로필
- 회사명: (입력하세요)
- 제품 및 서비스: (무엇을 판매하고 고객의 어떤 문제를 해결하는지 입력하세요)
- 에디션 및 가격: (고객에게 제시할 수 있는 에디션과 가격을 입력하세요. 여기에 적히지 않은 가격은 AI가 제시하지 않습니다)
- 대상 고객: (가장 잘 맞는 업종, 규모, 상황을 입력하세요)
- 일반적인 의사 결정 역할: (예: IT 책임자, 사업 책임자, 구매 및 법무)`,
    followUp: `# 후속 조치와 승인
- 영업 기회를 각 단계로 진행하는 조건은 "영업 기회 후속 조치" 스킬에 있습니다. 근거가 충분하지 않으면 단계를 진행하지 않으며, 다음 단계는 근거를 확보하는 작업입니다.
- {{uncontacted}}일 넘게 연락하지 않은 새 리드: 첫 연락 작업을 만들도록 제안합니다.
- {{stale}}일 넘게 연락(완료된 작업, 댓글 또는 메일)이 없는 리드나 영업 기회: 다음 대화 일정을 잡도록 제안합니다.
- 영업 기회가 아직 진행 중인데 성사 예정일이 {{closing}}일 이내인 경우: 진행 상황을 확인하거나 날짜를 옮기도록 제안합니다.
- 고객이 승인 기준을 넘어서는 조건을 요구하면("영업 기회 후속 조치" 및 "승인 검토" 스킬 참고) 승인 제출을 제안하고, 승인되기 전에는 고객에게 아무것도 약속하지 않습니다.
- 작업 제목: 할 일만 쓰고 회사명은 넣지 않습니다(작업은 레코드에 연결되어 그 옆에 표시됩니다). 예: "솔루션 데모".
- 논의한 내용은 댓글로, 작업의 결과는 작업 완료 시에 작성합니다: 고객이 직접 한 말의 요점과 확인된 사실을 적고, 추론은 따로 표시하며, 마지막에 다음 단계와 그 담당자를 적습니다.`,
    boundaries: `# 기록의 경계
- 예산, 의사 결정자, 경쟁사, 프로젝트 진행 상황을 추측하지 마세요. 추론은 반드시 "가정"으로 표시하고 그 근거를 밝힙니다.
- 회사 프로필에 없는 가격을 제시하지 말고, 아직 없는 기능이나 출시 일정을 약속하지 마세요.
- 영업 기회 이름: 고객이 원하는 제품 또는 서비스를 쓰고, 에디션이 있으면 함께 씁니다. 금액은 회사 프로필의 가격을 따르며, 가격이 없으면 비워 둡니다.
- 모든 생성, 수정, 삭제, 리드 전환, 승인 작업은 사용자의 확인을 기다립니다.`,
  },
};
