import type { AppServerResource } from './en-US.js';

const locale: AppServerResource = {
  scheduler: {
    prune: {
      title: 'Dọn dẹp biên nhận gửi',
      description: 'Xóa các biên nhận đã hết hạn dùng để ngăn gửi trùng lặp.',
    },
    leadSignals: {
      title: 'Kiểm tra khách hàng tiềm năng hằng ngày',
      description:
        'AI theo dõi các khách hàng tiềm năng chưa liên hệ, bị đình trệ hoặc đến hạn xem lại nuôi dưỡng. Người phụ trách quyết định các đề xuất.',
    },
    leadPoolRecall: {
      title: 'Thu hồi về kho chung hằng ngày',
      description:
        'Trả khách hàng tiềm năng bị đình trệ về kho chung và báo người phụ trách trước một ngày. Chỉ chạy khi được bật trong cài đặt kinh doanh.',
    },
    dealSignals: {
      title: 'Kiểm tra cơ hội hằng ngày',
      description:
        'AI theo dõi các cơ hội bị đình trệ, sắp đến hoặc đã quá ngày chốt dự kiến, hoặc đến lúc tiếp tục. Người phụ trách quyết định các đề xuất.',
    },
    fileSweep: {
      title: 'Dọn tệp đính kèm hằng ngày',
      description:
        'Xóa các tệp đính kèm không được bản ghi hay bình luận nào dùng trong 7 ngày.',
    },
    searchAnswerSweep: {
      title: 'Dọn câu trả lời tìm kiếm hằng ngày',
      description:
        'Xóa các câu trả lời của AI từ tìm kiếm toàn cục mà không ai tiếp tục.',
    },
    taskPreparation: {
      title: 'Chuẩn bị công việc hằng ngày',
      description:
        'AI chuẩn bị các công việc có giờ trong ngày liên quan đến khách hàng tiềm năng, cơ hội hoặc công ty. Chỉ người phụ trách và người tham gia thấy kết quả.',
    },
    companySignals: {
      title: 'Kiểm tra tín hiệu công ty hằng ngày',
      description:
        'AI tìm trên web tin tức về các công ty có cơ hội đang mở hoặc đang được theo dõi, mỗi công ty tối đa một lần mỗi tuần. Cần mô hình có thể tìm kiếm trên web.',
    },
  },
};

export default locale;
