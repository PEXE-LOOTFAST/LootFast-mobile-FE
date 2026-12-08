import { ApiException } from '@/lib/api-client';

// Backend trả message tiếng Anh, chỉ error.code là enum ổn định — map sang câu tiếng Việt ở đây.
// Thông báo khi tài khoản bị quản trị viên khoá. Backend có thể trả một trong vài mã tuỳ phiên
// bản, nên map tất cả về cùng một câu rõ ràng thay vì để rơi vào thông báo chung chung.
const ACCOUNT_LOCKED_MESSAGE =
  'Tài khoản của bạn đã bị quản trị viên khoá. Vui lòng liên hệ hỗ trợ để được mở khoá.';

const SIGNIN_MESSAGES: Record<string, string> = {
  VALIDATION_FAILED: 'Email hoặc mật khẩu không đúng định dạng.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  ACCOUNT_NOT_VERIFIED:
    'Tài khoản chưa xác thực email. Kiểm tra hộp thư để xác thực trước khi đăng nhập.',
  USER_NOT_FOUND: 'Email hoặc mật khẩu không đúng.',
  ACCOUNT_LOCKED: ACCOUNT_LOCKED_MESSAGE,
  ACCOUNT_DISABLED: ACCOUNT_LOCKED_MESSAGE,
  USER_LOCKED: ACCOUNT_LOCKED_MESSAGE,
  TEMPORARY_PASSWORD_EXPIRED:
    'Mật khẩu tạm đã quá 72 giờ. Nhờ quản trị viên gửi lại mật khẩu tạm mới.',
};

const SIGNUP_MESSAGES: Record<string, string> = {
  VALIDATION_FAILED: 'Thông tin đăng ký chưa hợp lệ. Kiểm tra lại các ô đã nhập.',
  DUPLICATE_EMAIL: 'Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.',
  DUPLICATE_PHONE: 'Số điện thoại này đã có tài khoản.',
  PASSWORD_MISMATCH: 'Hai lần nhập mật khẩu chưa khớp nhau.',
  CONSENT_REQUIRED: 'Cần đồng ý điều khoản sử dụng và chính sách bảo mật.',
};

const SOCIAL_MESSAGES: Record<string, string> = {
  GOOGLE_NOT_CONFIGURED:
    'Chưa cấu hình đăng nhập Google. Điền EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB trong .env và chạy trên Android.',
  GOOGLE_SIGNIN_FAILED:
    'Không đăng nhập được bằng Google. Kiểm tra máy có Google Play Services và đã thêm tài khoản Google.',
  APPLE_NOT_CONFIGURED: 'Đăng nhập Apple chưa sẵn sàng trên bản dựng này.',
  SOCIAL_CANCELLED: 'Bạn đã đóng cửa sổ đăng nhập.',
  INVALID_SOCIAL_TOKEN: 'Phiên đăng nhập mạng xã hội không hợp lệ. Thử lại nhé.',
  INVALID_SOCIAL_NONCE: 'Phiên đăng nhập đã hết hạn. Bấm đăng nhập lại.',
  SOCIAL_LOGIN_NOT_CONFIGURED: 'Máy chủ chưa bật đăng nhập mạng xã hội.',
  SOCIAL_LOGIN_UNAVAILABLE: 'Dịch vụ đăng nhập mạng xã hội đang bận. Thử lại sau.',
  SOCIAL_IDENTITY_CONFLICT:
    'Email này đã có tài khoản đăng ký bằng mật khẩu. Hãy đăng nhập thường.',
  CONSENT_REQUIRED: 'Cần đồng ý điều khoản sử dụng và chính sách bảo mật.',
  ACCOUNT_NOT_VERIFIED: 'Tài khoản chưa xác thực email.',
  SOCIAL_LOGIN_NOT_ALLOWED:
    'Tài khoản quản trị và nhân viên chỉ đăng nhập bằng email và mật khẩu, không dùng Google.',
};

const OTP_MESSAGES: Record<string, string> = {
  OTP_INVALID: 'Mã xác thực không đúng. Kiểm tra lại mã trong email.',
  OTP_EXPIRED: 'Mã xác thực đã hết hạn. Bấm "Gửi lại mã" để nhận mã mới.',
  VALIDATION_FAILED: 'Mã xác thực gồm 6 chữ số.',
  USER_NOT_FOUND: 'Không tìm thấy tài khoản ứng với email này.',
};

const PASSWORD_RESET_MESSAGES: Record<string, string> = {
  ...OTP_MESSAGES,
  PASSWORD_MISMATCH: 'Hai lần nhập mật khẩu mới chưa khớp nhau.',
  VALIDATION_FAILED: 'Mật khẩu mới phải từ 8 ký tự và mã xác thực gồm 6 chữ số.',
};

// Không phải lỗi từ backend: mất mạng, sai EXPO_PUBLIC_API_URL, server chưa chạy...
const OFFLINE_MESSAGE = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';

function toMessage(error: unknown, messages: Record<string, string>, fallback: string) {
  if (error instanceof ApiException) return messages[error.code] ?? fallback;

  return OFFLINE_MESSAGE;
}

export function toAuthErrorMessage(error: unknown): string {
  return toMessage(error, SIGNIN_MESSAGES, 'Đăng nhập không thành công. Vui lòng thử lại.');
}

export function toSignupErrorMessage(error: unknown): string {
  return toMessage(error, SIGNUP_MESSAGES, 'Tạo tài khoản không thành công. Vui lòng thử lại.');
}

export function toSocialErrorMessage(error: unknown): string {
  return toMessage(error, SOCIAL_MESSAGES, 'Đăng nhập mạng xã hội không thành công.');
}

export function toOtpErrorMessage(error: unknown): string {
  return toMessage(error, OTP_MESSAGES, 'Xác thực không thành công. Vui lòng thử lại.');
}

const PASSWORD_CHANGE_MESSAGES: Record<string, string> = {
  CURRENT_PASSWORD_INCORRECT: 'Mật khẩu hiện tại chưa đúng. Kiểm tra lại mật khẩu tạm trong email.',
  PASSWORD_UNCHANGED: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
  PASSWORD_MISMATCH: 'Hai lần nhập mật khẩu mới chưa khớp nhau.',
  PASSWORD_NOT_SET: 'Tài khoản này đăng nhập bằng Google nên chưa có mật khẩu để đổi.',
  VALIDATION_FAILED: 'Mật khẩu mới phải từ 8 đến 72 ký tự.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
};

export function toPasswordChangeErrorMessage(error: unknown): string {
  return toMessage(
    error,
    PASSWORD_CHANGE_MESSAGES,
    'Đổi mật khẩu không thành công. Vui lòng thử lại.',
  );
}

export function toPasswordResetErrorMessage(error: unknown): string {
  return toMessage(
    error,
    PASSWORD_RESET_MESSAGES,
    'Đặt lại mật khẩu không thành công. Vui lòng thử lại.',
  );
}
