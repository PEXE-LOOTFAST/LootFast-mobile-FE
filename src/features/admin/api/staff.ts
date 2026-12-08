import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api-client';
import type { PagedResponse } from '@/types/api';

export type StaffStatus = 'PENDING_PASSWORD_CHANGE' | 'ACTIVE' | 'DEACTIVATED';

/** Khớp StaffResponse (/admin/staff). Không bao giờ chứa mật khẩu tạm. */
export type StaffDto = {
  staffId: string;
  email: string;
  firstName: string;
  lastName: string;
  status: StaffStatus;
  /**
   * Email cá nhân nhận mật khẩu tạm. null: tài khoản tạo trước khi có trường này, thư đi về email
   * đăng nhập (thường không tới vì miền công ty không có hộp thư thật).
   */
  invitationEmail?: string | null;
  linkedAccount: { userId: string; email: string } | null;
  temporaryPasswordExpiresAt: string | null;
  createdAt: string;
  /** Chỉ có ở phản hồi tạo mới và gửi lại mật khẩu tạm: false là mail chưa đi, cần gửi lại. */
  invitationEmailSent: boolean | null;
};

/** Khớp StaffAuditResponse: một request của nhân viên tới /admin/** (không có body). */
export type StaffAuditDto = {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  httpMethod: string;
  route: string;
  targetId: string | null;
  responseStatus: number;
  createdAt: string;
};

export type CreateStaffPayload = {
  email: string;
  /** Email cá nhân nhận mật khẩu tạm; email đăng nhập vẫn là `email`. */
  invitationEmail: string;
  firstName: string;
  lastName: string;
  linkedAccountEmail?: string;
};

/** Email nhân viên phải thuộc miền này (StaffAccountService). */
export const STAFF_EMAIL_DOMAIN = 'lootfast.id.vn';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Lỗi của ô email nhận mật khẩu tạm, undefined là hợp lệ. Miền công ty chỉ chuyển tiếp thư qua
 * Cloudflare cho địa chỉ đã khai báo, nên không nhận địa chỉ @lootfast.id.vn ở đây.
 */
export function invitationEmailError(value: string): string | undefined {
  const email = value.trim().toLowerCase();
  if (!email) return 'Nhập email cá nhân để nhân viên nhận mật khẩu tạm.';
  if (!EMAIL_PATTERN.test(email)) return 'Nhập đúng địa chỉ email.';
  if (email.endsWith(`@${STAFF_EMAIL_DOMAIN}`)) {
    return `Địa chỉ @${STAFF_EMAIL_DOMAIN} không nhận được thư. Nhập email cá nhân, vd. Gmail.`;
  }
  return undefined;
}
/** Backend giới hạn lý do vô hiệu hóa 400 ký tự (DeactivateStaffRequest). */
export const DEACTIVATE_REASON_MAX = 400;

const QUERY_KEY = ['admin', 'staff'];

const nextPage = (lastPage: PagedResponse<unknown>) =>
  lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined;

export function useStaffList() {
  return useInfiniteQuery({
    queryKey: [...QUERY_KEY, 'list'],
    queryFn: ({ pageParam }) =>
      apiRequest<PagedResponse<StaffDto>>(`/admin/staff?page=${pageParam}&size=50`),
    initialPageParam: 0,
    getNextPageParam: nextPage,
    refetchOnMount: 'always',
  });
}

export function useStaffDetail(id: string | undefined) {
  return useQuery({
    enabled: Boolean(id),
    queryKey: [...QUERY_KEY, 'detail', id],
    queryFn: () => apiRequest<StaffDto>(`/admin/staff/${id}`),
    refetchOnMount: 'always',
  });
}

/** Nhật ký thao tác, mới nhất trước; `actorId` lọc theo một nhân viên. */
export function useStaffAuditLog(actorId?: string) {
  return useInfiniteQuery({
    queryKey: [...QUERY_KEY, 'audit', actorId ?? 'all'],
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams({ page: String(pageParam), size: '30' });
      if (actorId) query.set('actorId', actorId);

      return apiRequest<PagedResponse<StaffAuditDto>>(`/admin/staff/audit-log?${query.toString()}`);
    },
    initialPageParam: 0,
    getNextPageParam: nextPage,
    refetchOnMount: 'always',
  });
}

