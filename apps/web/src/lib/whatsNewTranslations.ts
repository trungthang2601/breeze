// Fork: localized "What's new" content. Upstream authors WHATS_NEW_ENTRIES in
// English only; this keeps the translations in a separate file so upstream
// merges don't conflict. Any locale/version without a translation falls back
// to the English entry. When merging a new upstream release, add its vi entry
// here (whatsNewTranslations.test.ts fails until the latest release has one).
import type { WhatsNewEntry } from './whatsNew';

export type WhatsNewTranslation = Pick<WhatsNewEntry, 'title' | 'highlights'>;

/** locale (i18next language code) → release version → translated content */
export const WHATS_NEW_TRANSLATIONS: Record<string, Record<string, WhatsNewTranslation>> = {
  vi: {
    '0.131.0': {
      title: 'Thiết kế lại chính sách cấu hình, chat với máy trạm, trình soạn flow và phần đầu trang thiết bị mới',
      highlights: [
        'Chính sách cấu hình cho thấy nơi áp dụng và tính năng nào đang bị một chính sách cụ thể hơn ghi đè. Đổi phạm vi bằng một nút Áp dụng, có đếm số thiết bị được thêm và bớt; sao chép chính sách sang tổ chức khác hoặc lên MSP. Chính sách mới ở trạng thái chưa kích hoạt cho đến khi bạn bấm Kích hoạt và chọn nơi áp dụng.',
        'Gửi tin nhắn tới người đang đăng nhập trên màn hình máy Windows, hoặc mở chat trực tiếp từ tab Chat mới của thiết bị. Cần bật Endpoint messaging trong chính sách Breeze Assist trước; yêu cầu agent và Breeze Assist 0.128.0 trở lên.',
        'Tự dựng flow trong trình soạn flow mới; Flows vẫn đang ở bản xem trước. Flows và Jobs nay chung một mục Tự động hóa trên thanh bên, và nút Tạo job hoạt động lại khi bật Flows.',
        'Phần đầu trang thiết bị hiển thị nhanh model, số serial, IP LAN, người liên hệ, bảo hành và vị trí tủ rack. Sửa tên, thẻ và ngày mua của thiết bị ở tab Chi tiết.',
        'Ngắt kết nối tích hợp SentinelOne hoặc Huntress ngay từ bảng của nó, đánh dấu tham số script bí mật là tùy chọn, và gõ thẳng đường dẫn thư mục trong trình duyệt tệp từ xa.',
      ],
    },
    '0.130.0': {
      title: 'Nhập phiếu hỗ trợ, gắn lại máy cài lại hệ điều hành, SCIM cho cổng khách hàng và sửa lỗi điều khiển từ xa',
      highlights: [
        'Chuyển phiếu hỗ trợ từ Zammad bằng trình hướng dẫn nhập: kết nối, kiểm tra chạy thử rồi chuyển hẳn. Phiếu đã nhập có nhãn Đã nhập và bộ lọc riêng.',
        'Gắn một máy đã cài lại hệ điều hành vào bản ghi thiết bị cũ từ hộp thoại Thiết bị chưa gán hoặc từ thông báo có thể là máy thay thế.',
        'Tạo và xóa tài khoản cổng khách hàng từ Microsoft Entra qua SCIM, trong Cổng khách hàng → Đăng nhập & đăng ký.',
        'Điều khiển từ xa theo kịp khi đổi độ phân giải giữa phiên, clipboard dán theo phía thay đổi sau cùng, và lịch sử phiên ghi lý do mỗi phiên kết thúc. Cần agent và Breeze Viewer của bản này.',
        'Chat AI có nút Thử lại khi trả lời lỗi, và có thể báo trên trình duyệt khi câu trả lời đã xong hoặc cần bạn phê duyệt.',
      ],
    },
    '0.129.0': {
      title: 'Bảng phân loại phiếu hỗ trợ, cảnh báo đích sao lưu và tăng cường bảo mật',
      highlights: [
        'Xử lý phiếu hỗ trợ trên bảng phân loại và mở từng phiếu ở chế độ tập trung mà không rời khu làm việc.',
        'Nhận thông báo khi một đích sao lưu liên tục thất bại.',
        'Xem nhanh các tác vụ nền trên tab Tình trạng hệ thống mới.',
        'Đặt hồ sơ công cụ và cửa sổ ngữ cảnh cho từng model AI.',
        'Tăng cường bảo mật cho đăng nhập, sao lưu và truy cập từ xa. Đích sao lưu cục bộ nay phải là riêng của agent, và thư mục chia sẻ mạng không còn được dùng làm đích cục bộ: đọc ghi chú nâng cấp trước khi cập nhật agent.',
      ],
    },
    '0.128.0': {
      title: 'Tùy chọn đăng ký cổng khách hàng, Wisp hẹn kiểm tra và chỉ dẫn thường trực',
      highlights: [
        'Cấp quyền cổng khách hàng cho người liên hệ ngay từ danh sách Liên hệ, từng người hoặc hàng loạt, và duyệt yêu cầu truy cập trong một hàng chờ.',
        'Xác minh tên miền của khách hàng và chọn cách mỗi tổ chức đăng nhập vào cổng. Có Đăng nhập bằng Microsoft ở nơi đã cấu hình.',
        'Wisp có thể hẹn lịch kiểm tra, chờ một sự kiện và làm theo chỉ dẫn thường trực bạn đưa trong chat.',
        'Tải bộ cài lên một lần vào gói phần mềm dùng chung cho đối tác và dùng ở mọi tổ chức.',
        'Thêm ứng dụng xác thực làm phương án dự phòng bên cạnh passkey.',
      ],
    },
    '0.127.0': {
      title: 'Duyệt bản sao lưu mọi dung lượng, báo cáo SLA, cảnh báo thông minh hơn và phê duyệt cho AI',
      highlights: [
        'Duyệt, tìm kiếm và khôi phục từng thư mục từ bất kỳ bản chụp sao lưu đám mây nào, kể cả bản rất lớn.',
        'Xem tiến trình sao lưu đang chạy ngay trên trang thiết bị, kèm lý do dễ hiểu khi sao lưu thất bại.',
        'Báo cáo hiệu suất SLA mới, có thể lên lịch và gửi cho khách hàng.',
        'Đặt mặc định cảnh báo lặp lại và tự đóng một lần cho đối tác hoặc cho từng tổ chức.',
        'Nhờ Breeze AI chạy kế hoạch vá lỗi, kiểm tra sao lưu và quản lý cài đặt tổ chức, có bước phê duyệt.',
      ],
    },
  },
};

/** Returns the entry with title/highlights in `language` when a translation exists. */
export function localizeWhatsNew(entry: WhatsNewEntry, language: string | undefined): WhatsNewEntry {
  if (!language) return entry;
  const candidates = [language, language.split('-')[0]!];
  for (const lang of candidates) {
    const tr = WHATS_NEW_TRANSLATIONS[lang]?.[entry.version];
    if (tr) return { ...entry, title: tr.title, highlights: tr.highlights };
  }
  return entry;
}
