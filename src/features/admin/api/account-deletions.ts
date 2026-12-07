import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AccountDeletionStatus } from '@/features/account-deletion/api/account-deletion';
import { apiRequest } from '@/lib/api-client';
import type { PagedResponse } from '@/types/api';

export type DeletionSource = 'APP' | 'WEB';

/** Khớp AdminAccountDeletionResponses.Item (GET /admin/account-deletions). */
export type AdminDeletionItemDto = {
  id: string;
  status: AccountDeletionStatus;
  source: DeletionSource;
  requestedAt: string;
  dueAt: string;
  handledAt: string | null;
  userId: string;
  email: string;
  roles: string[];
  /** Chỉ tính cho yêu cầu PENDING. */
  blockerCount: number;
  blockerTypes: string[];
};

/** Một việc còn dở khiến chưa xóa được tài khoản; description backend viết sẵn tiếng Việt. */
export type DeletionBlockerDto = { type: string; count: number; description: string };

/** Khớp AdminAccountDeletionResponses.Detail (GET /admin/account-deletions/{id}). */
export type AdminDeletionDetailDto = {
  id: string;
  status: AccountDeletionStatus;
  source: DeletionSource;
  reason: string | null;
  requestedAt: string;
  dueAt: string;
  handledAt: string | null;
  handledBy: string | null;
  rejectReason: string | null;
  account: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    status: string;
    locked: boolean;
    createdAt: string;
  };
  roles: string[];
  blockers: DeletionBlockerDto[];
};

/** Backend chặn size ở 50 (@Max(50)). */
const PAGE_SIZE = 50;
/** Chặn trên số trang đọc liền một lượt; hàng chờ xóa thực tế chỉ vài yêu cầu. */
const MAX_PAGES = 10;
const QUERY_KEY = ['admin', 'account-deletions'];

/** Backend giới hạn lý do từ chối 500 ký tự (AccountDeletionRequests.Reject). */
export const DELETION_REJECT_REASON_MAX = 500;

/**
 * Mọi yêu cầu đang chờ, sắp theo hạn xử lý gần nhất trước. Backend trả mới nhất trước nên phải đọc
 * hết các trang rồi mới sắp lại được; nếu không, yêu cầu sắp quá hạn có thể nằm ở trang sau.
 */
export function usePendingDeletions(enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...QUERY_KEY, 'PENDING'],
    queryFn: async () => {
      const items: AdminDeletionItemDto[] = [];
      for (let page = 0; page < MAX_PAGES; page++) {
        const query = new URLSearchParams({
          status: 'PENDING',
          page: String(page),
          size: String(PAGE_SIZE),
        });
        const result = await apiRequest<PagedResponse<AdminDeletionItemDto>>(
          `/admin/account-deletions?${query.toString()}`,
        );
        items.push(...result.items);
        if (page + 1 >= result.totalPages) break;
      }

      return items.sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
    },
    refetchOnMount: 'always',
  });
}

export function useDeletionDetail(id: string | undefined) {
  return useQuery({
    enabled: Boolean(id),
    queryKey: [...QUERY_KEY, 'detail', id],
    queryFn: () => apiRequest<AdminDeletionDetailDto>(`/admin/account-deletions/${id}`),
    refetchOnMount: 'always',
  });
}

function useDeletionDecision<TVariables>(
  request: (variables: TVariables) => Promise<AdminDeletionDetailDto>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: request,
    // Thành công hay bị admin khác xử lý trước (409) thì danh sách và chi tiết đều phải đọc lại.
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

/** Duyệt: backend ẩn danh hoá tài khoản; còn blocker thì trả 409 DELETION_BLOCKED. */
export function useApproveDeletion() {
  return useDeletionDecision((id: string) =>
    apiRequest<AdminDeletionDetailDto>(`/admin/account-deletions/${id}/approve`, {
      method: 'POST',
    }),
  );
}

/** Từ chối: bắt buộc lý do, backend gửi email lý do cho người dùng. */
export function useRejectDeletion() {
  return useDeletionDecision(({ id, reason }: { id: string; reason: string }) =>
    apiRequest<AdminDeletionDetailDto>(`/admin/account-deletions/${id}/reject`, {
      method: 'POST',
      body: { reason },
    }),
  );
}

const DAY_MS = 86_400_000;
/** Còn từ chừng này ngày trở xuống thì coi là sắp quá hạn. */
export const DUE_SOON_DAYS = 7;

export type DueState = { tone: 'danger' | 'accent' | 'neutral'; label: string; urgent: boolean };

/** Nhãn hạn xử lý: quá hạn (đỏ), còn ≤ 7 ngày (cam), còn lâu (xám). */
export function getDueState(dueAt: string, now: Date): DueState {
  const diff = Date.parse(dueAt) - now.getTime();
  if (Number.isNaN(diff)) return { tone: 'neutral', label: 'Không rõ hạn', urgent: false };
  if (diff <= 0) {
    const overdue = Math.max(1, Math.ceil(-diff / DAY_MS));
    return { tone: 'danger', label: `Quá hạn ${overdue} ngày`, urgent: true };
  }

  const days = Math.ceil(diff / DAY_MS);
  return days <= DUE_SOON_DAYS
    ? { tone: 'accent', label: `Còn ${days} ngày`, urgent: true }
    : { tone: 'neutral', label: `Còn ${days} ngày`, urgent: false };
}

export const ROLE_LABEL: Record<string, string> = {
  BUYER: 'Người mua',
  MERCHANT: 'Người bán',
  ADMIN: 'Quản trị',
  STAFF: 'Nhân viên',
};

export const SOURCE_LABEL: Record<DeletionSource, string> = {
  APP: 'Gửi trong app',
  WEB: 'Gửi qua trang web',
};
