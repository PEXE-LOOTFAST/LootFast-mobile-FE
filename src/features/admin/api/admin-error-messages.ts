import { ApiException } from '@/lib/api-client';

// Backend trả message tiếng Anh, chỉ error.code là enum ổn định — map sang tiếng Việt ở đây.
const REVIEW_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền duyệt hồ sơ.',
  USER_NOT_FOUND: 'Không tìm thấy tài khoản quản trị.',
  VALIDATION_FAILED: 'Lý do từ chối không hợp lệ (tối đa 500 ký tự).',
  MERCHANT_APPLICATION_NOT_FOUND: 'Hồ sơ không còn tồn tại. Hãy tải lại danh sách.',
  MERCHANT_APPLICATION_NOT_PENDING:
    'Hồ sơ đã được quản trị viên khác xử lý. Hãy tải lại danh sách.',
  LICENSE_ACCESS_FAILED: 'Không mở được giấy phép lúc này. Thử lại sau ít phút.',
  RESOURCE_BUSY: 'Hồ sơ đang được xử lý. Thử lại sau giây lát.',
};

const DEAL_IMAGE_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền gỡ ảnh deal.',
  DEAL_IMAGE_NOT_FOUND: 'Không tìm thấy ảnh với mã này. Kiểm tra lại mã ảnh.',
  DEAL_IMAGE_REQUIRED: 'Không gỡ được ảnh cuối cùng của deal đang hiển thị.',
  VALIDATION_FAILED: 'Lý do gỡ ảnh không hợp lệ (tối đa 500 ký tự).',
};

const SIGNIN_MESSAGES: Record<string, string> = {
  VALIDATION_FAILED: 'Email hoặc mật khẩu không đúng định dạng.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  USER_NOT_FOUND: 'Email hoặc mật khẩu không đúng.',
  ACCOUNT_NOT_VERIFIED: 'Tài khoản chưa xác thực email.',
  ACCESS_DENIED: 'Tài khoản này không có quyền quản trị.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị vô hiệu hóa. Liên hệ quản trị viên.',
  TEMPORARY_PASSWORD_EXPIRED:
    'Mật khẩu tạm đã quá 72 giờ. Nhờ quản trị viên gửi lại mật khẩu tạm mới.',
};

// Không phải lỗi từ backend: mất mạng, sai EXPO_PUBLIC_API_URL, server chưa chạy...
const OFFLINE_MESSAGE = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';

function toMessage(error: unknown, messages: Record<string, string>, fallback: string) {
  if (error instanceof ApiException) return messages[error.code] ?? fallback;

  return OFFLINE_MESSAGE;
}

/** Lỗi khi duyệt / từ chối / xem giấy phép của một hồ sơ. */
export function toAdminErrorMessage(error: unknown): string {
  return toMessage(error, REVIEW_MESSAGES, 'Thao tác không thành công. Vui lòng thử lại.');
}

const USER_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền quản lý người dùng.',
  VALIDATION_FAILED: 'Lý do không hợp lệ (bắt buộc, tối đa 500 ký tự).',
};

/** Lỗi khi tải danh sách hoặc khoá / mở khoá người dùng. */
export function toUserErrorMessage(error: unknown): string {
  return toMessage(error, USER_MESSAGES, 'Thao tác không thành công. Vui lòng thử lại.');
}

/** Lỗi khi gỡ ảnh deal vi phạm. */
export function toDealImageErrorMessage(error: unknown): string {
  return toMessage(error, DEAL_IMAGE_MESSAGES, 'Gỡ ảnh không thành công. Vui lòng thử lại.');
}

const REVIEW_REPORT_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền kiểm duyệt đánh giá.',
  REVIEW_NOT_FOUND: 'Đánh giá không còn tồn tại. Danh sách đã được tải lại.',
  VALIDATION_FAILED: 'Yêu cầu không hợp lệ. Tải lại danh sách rồi thử lại.',
  RESOURCE_BUSY: 'Đánh giá đang được xử lý. Thử lại sau giây lát.',
};

/** Lỗi khi tải hoặc xử lý báo cáo đánh giá. */
export function toReviewReportAdminErrorMessage(error: unknown): string {
  return toMessage(error, REVIEW_REPORT_MESSAGES, 'Thao tác không thành công. Vui lòng thử lại.');
}

