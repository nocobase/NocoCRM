import fileUi from '../extensions/nocobase-file-component-ui/locales/ko-KR.js';
import type { AppResource } from './en-US.js';
import { crmKoKR } from './crm/ko-KR.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsKoKR from './settings/ko-KR.js';
import databaseExplorer from './database-explorer/ko-KR.js';

// The pages in ko-KR: the template's copy (./system/) and the CRM's own
// (./crm/ko-KR.ts), with the same keys as ./en-US.ts. The template ships no
// ko-KR, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const koKR: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    '비밀번호가 재설정되었습니다. 새 비밀번호로 로그인하세요.',
  'auth.requestNewResetLink': '새 재설정 링크 요청',
  'network.offline': '오프라인 상태입니다. 네트워크 연결을 확인하세요.',
  'network.unstable':
    '네트워크 연결이 불안정하여 지금은 페이지가 자동으로 업데이트되지 않습니다. 다시 연결하는 중…',
  'network.retry': '지금 다시 시도',
  'network.showMore': '전체 알림 표시',
  'network.showLess': '간단히 보기',
  'navigation.contentFailed': '이 탐색 메뉴를 불러올 수 없습니다.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: '시작 대기 중',
    running: '진행 중',
    completed: '완료됨',
    failed: '실패',
    canceled: '취소됨',
    count: '{{total}}개 중 {{processed}}개',
    processed: '{{processed}}개 처리됨',
    background: '이 페이지를 떠나도 계속 실행됩니다.',
  },
  pendingFeedback: {
    working: '처리 중…',
    longWait: '평소보다 오래 걸리고 있습니다. 계속 기다리셔도 됩니다.',
  },
  listFeedback: {
    loading: '불러오는 중',
    empty: '아직 데이터가 없습니다',
    noResults: '결과 없음',
    forbidden: '접근 권한 없음',
    unauthenticated: '세션이 만료되었습니다',
    failed: '목록을 불러오지 못했습니다',
    refreshFailed: '새로 고치지 못해 이전 데이터를 표시합니다',
    retry: '다시 시도',
    retrying: '다시 시도하는 중…',
    clear: '필터 지우기',
    signIn: '로그인',
  },
  formFeedback: {
    required: '이 항목을 입력하세요.',
    invalidValue: '이 값을 확인하세요.',
    field: '이 값이 거부되었습니다. 확인한 후 다시 시도하세요.',
    invalid: '표시된 항목을 확인한 후 다시 시도하세요.',
    failed:
      '저장하지 못했습니다. 입력한 내용은 유지되었습니다. 다시 시도하세요.',
    network:
      '연결할 수 없습니다. 연결을 확인한 후 다시 시도하세요. 입력한 내용은 유지되었습니다.',
    denied:
      '현재 권한으로는 이 양식을 제출할 수 없습니다. 입력한 내용은 유지되었습니다.',
  },
  'deviceApproval.title': '기기 인증',
  'deviceApproval.description':
    '명령줄이나 다른 기기에서 내 계정으로 로그인하려고 합니다. 직접 로그인을 시작한 경우에만 승인하세요.',
  'deviceApproval.enterCode': '기기에 표시된 코드를 입력하세요.',
  'deviceApproval.codeLabel': '코드',
  'deviceApproval.continue': '계속',
  'deviceApproval.checking': '코드를 확인하는 중…',
  'deviceApproval.confirm':
    '이 코드가 기기에 표시된 코드와 일치하는지 확인하세요.',
  'deviceApproval.client': '{{client}}에서 요청함',
  'deviceApproval.approve': '승인',
  'deviceApproval.approving': '승인하는 중…',
  'deviceApproval.deny': '거부',
  'deviceApproval.denying': '거부하는 중…',
  'deviceApproval.approved':
    '기기가 승인되었습니다. 터미널로 돌아가 계속하세요. 이 페이지는 닫아도 됩니다.',
  'deviceApproval.denied':
    '요청이 거부되었습니다. 기기는 로그인되지 않았습니다. 이 페이지는 닫아도 됩니다.',
  'deviceApproval.expired':
    '이 코드는 만료되었습니다. 기기에서 로그인을 다시 시작하세요.',
  'deviceApproval.invalid':
    '유효하지 않은 코드입니다. 기기에 표시된 코드와 비교한 후 다시 시도하세요.',
  'deviceApproval.notYours': '이 코드는 이미 다른 계정에서 승인 중입니다.',
  'deviceApproval.error': '문제가 발생했습니다. 다시 시도하세요.',
  'deviceApproval.retry': '다시 시도',
  'deviceApproval.otherCode': '다른 코드 입력',
  'auth.welcome': '다시 오신 것을 환영합니다',
  'auth.loginDescription': '사용자 이름 또는 이메일과 비밀번호로 로그인하세요.',
  'auth.registerTitle': '계정 만들기',
  'auth.registerDescription': '시작하려면 계정을 만드세요.',
  'auth.registrationAccepted': '가입 요청을 보냈습니다',
  'auth.registrationGuidance':
    '보낸 사용자 이름과 비밀번호로 로그인해 보세요. 이 이메일로 이미 계정이 있다면 새 정보는 적용되지 않습니다. 기존 계정으로 로그인하거나 비밀번호를 재설정하세요. 로그인하기 전에 애플리케이션이 안내하는 인증 절차를 따르세요.',
  'auth.forgotTitle': '비밀번호 찾기',
  'auth.forgotDescription':
    '이메일을 입력하면 계정이 있는 경우 재설정 링크를 보내 드립니다.',
  'auth.passwordResetUnavailable':
    '셀프 서비스 비밀번호 재설정이 활성화되어 있지 않습니다. 비밀번호를 재설정하려면 관리자에게 문의하세요.',
  'auth.capabilityLoadFailed':
    '비밀번호 재설정 사용 가능 여부를 확인할 수 없습니다.',
  'auth.retry': '다시 시도',
  'auth.loading': '불러오는 중',
  'auth.resetDescription': '계정의 새 비밀번호를 정하세요.',
  'auth.resetTitle': '비밀번호 재설정',
  'auth.identifier': '사용자 이름 또는 이메일',
  'auth.password': '비밀번호',
  'auth.signIn': '로그인',
  'auth.signingIn': '로그인하는 중…',
  'auth.hidePassword': '비밀번호 숨기기',
  'auth.showPassword': '비밀번호 표시',
  'auth.forgotLink': '비밀번호를 잊으셨나요?',
  'auth.noAccount': '계정이 없으신가요?',
  'auth.signUp': '가입하기',
  'auth.createAccount': '계정 만들기',
  'auth.creatingAccount': '계정을 만드는 중…',
  'auth.name': '이름',
  'auth.username': '사용자 이름',
  'auth.email': '이메일',
  'auth.confirmPassword': '비밀번호 확인',
  'auth.existingAccount': '이미 계정이 있으신가요?',
  'auth.passwordMismatch': '비밀번호가 일치하지 않습니다.',
  'auth.resetting': '재설정하는 중…',
  'auth.newPassword': '새 비밀번호',
  'auth.confirmNewPassword': '새 비밀번호 확인',
  'auth.invalidResetLink':
    '이 비밀번호 재설정 링크는 유효하지 않거나 만료되었습니다.',
  'auth.backToSignIn': '로그인으로 돌아가기',
  'auth.sendResetLink': '재설정 링크 보내기',
  'auth.sending': '보내는 중…',
  'auth.resetSent': '계정이 있는 경우 재설정 링크를 보냈습니다.',
  'auth.rememberPassword': '비밀번호가 기억나셨나요?',
  'auth.methods': '로그인 방법',
  'auth.or': '또는 다음으로 계속',
  'auth.continueWith': '{provider}(으)로 계속',
  'auth.about': '이 애플리케이션 정보',
  'auth.platform': 'AI 네이티브 애플리케이션 플랫폼',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'AI에게 유연한 프론트엔드 프레임워크를 제공해 모든 경험을 자유롭게 만들게 하고, 그 아래의 데이터, 권한, 거버넌스는 NocoBase가 지킵니다.',
  'auth.frontend': 'AI 네이티브 프론트엔드',
  'auth.frontendDescription':
    '유연한 프레임워크 위에서 자유롭게 인터페이스를 구성합니다.',
  'auth.foundation': 'NocoBase 기반',
  'auth.foundationDescription': '신뢰할 수 있는 데이터, 접근 제어, 거버넌스.',
  'auth.extensible': '확장 가능',
  'auth.extensibleDescription':
    '설정, 확장 지점, 플러그인, 필요한 소스만 가져오는 방식으로 원하는 만큼 맞춤 설정할 수 있습니다.',
  'auth.marketingFooter': '위에서는 자유롭게, 아래에서는 든든하게.',
  'status.loading': '불러오는 중',
  'status.loadingPage': '페이지를 불러오는 중',
  'status.denied': '접근 거부됨',
  'status.pageFailed': '페이지를 불러올 수 없습니다',
  'status.retry': '다시 시도',
  'status.refreshing': '새로 고치는 중',
  'status.reloadPage': '페이지 새로 고침',
  'status.retryFailedDescription':
    '여전히 불러올 수 없습니다. 페이지 전체를 새로 고치면 해결될 수 있지만, 이 페이지에서 저장하지 않은 변경 사항이 사라질 수 있습니다.',
  'navigation.brandHome': 'NocoCRM 홈',
  'routeOverlay.close': '닫기',
  'routeOverlay.discardTitle': '변경 사항을 취소할까요?',
  'routeOverlay.discardDescription':
    '변경 사항이 저장되지 않았으며 사라집니다.',
  'routeOverlay.keepEditing': '계속 편집',
  'routeOverlay.discard': '취소하기',
  'status.deniedDescription': '{{label}}에 접근할 권한이 없습니다.',
  'status.deniedPage': '이 페이지에 접근할 권한이 없습니다.',
  'status.routeFailedDescription':
    '{{packageName}}의 경로 {{label}}을(를) 불러올 수 없습니다.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: '{{name}} 템플릿 v{{version}} 기반',
  },
  appearance: {
    saveFailed: '기본 설정을 저장할 수 없습니다. 다시 시도하세요.',
    title: '화면 모양',
    mode: '색상 모드',
    preset: '테마',
    light: '라이트',
    dark: '다크',
    system: '시스템',
    themes: {
      default: '여유롭게',
      compact: '촘촘하게',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: '닫기',
    done: '완료',
    save: '저장',
    cancel: '취소',
    confirm: '확인',
    language: '언어',
  },
  notices: {
    serverLocaleFallback:
      '서버가 이 언어를 지원하지 않아 서버 메시지는 영어로 표시됩니다.',
    languageChangeFailed: '언어를 변경할 수 없습니다. 다시 시도하세요.',
  },
  account: {
    signOutFailed: '로그아웃할 수 없습니다. 다시 시도하세요.',
    openMenu: '계정 메뉴 열기',
    fallback: '계정',
    signOut: '로그아웃',
    signingOut: '로그아웃하는 중…',
  },
  listToolbar: {
    filters: '필터',
    filtersApplied: '필터({{count}}개 적용됨)',
    removeFilter: '{{name}} 필터 제거',
    clear: '필터 지우기',
    keyword: '키워드',
    noMatches: '일치하는 항목 없음',
    searchPeople: '사람 검색',
  },
  navigation: {
    home: '개요',
    resources: '리소스',
    open: '탐색 메뉴 열기',
    close: '탐색 메뉴 닫기',
    expand: '탐색 메뉴 펼치기',
    collapse: '탐색 메뉴 접기',
    toggle: '탐색 메뉴 펼치기 또는 접기',
    label: '애플리케이션 탐색',
    description: '이 애플리케이션의 페이지로 이동합니다.',
    breadcrumb: '이동 경로',
    breadcrumbMore: '중간 단계 표시',
    back: '뒤로',
    backTo: '{{label}}(으)로 돌아가기',
    moreActions: '더 많은 작업',
  },
  dataTable: {
    noResults: '결과가 없습니다.',
    sortAscending: '오름차순',
    sortDescending: '내림차순',
    sort: '정렬',
    sortBy: '정렬 기준',
    filters: '필터',
    filtersApplied: '필터 ({{count}})',
    selectPage: '이 페이지 모두 선택',
    hideColumn: '숨기기',
    view: '보기',
    toggleColumns: '열 표시 전환',
    selectedCount: '{{total}}개 행 중 {{selected}}개 선택됨.',
    rowsPerPage: '페이지당 행 수',
    pageOf: '{{page}} / {{pageCount}} 페이지',
    firstPage: '첫 페이지로 이동',
    previousPage: '이전 페이지로 이동',
    nextPage: '다음 페이지로 이동',
    lastPage: '마지막 페이지로 이동',
  },
  datePicker: {
    placeholder: '날짜 선택',
    rangePlaceholder: '날짜 범위 선택',
    clear: '지우기',
  },
  flowDiagram: {
    controls: '다이어그램 컨트롤',
    fitView: '화면에 맞추기',
    fullscreen: '전체 화면',
    exitFullscreen: '전체 화면 종료',
    escapeHint: 'Esc 키를 눌러 종료',
    leavesTo: '다음으로 이동',
    arrivesFrom: '이전 상태',
    otherRoutes: '다른 경로',
    minimap: '다이어그램 개요',
    configure: '설정',
    overview: '다이어그램 개요',
    actualSize: '실제 크기',
    states: '상태',
    transitions: '전환',
    configurable: '매개변수',
    current: '현재',
    visited: '거쳐 감',
    initial: '시작',
    final: '최종',
    state: '상태',
    zoomOut: '축소',
    zoomIn: '확대',
    fit: '화면에 맞추기',
    empty: '표시할 상태가 없습니다.',
    loading: '다이어그램을 배치하는 중…',
    failed: '이 다이어그램을 배치할 수 없습니다.',
    nodeHelp: 'Enter 또는 Space 키를 눌러 상태를 선택하세요.',
    edgeHelp: 'Enter 또는 Space 키를 눌러 전환을 선택하세요.',
  },
  loginActivity: {
    heading: '첫 리드부터 계약 체결까지.',
    description:
      'AI 영업팀이 모든 리드와 영업 기회를 후속 조치하고, 모든 회의와 승인을 준비하며, 결정은 내가 내립니다.',
    phases: {
      lead: '리드',
      deal: '영업 기회',
      won: '성사',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'AI 리드 후속 조치',
      prepAgent: 'AI 작업 준비',
      dealAgent: 'AI 영업 기회 후속 조치',
      approvalAgent: 'AI 승인 검토',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'AI 캡처',
      followUp: 'AI 후속 조치',
      pipeline: '파이프라인',
      prep: '작업 준비',
      mail: '메일',
      approval: '승인',
    },
    timeline: '타임라인',
    lead: {
      kind: '리드',
      title: 'Emma Walsh / Northwind Logistics',
      need: '차량 배차, 트럭 200대 · 이메일에서',
      grade: 'A등급',
    },
    deal: {
      kind: '영업 기회',
      title: '차량 배차 플랫폼 (Enterprise)',
      company: 'Northwind Logistics',
      amount: '$48,000',
      owner: 'Sophie Bennett',
      won: '수주',
    },
    leadStatuses: {
      new: '신규',
      working: '진행 중',
      converted: '전환됨',
    },
    stages: {
      qualification: '자격 검증',
      proposal: '제안',
      negotiation: '협상',
      won: '수주',
    },
    steps: {
      captured: {
        who: 'AI',
        what: '이메일에서 리드를 정리했습니다',
      },
      leadFollowUp: {
        who: 'AI 후속 조치',
        what: 'A등급, 오늘 오후 3시에 전화',
      },
      converted: {
        who: 'Sophie Bennett',
        what: '리드를 영업 기회로 전환했습니다',
      },
      prepared: {
        who: 'AI',
        what: '고객의 실제 운행 경로로 내일 데모를 준비했습니다',
      },
      replied: {
        who: 'Emma Walsh',
        what: '청구서 발행 후 60일 뒤에 결제해도 될까요?',
      },
      dealFollowUp: {
        who: 'AI 후속 조치',
        what: '협상 단계로 진행, 60일 조건은 승인 필요',
      },
      reviewed: {
        who: 'AI 검토',
        what: '조건부 승인',
      },
      approved: {
        who: 'Daniel Brooks',
        what: '60일 결제 조건을 승인했습니다',
      },
      won: {
        who: 'Sophie Bennett',
        what: '서명된 계약서가 돌아왔습니다',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsKoKR,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: '비즈니스 구성' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: '계정, 접근 권한, 활성 세션을 관리합니다.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: '영업 전문가가 무엇을 도와드릴까요?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmKoKR),
};

export default koKR;
