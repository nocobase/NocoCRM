import fileUi from '../extensions/nocobase-file-component-ui/locales/vi-VN.js';
import type { AppResource } from './en-US.js';
import { crmViVN } from './crm/vi-VN.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsViVN from './settings/vi-VN.js';
import databaseExplorer from './database-explorer/vi-VN.js';

// The pages in vi-VN: the template's copy (./system/) and the CRM's own
// (./crm/vi-VN.ts), with the same keys as ./en-US.ts. The template ships no
// vi-VN, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const viVN: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Mật khẩu của bạn đã được đặt lại. Hãy đăng nhập bằng mật khẩu mới.',
  'auth.requestNewResetLink': 'Yêu cầu liên kết đặt lại mới',
  'network.offline': 'Bạn đang ngoại tuyến. Hãy kiểm tra kết nối mạng.',
  'network.unstable':
    'Kết nối mạng không ổn định nên các trang tạm thời chưa thể tự động cập nhật. Đang kết nối lại…',
  'network.retry': 'Thử lại ngay',
  'network.showMore': 'Hiển thị toàn bộ thông báo',
  'network.showLess': 'Thu gọn',
  'navigation.contentFailed': 'Không thể tải mục điều hướng này.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Đang chờ bắt đầu',
    running: 'Đang chạy',
    completed: 'Đã hoàn tất',
    failed: 'Thất bại',
    canceled: 'Đã hủy',
    count: '{{processed}} / {{total}}',
    processed: 'Đã xử lý {{processed}}',
    background: 'Tác vụ vẫn chạy nếu bạn rời trang này.',
  },
  pendingFeedback: {
    working: 'Đang xử lý…',
    longWait:
      'Việc này mất nhiều thời gian hơn bình thường. Bạn có thể tiếp tục chờ.',
  },
  listFeedback: {
    loading: 'Đang tải',
    empty: 'Chưa có dữ liệu',
    noResults: 'Không có kết quả',
    forbidden: 'Không có quyền truy cập',
    unauthenticated: 'Phiên đã hết hạn',
    failed: 'Không thể tải danh sách',
    refreshFailed: 'Làm mới thất bại; đang hiển thị dữ liệu cũ',
    retry: 'Thử lại',
    retrying: 'Đang thử lại…',
    clear: 'Xóa bộ lọc',
    signIn: 'Đăng nhập',
  },
  formFeedback: {
    required: 'Hãy điền trường này.',
    invalidValue: 'Hãy kiểm tra giá trị này.',
    field: 'Giá trị này đã bị từ chối. Hãy kiểm tra và thử lại.',
    invalid: 'Hãy kiểm tra các trường được đánh dấu rồi thử lại.',
    failed: 'Không thể lưu. Nội dung bạn nhập vẫn được giữ lại. Hãy thử lại.',
    network:
      'Không thể kết nối. Hãy kiểm tra kết nối rồi thử lại. Nội dung bạn nhập vẫn được giữ lại.',
    denied:
      'Với quyền truy cập hiện tại, bạn không thể gửi biểu mẫu này. Nội dung bạn nhập vẫn được giữ lại.',
  },
  'deviceApproval.title': 'Cấp quyền cho thiết bị',
  'deviceApproval.description':
    'Một dòng lệnh hoặc thiết bị khác đang yêu cầu đăng nhập bằng tài khoản của bạn. Chỉ chấp thuận nếu chính bạn đã bắt đầu đăng nhập.',
  'deviceApproval.enterCode': 'Nhập mã hiển thị trên thiết bị của bạn.',
  'deviceApproval.codeLabel': 'Mã',
  'deviceApproval.continue': 'Tiếp tục',
  'deviceApproval.checking': 'Đang kiểm tra mã…',
  'deviceApproval.confirm':
    'Kiểm tra xem mã này có khớp với mã hiển thị trên thiết bị của bạn không.',
  'deviceApproval.client': 'Yêu cầu bởi {{client}}',
  'deviceApproval.approve': 'Chấp thuận',
  'deviceApproval.approving': 'Đang chấp thuận…',
  'deviceApproval.deny': 'Từ chối',
  'deviceApproval.denying': 'Đang từ chối…',
  'deviceApproval.approved':
    'Đã chấp thuận thiết bị. Quay lại terminal để tiếp tục; bạn có thể đóng trang này.',
  'deviceApproval.denied':
    'Đã từ chối yêu cầu. Thiết bị chưa được đăng nhập; bạn có thể đóng trang này.',
  'deviceApproval.expired':
    'Mã này đã hết hạn. Hãy bắt đầu đăng nhập lại trên thiết bị của bạn.',
  'deviceApproval.invalid':
    'Mã này không hợp lệ. Hãy đối chiếu với thiết bị của bạn và thử lại.',
  'deviceApproval.notYours': 'Mã này đang được một tài khoản khác chấp thuận.',
  'deviceApproval.error': 'Đã xảy ra lỗi. Hãy thử lại.',
  'deviceApproval.retry': 'Thử lại',
  'deviceApproval.otherCode': 'Nhập mã khác',
  'auth.welcome': 'Chào mừng trở lại',
  'auth.loginDescription':
    'Đăng nhập bằng tên người dùng hoặc email và mật khẩu.',
  'auth.registerTitle': 'Tạo tài khoản',
  'auth.registerDescription': 'Tạo tài khoản để bắt đầu.',
  'auth.registrationAccepted': 'Đã gửi yêu cầu đăng ký',
  'auth.registrationGuidance':
    'Hãy thử đăng nhập bằng tên người dùng và mật khẩu bạn đã gửi. Nếu email này đã có tài khoản, thông tin mới sẽ không có hiệu lực. Hãy đăng nhập bằng tài khoản ban đầu hoặc khôi phục mật khẩu. Làm theo mọi hướng dẫn xác minh của ứng dụng trước khi đăng nhập.',
  'auth.forgotTitle': 'Quên mật khẩu',
  'auth.forgotDescription':
    'Nhập email của bạn, chúng tôi sẽ gửi liên kết đặt lại nếu tài khoản tồn tại.',
  'auth.passwordResetUnavailable':
    'Tính năng tự đặt lại mật khẩu chưa được bật. Hãy liên hệ quản trị viên để đặt lại mật khẩu.',
  'auth.capabilityLoadFailed': 'Không thể kiểm tra tính năng đặt lại mật khẩu.',
  'auth.retry': 'Thử lại',
  'auth.loading': 'Đang tải',
  'auth.resetDescription': 'Chọn mật khẩu mới cho tài khoản của bạn.',
  'auth.resetTitle': 'Đặt lại mật khẩu',
  'auth.identifier': 'Tên người dùng hoặc email',
  'auth.password': 'Mật khẩu',
  'auth.signIn': 'Đăng nhập',
  'auth.signingIn': 'Đang đăng nhập…',
  'auth.hidePassword': 'Ẩn mật khẩu',
  'auth.showPassword': 'Hiện mật khẩu',
  'auth.forgotLink': 'Quên mật khẩu?',
  'auth.noAccount': 'Chưa có tài khoản?',
  'auth.signUp': 'Đăng ký',
  'auth.createAccount': 'Tạo tài khoản',
  'auth.creatingAccount': 'Đang tạo tài khoản…',
  'auth.name': 'Họ tên',
  'auth.username': 'Tên người dùng',
  'auth.email': 'Email',
  'auth.confirmPassword': 'Xác nhận mật khẩu',
  'auth.existingAccount': 'Đã có tài khoản?',
  'auth.passwordMismatch': 'Mật khẩu không khớp.',
  'auth.resetting': 'Đang đặt lại…',
  'auth.newPassword': 'Mật khẩu mới',
  'auth.confirmNewPassword': 'Xác nhận mật khẩu mới',
  'auth.invalidResetLink':
    'Liên kết đặt lại mật khẩu này không hợp lệ hoặc đã hết hạn.',
  'auth.backToSignIn': 'Quay lại đăng nhập',
  'auth.sendResetLink': 'Gửi liên kết đặt lại',
  'auth.sending': 'Đang gửi…',
  'auth.resetSent': 'Nếu tài khoản tồn tại, liên kết đặt lại đã được gửi.',
  'auth.rememberPassword': 'Bạn đã nhớ mật khẩu?',
  'auth.methods': 'Phương thức đăng nhập',
  'auth.or': 'Hoặc tiếp tục với',
  'auth.continueWith': 'Tiếp tục với {provider}',
  'auth.about': 'Giới thiệu ứng dụng',
  'auth.platform': 'Nền tảng ứng dụng AI-native',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Trao cho AI một framework frontend linh hoạt để định hình từng trải nghiệm, trong khi NocoBase bảo vệ dữ liệu, quyền hạn và quản trị bên dưới.',
  'auth.frontend': 'Frontend AI-native',
  'auth.frontendDescription':
    'Tự do tạo giao diện trên một framework linh hoạt.',
  'auth.foundation': 'Nền tảng NocoBase',
  'auth.foundationDescription':
    'Dữ liệu, kiểm soát truy cập và quản trị đáng tin cậy.',
  'auth.extensible': 'Dễ mở rộng',
  'auth.extensibleDescription':
    'Tùy chỉnh bằng cấu hình, điểm mở rộng, plugin hoặc tiếp quản từng phần mã nguồn.',
  'auth.marketingFooter': 'Tự do ở trên. Vững chắc bên dưới.',
  'status.loading': 'Đang tải',
  'status.loadingPage': 'Đang tải trang',
  'status.denied': 'Truy cập bị từ chối',
  'status.pageFailed': 'Không thể tải trang',
  'status.retry': 'Thử lại',
  'status.refreshing': 'Đang làm mới',
  'status.reloadPage': 'Tải lại trang',
  'status.retryFailedDescription':
    'Vẫn không tải được. Tải lại toàn bộ trang có thể giúp ích; các thay đổi chưa lưu trên trang này có thể bị mất.',
  'navigation.brandHome': 'Trang chủ NocoCRM',
  'routeOverlay.close': 'Đóng',
  'routeOverlay.discardTitle': 'Bỏ các thay đổi?',
  'routeOverlay.discardDescription': 'Các thay đổi chưa được lưu và sẽ bị mất.',
  'routeOverlay.keepEditing': 'Tiếp tục chỉnh sửa',
  'routeOverlay.discard': 'Bỏ',
  'status.deniedDescription': 'Bạn không có quyền truy cập {{label}}.',
  'status.deniedPage': 'Bạn không có quyền truy cập trang này.',
  'status.routeFailedDescription':
    'Không thể tải route {{label}} từ {{packageName}}.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Dựa trên mẫu {{name}} v{{version}}',
  },
  appearance: {
    saveFailed: 'Không thể lưu tùy chọn của bạn. Vui lòng thử lại.',
    title: 'Hiển thị',
    mode: 'Chế độ màu',
    preset: 'Giao diện',
    light: 'Sáng',
    dark: 'Tối',
    system: 'Theo hệ thống',
    themes: {
      default: 'Rộng rãi',
      compact: 'Gọn',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Đóng',
    done: 'Xong',
    save: 'Lưu',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    language: 'Ngôn ngữ',
  },
  notices: {
    serverLocaleFallback:
      'Máy chủ không hỗ trợ ngôn ngữ này, nên thông báo của máy chủ sẽ dùng tiếng Anh.',
    languageChangeFailed:
      'Không thể hoàn tất việc đổi ngôn ngữ. Vui lòng thử lại.',
  },
  account: {
    signOutFailed: 'Không thể đăng xuất. Vui lòng thử lại.',
    openMenu: 'Mở menu tài khoản',
    fallback: 'Tài khoản',
    signOut: 'Đăng xuất',
    signingOut: 'Đang đăng xuất…',
  },
  listToolbar: {
    filters: 'Bộ lọc',
    filtersApplied: 'Bộ lọc (đang áp dụng {{count}})',
    removeFilter: 'Bỏ bộ lọc {{name}}',
    clear: 'Xóa bộ lọc',
    keyword: 'Từ khóa',
    noMatches: 'Không có kết quả khớp',
    searchPeople: 'Tìm người',
  },
  navigation: {
    home: 'Tổng quan',
    resources: 'Tài nguyên',
    open: 'Mở thanh điều hướng',
    close: 'Đóng thanh điều hướng',
    expand: 'Mở rộng thanh điều hướng',
    collapse: 'Thu gọn thanh điều hướng',
    toggle: 'Mở rộng hoặc thu gọn thanh điều hướng',
    label: 'Điều hướng ứng dụng',
    description: 'Đi đến một trang của ứng dụng này.',
    breadcrumb: 'Đường dẫn',
    breadcrumbMore: 'Hiện các cấp ở giữa',
    back: 'Quay lại',
    backTo: 'Quay lại {{label}}',
    moreActions: 'Thao tác khác',
  },
  dataTable: {
    noResults: 'Không có kết quả.',
    sortAscending: 'Tăng dần',
    sortDescending: 'Giảm dần',
    sort: 'Sắp xếp',
    sortBy: 'Sắp xếp theo',
    filters: 'Bộ lọc',
    filtersApplied: 'Bộ lọc ({{count}})',
    selectPage: 'Chọn tất cả trên trang này',
    hideColumn: 'Ẩn',
    view: 'Hiển thị',
    toggleColumns: 'Ẩn/hiện cột',
    selectedCount: 'Đã chọn {{selected}} trên {{total}} hàng.',
    rowsPerPage: 'Số hàng mỗi trang',
    pageOf: 'Trang {{page}} / {{pageCount}}',
    firstPage: 'Đến trang đầu',
    previousPage: 'Đến trang trước',
    nextPage: 'Đến trang sau',
    lastPage: 'Đến trang cuối',
  },
  datePicker: {
    placeholder: 'Chọn ngày',
    rangePlaceholder: 'Chọn khoảng ngày',
    clear: 'Xóa',
  },
  flowDiagram: {
    controls: 'Điều khiển sơ đồ',
    fitView: 'Vừa khung nhìn',
    fullscreen: 'Toàn màn hình',
    exitFullscreen: 'Thoát toàn màn hình',
    escapeHint: 'Nhấn Esc để thoát',
    leavesTo: 'Dẫn đến',
    arrivesFrom: 'Đến từ',
    otherRoutes: 'Đường khác',
    minimap: 'Tổng quan sơ đồ',
    configure: 'Cấu hình',
    overview: 'Tổng quan sơ đồ',
    actualSize: 'Kích thước thực',
    states: 'Trạng thái',
    transitions: 'Chuyển tiếp',
    configurable: 'Tham số',
    current: 'Hiện tại',
    visited: 'Đã qua',
    initial: 'Ban đầu',
    final: 'Kết thúc',
    state: 'Trạng thái',
    zoomOut: 'Thu nhỏ',
    zoomIn: 'Phóng to',
    fit: 'Vừa khung nhìn',
    empty: 'Không có trạng thái nào để hiển thị.',
    loading: 'Đang sắp xếp sơ đồ…',
    failed: 'Không thể sắp xếp sơ đồ này.',
    nodeHelp: 'Nhấn Enter hoặc Space để chọn một trạng thái.',
    edgeHelp: 'Nhấn Enter hoặc Space để chọn một bước chuyển.',
  },
  loginActivity: {
    heading: 'Từ khách hàng tiềm năng đầu tiên đến hợp đồng được ký.',
    description:
      'Đội ngũ bán hàng AI của bạn theo dõi mọi khách hàng tiềm năng và cơ hội, chuẩn bị mọi cuộc họp và mọi phê duyệt, còn bạn là người quyết định.',
    phases: {
      lead: 'Khách hàng tiềm năng',
      deal: 'Cơ hội',
      won: 'Đã chốt',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'AI theo dõi khách hàng tiềm năng',
      prepAgent: 'AI chuẩn bị công việc',
      dealAgent: 'AI theo dõi cơ hội',
      approvalAgent: 'AI xem xét phê duyệt',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'AI thu thập',
      followUp: 'AI theo dõi',
      pipeline: 'Pipeline',
      prep: 'Chuẩn bị công việc',
      mail: 'Email',
      approval: 'Phê duyệt',
    },
    timeline: 'Dòng thời gian',
    lead: {
      kind: 'Khách hàng tiềm năng',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Điều phối đội xe, 200 xe tải · từ một email',
      grade: 'Hạng A',
    },
    deal: {
      kind: 'Cơ hội',
      title: 'Nền tảng điều phối đội xe (Enterprise)',
      company: 'Northwind Logistics',
      amount: '$48,000',
      owner: 'Sophie Bennett',
      won: 'Thắng',
    },
    leadStatuses: {
      new: 'Mới',
      working: 'Đang xử lý',
      converted: 'Đã chuyển đổi',
    },
    stages: {
      qualification: 'Đánh giá',
      proposal: 'Đề xuất',
      negotiation: 'Đàm phán',
      won: 'Thắng',
    },
    steps: {
      captured: {
        who: 'AI',
        what: 'đã tạo khách hàng tiềm năng từ một email',
      },
      leadFollowUp: {
        who: 'AI theo dõi',
        what: 'hạng A, gọi điện hôm nay lúc 3 giờ chiều',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'đã chuyển đổi khách hàng tiềm năng thành cơ hội',
      },
      prepared: {
        who: 'AI',
        what: 'đã chuẩn bị buổi demo ngày mai trên chính tuyến đường của họ',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'chúng tôi có thể thanh toán 60 ngày sau khi nhận hóa đơn không?',
      },
      dealFollowUp: {
        who: 'AI theo dõi',
        what: 'chuyển sang đàm phán; 60 ngày cần phê duyệt',
      },
      reviewed: {
        who: 'AI xem xét',
        what: 'phê duyệt có điều kiện',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'đã phê duyệt điều khoản 60 ngày',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'hợp đồng đã ký đã được gửi lại',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsViVN,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Cấu hình nghiệp vụ' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription:
      'Quản lý tài khoản, quyền truy cập và các phiên đang hoạt động.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: 'Chuyên gia bán hàng có thể giúp gì cho bạn?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmViVN),
};

export default viVN;
