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
    '0.134.0': {
      title: 'Gỡ phần mềm trên nhiều thiết bị, trang riêng cho từng chi nhánh, và bản vá hoãn lại sẽ chờ đúng hẹn',
      highlights: [
        'Trong Kiểm kê phần mềm, chọn Gỡ khỏi thiết bị để gỡ một ứng dụng trên tối đa 500 thiết bị cùng lúc và theo dõi trạng thái từng máy. Máy đang offline sẽ được gỡ khi kết nối lại, trong tối đa 7 ngày. Tùy chọn Tiếp tục gỡ sẽ gỡ lại ứng dụng mỗi khi phát hiện nó.',
        'Bản vá đã hoãn nay chờ đến đúng ngày hẹn hoặc đến khi có người quyết định, kể cả trên máy offline đã có lệnh cài trong hàng đợi. Các bản vá bạn hoãn trước đây cũng bắt đầu chờ, nên hãy lọc danh sách bản vá theo Đã hoãn và rà lại một lượt.',
        'Tìm kiếm toàn cục mở thẳng một tổ chức, chi nhánh hoặc phiếu hỗ trợ. Mỗi chi nhánh có trang riêng, và từ tab Tổng quan bạn mở được cảnh báo, phiếu hỗ trợ, phần mềm và máy in của chi nhánh đó.',
        'Kết nối từ bất kỳ dòng nào trong danh sách Thiết bị, và tích chọn thiết bị để khóa màn hình (Windows và Linux, cần tác nhân của bản này). Tập lệnh, trình theo dõi, flow và tác vụ sao lưu có thể tích chọn và sửa cùng lúc, kết quả cho biết mục nào bị bỏ qua và vì sao.',
        'Cú nhấp chuột khi điều khiển từ xa trên Windows rơi đúng điểm ảnh, kể cả trên màn hình thứ hai và trên hộp thoại nâng quyền. Sau một lần mất mạng ngắn, hình ảnh hiện tại tự hiện lại. Cần tác nhân và viewer của bản này.',
      ],
    },
    '0.133.0': {
      title: 'Danh sách Thiết bị mới, thông báo khi khách trả lời phiếu hỗ trợ và nhóm thiết bị được duyệt',
      highlights: [
        'Danh sách Thiết bị nay tải từng trang thay vì toàn bộ thiết bị, và lọc, sắp xếp, tìm kiếm trên mọi thiết bị bạn được xem. Chọn tất cả kết quả khớp sẽ chọn mọi thiết bị bộ lọc tìm thấy, và đường liên kết sao chép mở lại đúng chế độ xem đó. Trong bản này danh sách cũ vẫn còn ở Thao tác khác → Dùng danh sách cũ.',
        'Khi khách hàng trả lời phiếu hỗ trợ qua email hoặc cổng khách hàng, kỹ thuật viên được giao sẽ nhận thông báo. Lọc phiếu theo Trả lời chưa đọc hoặc Đang chờ kỹ thuật viên, và xem mỗi tin nhắn do người yêu cầu, kỹ thuật viên hay trợ lý AI viết.',
        'Nhóm thiết bị có quy tắc dựa trên thông tin máy tự báo cáo, như tên máy hoặc thẻ, nay có thể làm đích cho tập lệnh, tự động hóa và chính sách. Chọn nhóm trong danh sách Thiết bị và duyệt các thiết bị được phép chạy. Trước khi duyệt, nhóm không chạy trên máy nào.',
        'Ở tab Tuân thủ của trang Bản vá, tích chọn thiết bị hoặc chọn tất cả kết quả khớp, rồi quét hoặc cài các bản vá đã duyệt. Mỗi lần cài tối đa 100 thiết bị.',
        'Bắt đầu trò chuyện thay cho tab Trò chuyện trên thiết bị. Nó mở một phiếu hỗ trợ mà người dùng trả lời trong Breeze Assist, nên cần bật yêu cầu Breeze Assist trước (mặc định đang tắt). Gửi tin nhắn vẫn dùng được mà không cần bật.',
      ],
    },
    '0.132.0': {
      title: 'Dung lượng ổ đĩa theo thời gian, mực in máy in, nhóm thiết bị và Breeze Assist mới',
      highlights: [
        'Tab Hiệu năng của mỗi thiết bị có thẻ Lưu trữ với lịch sử hằng ngày của từng ổ và ngày dự kiến đầy. Phân tích → Dung lượng liệt kê các ổ sắp đầy nhất của mọi khách hàng, và trình theo dõi tùy chọn Ổ đĩa dự kiến đầy cảnh báo bạn trước.',
        'Xem mức mực, ước tính ngày hết và số trang của các máy in mạng đang theo dõi trên trang Máy in mới. Lọc theo vật tư sắp hết và xuất CSV.',
        'Lưu bộ lọc danh sách Thiết bị thành nhóm thiết bị từ menu Nhóm mới, và làm mới nhóm động để xem thành viên hiện tại. Tự động hóa và chạy tập lệnh toàn đối tác nay có thể nhắm tới các nhóm thiết bị của MSP.',
        'Breeze Assist có màn hình Trang chủ với logo và màu của bạn, tab Máy tính này với các thông tin kỹ thuật viên hay hỏi, biểu tượng khay riêng, cùng số điện thoại và email hỗ trợ của bạn. Cần tác nhân và Breeze Assist của bản này.',
        'Xem khóa khôi phục mã hóa ổ đĩa hoặc tạo mã khôi phục nay yêu cầu yếu tố xác thực thứ hai, và lưu hoặc bật một Job chạy tập lệnh cần quyền chạy tập lệnh.',
      ],
    },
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
