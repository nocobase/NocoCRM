import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: '제출 기록 정리',
      description: '중복 제출을 막는 데 쓰이는 만료된 제출 기록을 삭제합니다.',
    },
    leadSignals: {
      title: '일일 리드 확인',
      description:
        '연락하지 않았거나 정체되었거나 육성 검토 시기가 된 리드를 AI가 후속 조치합니다. 제안은 담당자가 결정합니다.',
    },
    leadPoolRecall: {
      title: '일일 리드 풀 회수',
      description:
        '정체된 리드를 리드 풀로 회수하고 전날 담당자에게 알립니다. 비즈니스 설정에서 켠 경우에만 실행됩니다.',
    },
    dealSignals: {
      title: '일일 영업 기회 확인',
      description:
        '정체되었거나 예상 마감일이 가깝거나 지났거나 재개할 때가 된 영업 기회를 AI가 후속 조치합니다. 제안은 담당자가 결정합니다.',
    },
    fileSweep: {
      title: '일일 첨부 파일 정리',
      description:
        '7일 동안 어떤 기록이나 댓글에서도 사용하지 않은 첨부 파일을 삭제합니다.',
    },
    searchAnswerSweep: {
      title: '일일 검색 답변 정리',
      description:
        '전역 검색에서 질문한 뒤 이어가지 않은 AI 답변을 삭제합니다.',
    },
    taskPreparation: {
      title: '일일 작업 준비',
      description:
        '리드, 영업 기회 또는 회사와 연결된 당일의 시간 지정 작업을 AI가 준비합니다. 결과는 담당자와 참여자만 볼 수 있습니다.',
    },
    companySignals: {
      title: '일일 회사 시그널 확인',
      description:
        '진행 중인 영업 기회가 있거나 관심 등록된 회사의 소식을 AI가 웹에서 찾습니다. 회사마다 주 1회까지입니다. 웹 검색이 가능한 모델이 필요합니다.',
    },
  },
};

export default locale;
