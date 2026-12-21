import type { LocaleResource } from '@nocobase/i18n';
import type settingsEnUS from '../system/settings-en-US.js';

// The template's Settings copy (client/locales/system/settings-en-US.ts): the
// prepared Users and Roles pages and the permission editor, in vi-VN.
const settings: LocaleResource<typeof settingsEnUS> = {
  listChanged: 'Danh sách đã thay đổi. Hãy thử lại.',
  setup: {
    title: 'Điều kiện tiên quyết của tính năng',
    checking: 'Đang kiểm tra cấu hình hiện tại…',
    checkAgain: 'Kiểm tra lại',
    ready: 'Các điều kiện đã kiểm tra đều sẵn sàng.',
    missing: 'Hãy xem lại các mục cấu hình bên dưới.',
    manageMembers: 'Quản lý thành viên',
    manageMembersFor: 'Quản lý thành viên của {{role}}',
    unavailable: 'Hiện không thể kiểm tra. Hãy thử lại.',
    signIn: 'Phiên của bạn đã hết hạn. Hãy đăng nhập lại để kiểm tra cấu hình.',
    forbidden:
      'Bạn không có quyền kiểm tra cấu hình này. Hãy liên hệ quản trị viên.',
    invalid:
      'Không thể xác minh điều kiện này. Hãy nhờ người duy trì ứng dụng kiểm tra cấu hình.',
  },
  permissionManagement: 'Quản lý quyền',
  defaultAccess: { title: 'Phạm vi dữ liệu mặc định' },
  identityConflict: 'Email hoặc tên người dùng này đã được sử dụng.',
  signInAgain: 'Đăng nhập lại',
  title: 'Cài đặt hệ thống',
  back: 'Quay lại',
  navigation: 'Điều hướng cài đặt',
  open: 'Mở cài đặt hệ thống',
  leave: 'Thoát cài đặt hệ thống',
  search: 'Tìm kiếm cài đặt',
  clearSearch: 'Xóa tìm kiếm',
  noMatches: 'Không có cài đặt phù hợp',
  personal: {
    title: 'Cài đặt cá nhân',
    navigation: 'Điều hướng cài đặt cá nhân',
    empty: 'Chưa có cài đặt cá nhân nào.',
    appearance: {
      title: 'Tùy chọn',
      description:
        'Giống các lựa chọn Ngôn ngữ và Giao diện trong menu tài khoản; chỉ áp dụng cho bạn trên trình duyệt này.',
      pageDescription:
        'Chọn ngôn ngữ giao diện, bảng màu và chủ đề của riêng bạn. Thay đổi chỉ áp dụng cho tài khoản của bạn.',
      languageSection: 'Ngôn ngữ',
      language: 'Ngôn ngữ giao diện',
      appearanceSection: 'Bảng màu và chủ đề',
      preset: 'Chủ đề',
    },
  },
  home: { empty: 'Chưa có cài đặt nào dành cho bạn.' },
  permissionManagementDescription:
    'Đặt những gì mỗi vai trò có thể mở, thực hiện và dữ liệu có thể xem.',
  roles: 'Vai trò và quyền',
  newRole: 'Vai trò mới',
  editRole: 'Sửa vai trò',
  users: 'Người dùng',
  newUser: 'Người dùng mới',
  name: 'Tên',
  enabled: 'Đã bật',
  disabled: 'Đã tắt',
  cancel: 'Hủy',
  saving: 'Đang lưu…',
  confirm: 'Xác nhận',
  discardTitle: 'Hủy các thay đổi?',
  discardHint: 'Các thay đổi chưa lưu của bạn sẽ bị mất.',
  failed: 'Không thể hoàn tất yêu cầu. Hãy thử lại.',
  invalidRequest:
    'Một số giá trị không hợp lệ. Hãy kiểm tra dữ liệu nhập hoặc bộ lọc rồi thử lại.',
  retry: 'Thử lại',
  loading: 'Đang tải',
  denied: 'Bạn không có quyền truy cập. Hãy liên hệ quản trị viên.',
  missing: 'Bản ghi này không tồn tại hoặc đã bị xóa.',
  conflict:
    'Yêu cầu xung đột với dữ liệu hiện tại. Hãy xem bản ghi mới nhất trước khi thử lại.',
  sessionEnded: 'Phiên của bạn đã kết thúc. Hãy đăng nhập lại.',
  access: 'Quyền truy cập',
};

export default settings;