function useStaffMutation<TVariables>(request: (variables: TVariables) => Promise<StaffDto>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: request,
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

/** Tạo nhân viên; backend gửi mật khẩu tạm (hết hạn sau 72 giờ) tới email cá nhân nhân viên. */
export function useCreateStaff() {
  return useStaffMutation((payload: CreateStaffPayload) =>
    apiRequest<StaffDto>('/admin/staff', { method: 'POST', body: payload }),
  );
}

/**
 * Gửi mật khẩu tạm mới, chỉ khi nhân viên chưa tự đặt mật khẩu; các phiên cũ bị thu hồi.
 * `invitationEmail` thay email nhận thư đã lưu trước khi gửi.
 */
export function useResendTemporaryPassword() {
  return useStaffMutation(({ id, invitationEmail }: { id: string; invitationEmail: string }) =>
    apiRequest<StaffDto>(`/admin/staff/${id}/temporary-password`, {
      method: 'POST',
      body: { invitationEmail },
    }),
  );
}

/** Vô hiệu hóa: thu hồi mọi phiên ngay, trả ticket đang giữ về hàng đợi, giữ nguyên nhật ký. */
export function useDeactivateStaff() {
  return useStaffMutation(({ id, reason }: { id: string; reason: string }) =>
    apiRequest<StaffDto>(`/admin/staff/${id}/deactivate`, { method: 'POST', body: { reason } }),
  );
}

export const STAFF_STATUS_LABEL: Record<StaffStatus, string> = {
  PENDING_PASSWORD_CHANGE: 'Chưa đổi mật khẩu',
  ACTIVE: 'Đang hoạt động',
  DEACTIVATED: 'Đã vô hiệu hóa',
};

/** Tên thao tác dễ đọc cho các route hay gặp trong nhật ký; route lạ thì hiện nguyên văn. */
const AUDIT_ACTIONS: [method: string, pattern: RegExp, label: string][] = [
  ['GET', /\/admin\/tickets$/, 'Xem hàng đợi ticket'],
  ['GET', /\/admin\/tickets\/\{[^}]+\}$/, 'Xem chi tiết ticket'],
  ['POST', /\/admin\/tickets\/\{[^}]+\}\/acknowledge$/, 'Nhận ticket'],
  ['POST', /\/admin\/tickets\/\{[^}]+\}\/start$/, 'Bắt đầu xử lý ticket'],
  ['POST', /\/admin\/tickets\/\{[^}]+\}\/escalate$/, 'Chuyển ticket cho admin'],
  ['POST', /\/admin\/tickets\/\{[^}]+\}\/release$/, 'Trả ticket về hàng đợi'],
  ['POST', /\/admin\/tickets\/\{[^}]+\}\/complete$/, 'Đóng ticket'],
  ['GET', /\/admin\/merchant-applications/, 'Xem đơn mở quán'],
  ['POST', /\/admin\/merchant-applications\/\{[^}]+\}\/approve$/, 'Duyệt đơn mở quán'],
  ['POST', /\/admin\/merchant-applications\/\{[^}]+\}\/reject$/, 'Từ chối đơn mở quán'],
  ['GET', /\/admin\/review-reports/, 'Xem báo cáo đánh giá'],
  ['POST', /\/admin\/review-reports\/\{[^}]+\}\/resolve$/, 'Xử lý báo cáo đánh giá'],
  ['POST', /\/admin\/deal-images\/\{[^}]+\}\/remove$/, 'Gỡ ảnh deal'],
  ['POST', /\/auth\/password\/change$/, 'Đổi mật khẩu'],
  ['POST', /\/admin\/staff$/, 'Tạo nhân viên'],
  ['POST', /\/admin\/staff\/\{[^}]+\}\/temporary-password$/, 'Gửi lại mật khẩu tạm'],
  ['POST', /\/admin\/staff\/\{[^}]+\}\/deactivate$/, 'Vô hiệu hóa nhân viên'],
];

export function describeAuditEntry(entry: StaffAuditDto): string {
  const match = AUDIT_ACTIONS.find(
    ([method, pattern]) => method === entry.httpMethod && pattern.test(entry.route),
  );

  return match ? match[2] : `${entry.httpMethod} ${entry.route.replace(/^\/api\/v1/, '')}`;
}
