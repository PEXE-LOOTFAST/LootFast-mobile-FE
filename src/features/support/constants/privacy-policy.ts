export const SUPPORT_EMAIL = 'support@lootfast.id.vn';

/** Tiêu đề email khi người dùng không gửi được yêu cầu xóa trong app, để nhóm hỗ trợ lọc thư. */
export const ACCOUNT_DELETION_SUBJECT = 'Yêu cầu xóa tài khoản LootFast';

/**
 * Ngày cập nhật bản tóm tắt trong app. Khớp PRIVACY_POLICY_VERSION gửi lúc đăng ký: sửa nội dung
 * thì cập nhật cả hai.
 */
export const PRIVACY_POLICY_UPDATED_AT = '3 tháng 12, 2026';

export type PolicySection = {
  title: string;
  paragraphs?: string[];
  bullets?: { label?: string; text: string }[];
  /** Đoạn nằm sau danh sách gạch đầu dòng. */
  footer?: string;
};

/**
 * App chỉ giữ bản tóm tắt; bản đầy đủ của Chính sách quyền riêng tư và Điều khoản sử dụng nằm ở
 * lootfast.id.vn (xem LEGAL_URLS) để không có hai bản lệch nhau. Sửa ý chính thì sửa cả trang web.
 */
export const PRIVACY_POLICY_INTRO =
  'Đây là tóm tắt cách LootFast thu thập, sử dụng và bảo vệ thông tin khi bạn dùng ứng dụng. Bản đầy đủ của Chính sách quyền riêng tư và Điều khoản sử dụng nằm ở các liên kết bên dưới.';

export const PRIVACY_POLICY_SECTIONS: PolicySection[] = [
  {
    title: 'Thông tin chúng tôi thu thập',
    bullets: [
      { label: 'Tài khoản', text: 'tên, email, số điện thoại, ảnh đại diện.' },
      {
        label: 'Cửa hàng (người bán)',
        text: 'tên quán, địa chỉ, giờ mở cửa, ảnh món, giấy phép kinh doanh, tài khoản nhận tiền.',
      },
      {
        label: 'Đơn hàng',
        text: 'món, số lượng, số tiền, giờ hẹn lấy, trạng thái thanh toán và đánh giá bạn viết.',
      },
      {
        label: 'Vị trí',
        text: 'chỉ khi bạn cho phép, để tìm deal và chỉ đường tới quán gần bạn.',
      },
      { label: 'Dữ liệu kỹ thuật', text: 'nhật ký lỗi cơ bản để duy trì và sửa lỗi ứng dụng.' },
    ],
  },
  {
    title: 'Cách chúng tôi sử dụng',
    paragraphs: [
      'Để quản lý tài khoản, hiển thị deal, xử lý đơn và thanh toán, gửi thông báo về đơn hàng, trả lời hỗ trợ và ngăn chặn lạm dụng. Chúng tôi không bán thông tin cá nhân của bạn.',
    ],
  },
  {
    title: 'Chia sẻ thông tin',
    paragraphs: [
      'Chỉ chia sẻ trong phạm vi cần thiết với cửa hàng liên quan đến đơn của bạn, các nhà cung cấp hạ tầng vận hành LootFast (máy chủ, lưu ảnh, gửi email, bản đồ, đăng nhập Google) và cơ quan có thẩm quyền khi pháp luật yêu cầu.',
    ],
  },
  {
    title: 'Quyền trên thiết bị',
    paragraphs: [
      'Vị trí, camera (quét mã QR, chụp ảnh) và thư viện ảnh chỉ được hỏi khi bạn dùng tính năng cần đến. LootFast không ghi âm.',
    ],
  },
  {
    title: 'Xóa tài khoản và dữ liệu',
    paragraphs: [
      'Vào Tài khoản → Hỗ trợ → Xóa tài khoản trong app, hoặc gửi yêu cầu tại lootfast.id.vn/delete-account nếu không đăng nhập được. LootFast xử lý trong tối đa 30 ngày.',
      'Dữ liệu cá nhân bị xóa. Đơn hàng và giao dịch đã có được giữ ở dạng ẩn danh để cửa hàng đối soát và đáp ứng nghĩa vụ pháp lý.',
    ],
  },
  {
    title: 'Liên hệ',
    paragraphs: [`Câu hỏi về quyền riêng tư: ${SUPPORT_EMAIL}`],
  },
];
