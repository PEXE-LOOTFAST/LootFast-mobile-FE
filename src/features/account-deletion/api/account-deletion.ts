import { ApiException, apiRequest } from '@/lib/api-client';

export type AccountDeletionStatus = 'PENDING' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

/** Khớp AccountDeletionResponse của backend (/me/account-deletion-request). */
export type AccountDeletionRequestDto = {
  id: string;
  status: AccountDeletionStatus;
  requestedAt: string;
  /** Hạn xử lý: requestedAt + 30 ngày. */
  dueAt: string;
};

/** Backend giới hạn lý do 500 ký tự (AccountDeletionRequests.Create). */
export const DELETION_REASON_MAX_LENGTH = 500;

/** Số ngày LootFast cam kết xử lý yêu cầu, khớp dueAt backend tính. */
export const DELETION_DUE_DAYS = 30;

/** Chữ người dùng phải gõ lại để xác nhận lần hai. */
export const DELETION_CONFIRM_WORD = 'XÓA';

const PATH = '/me/account-deletion-request';

/** Yêu cầu gần nhất của tài khoản; null khi chưa từng gửi. */
export function getMyDeletionRequest() {
  return apiRequest<AccountDeletionRequestDto | null>(PATH);
}

/** Gửi yêu cầu. Đã có yêu cầu PENDING thì backend trả lại chính yêu cầu đó, không tạo mới. */
export function requestAccountDeletion(reason?: string) {
  return apiRequest<AccountDeletionRequestDto>(PATH, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
}

export function cancelAccountDeletion() {
  return apiRequest<AccountDeletionRequestDto>(PATH, { method: 'DELETE' });
}

/** Câu báo khi backend chặn đặt đơn hoặc đăng deal vì tài khoản đang chờ xóa. */
export const DELETION_PENDING_MESSAGE =
  'Tài khoản đang chờ xóa nên không đặt đơn hay đăng deal mới được. Hủy yêu cầu xóa trong Tài khoản → Hỗ trợ nếu bạn muốn dùng tiếp.';

// Backend trả message tiếng Anh, chỉ error.code là enum ổn định — map sang tiếng Việt ở đây.
const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ACCESS_DENIED: 'Tài khoản quản trị không tự xóa được trong app.',
  USER_NOT_FOUND: 'Không tìm thấy tài khoản. Vui lòng đăng nhập lại.',
  VALIDATION_FAILED: `Lý do quá dài, tối đa ${DELETION_REASON_MAX_LENGTH} ký tự.`,
  ACCOUNT_DELETION_NOT_FOUND: 'Không còn yêu cầu xóa nào đang chờ.',
  ACCOUNT_DELETION_NOT_PENDING: 'Yêu cầu đã được xử lý nên không hủy được nữa.',
  ACCOUNT_DELETION_PENDING: DELETION_PENDING_MESSAGE,
  RESOURCE_BUSY: 'Yêu cầu đang được xử lý. Thử lại sau giây lát.',
};

export function toAccountDeletionErrorMessage(error: unknown): string {
  if (error instanceof ApiException) {
    return (
      MESSAGES[error.code] ??
      'Không gửi được yêu cầu lúc này. Thử lại sau, hoặc gửi email cho LootFast như bên dưới.'
    );
  }

  // Không phải lỗi từ backend: mất mạng, sai EXPO_PUBLIC_API_URL, server chưa chạy...
  return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
}
