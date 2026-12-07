import { ApiException, apiRequest } from '@/lib/api-client';

export type ReviewReportReason =
  'SPAM' | 'OFFENSIVE' | 'FALSE_INFORMATION' | 'PERSONAL_INFORMATION' | 'OTHER';

export const REVIEW_REPORT_REASONS: {
  value: ReviewReportReason;
  label: string;
  description: string;
}[] = [
  { value: 'SPAM', label: 'Spam, quảng cáo', description: 'Nội dung lặp lại, rao vặt, link lạ.' },
  {
    value: 'OFFENSIVE',
    label: 'Xúc phạm, thô tục',
    description: 'Lời lẽ lăng mạ, phân biệt đối xử, quấy rối.',
  },
  {
    value: 'FALSE_INFORMATION',
    label: 'Thông tin sai sự thật',
    description: 'Bịa đặt về món, quán hoặc đơn hàng.',
  },
  {
    value: 'PERSONAL_INFORMATION',
    label: 'Lộ thông tin cá nhân',
    description: 'Số điện thoại, địa chỉ, tên thật của người khác.',
  },
  { value: 'OTHER', label: 'Lý do khác', description: 'Ghi rõ ở ô bên dưới.' },
];

/** Label tiếng Việt của từng lý do, dùng cả ở khu quản trị. */
export const REVIEW_REPORT_REASON_LABEL = Object.fromEntries(
  REVIEW_REPORT_REASONS.map((reason) => [reason.value, reason.label]),
) as Record<ReviewReportReason, string>;

/** Backend giới hạn ghi chú 500 ký tự (ReviewReportDtos.CreateReport). */
export const REPORT_NOTE_MAX_LENGTH = 500;

export function reportReview(reviewId: string, reason: ReviewReportReason, note?: string) {
  return apiRequest<{ reviewId: string; reason: ReviewReportReason; status: string }>(
    `/reviews/${reviewId}/reports`,
    { method: 'POST', body: note ? { reason, note } : { reason } },
  );
}

// Backend trả message tiếng Anh, chỉ error.code là enum ổn định — map sang tiếng Việt ở đây.
const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  ALREADY_REPORTED: 'Bạn đã báo cáo đánh giá này rồi. LootFast đang xem xét.',
  REVIEW_NOT_ALLOWED: 'Đây là đánh giá của bạn nên không báo cáo được.',
  REVIEW_NOT_FOUND: 'Đánh giá này không còn hiển thị.',
  VALIDATION_FAILED: `Chọn một lý do; ghi chú tối đa ${REPORT_NOTE_MAX_LENGTH} ký tự.`,
  ACCOUNT_LOCKED: 'Tài khoản đang bị khoá nên chưa gửi báo cáo được.',
  REPORT_RATE_LIMITED: 'Bạn gửi báo cáo hơi nhanh. Chờ một lúc rồi thử lại.',
};

export function toReviewReportErrorMessage(error: unknown): string {
  if (error instanceof ApiException) {
    return MESSAGES[error.code] ?? 'Không gửi được báo cáo. Vui lòng thử lại.';
  }

  return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
}