const ACCOUNT_DELETION_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền duyệt yêu cầu xóa.',
  ACCOUNT_DELETION_NOT_FOUND: 'Không tìm thấy yêu cầu này. Hãy tải lại danh sách.',
  ACCOUNT_DELETION_NOT_PENDING: 'Yêu cầu đã được xử lý (có thể bởi quản trị viên khác).',
  DELETION_BLOCKED:
    'Tài khoản còn việc chưa xong nên chưa xóa được. Xử lý các mục trong "Chưa thể xóa" rồi duyệt lại.',
  VALIDATION_FAILED: 'Lý do từ chối là bắt buộc, tối đa 500 ký tự.',
  RESOURCE_BUSY: 'Tài khoản đang được xử lý. Thử lại sau giây lát.',
};

/** Lỗi khi tải, duyệt hoặc từ chối yêu cầu xóa tài khoản. */
export function toAccountDeletionAdminErrorMessage(error: unknown): string {
  return toMessage(
    error,
    ACCOUNT_DELETION_MESSAGES,
    'Thao tác không thành công. Vui lòng thử lại.',
  );
}

const TICKET_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền xử lý ticket.',
  TICKET_NOT_FOUND: 'Ticket không còn trong hàng đợi của bạn (có thể đã chuyển cho admin).',
  TICKET_HELD_BY_OTHER: 'Ticket đang do người khác xử lý. Danh sách đã được tải lại.',
  INVALID_TICKET_TRANSITION: 'Ticket đã đổi trạng thái. Tải lại rồi thử lại.',
  VALIDATION_FAILED: 'Nội dung chưa hợp lệ: lý do hoặc ghi chú là bắt buộc.',
  ACCOUNT_LOCKED: 'Tài khoản của bạn đã bị vô hiệu hóa.',
  RESOURCE_BUSY: 'Ticket đang được xử lý. Thử lại sau giây lát.',
};

/** Lỗi khi tải hoặc nhận, chuyển, trả, đóng ticket hỗ trợ. */
export function toTicketErrorMessage(error: unknown): string {
  return toMessage(error, TICKET_MESSAGES, 'Thao tác không thành công. Vui lòng thử lại.');
}

const STAFF_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản này không có quyền quản lý nhân viên.',
  VALIDATION_FAILED: 'Thông tin chưa hợp lệ. Kiểm tra lại email, họ tên hoặc lý do.',
  STAFF_EMAIL_DOMAIN_INVALID: 'Email nhân viên phải có dạng ten@lootfast.id.vn.',
  DUPLICATE_EMAIL: 'Email này đã có tài khoản trên LootFast.',
  STAFF_NOT_FOUND: 'Không tìm thấy nhân viên này. Hãy tải lại danh sách.',
  STAFF_PASSWORD_ALREADY_CHANGED:
    'Nhân viên đã tự đặt mật khẩu. Nếu quên, nhân viên dùng "Quên mật khẩu" ở màn đăng nhập.',
  ACCOUNT_ACTION_FORBIDDEN: 'Nhân viên đã bị vô hiệu hóa nên không gửi lại mật khẩu được.',
  LINKED_ACCOUNT_NOT_FOUND: 'Không có tài khoản LootFast nào với email cá nhân này.',
  LINKED_ACCOUNT_INVALID:
    'Không liên kết được tài khoản cá nhân này (là tài khoản nội bộ, đã xóa, hoặc đã liên kết với nhân viên khác).',
  RESOURCE_BUSY: 'Tài khoản đang được xử lý. Thử lại sau giây lát.',
};

/** Lỗi khi tạo, gửi lại mật khẩu tạm, vô hiệu hóa nhân viên hoặc xem nhật ký. */
export function toStaffErrorMessage(error: unknown): string {
  return toMessage(error, STAFF_MESSAGES, 'Thao tác không thành công. Vui lòng thử lại.');
}

/** Lỗi khi đăng nhập ở cổng quản trị. */
export function toAdminSigninErrorMessage(error: unknown): string {
  return toMessage(error, SIGNIN_MESSAGES, 'Đăng nhập không thành công. Vui lòng thử lại.');
}
