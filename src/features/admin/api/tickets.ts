import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api-client';
import type { PagedResponse } from '@/types/api';

/** Mới → Đã nhận → Đang xử lý → (Chuyển admin) → Xong (TicketStatus của backend). */
export type TicketStatus = 'NEW' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'ESCALATED' | 'DONE';
export type TicketOutcome = 'RESOLVED' | 'REJECTED';
export type TicketCategory =
  | 'PAYMENT_DISPUTE'
  | 'OUT_OF_STOCK'
  | 'WRONG_DESCRIPTION'
  | 'CLOSED_EARLY'
  | 'STAFF_COMPLAINT'
  | 'OTHER';
export type TicketOrigin = 'BUYER' | 'MERCHANT' | 'SYSTEM';

/** Khớp TicketResponse: ticket như người mở ticket thấy. */
export type TicketDto = {
  ticketId: string;
  origin: TicketOrigin;
  category: TicketCategory;
  orderId: string | null;
  storeId: string | null;
  title: string;
  description: string;
  evidenceImageUrl: string | null;
  status: TicketStatus;
  outcome: TicketOutcome | null;
  resolutionNote: string | null;
  createdAt: string;
};

/** Khớp AdminTicketResponse: thêm người đang giữ và lý do chuyển admin. */
export type AdminTicketDto = {
  ticket: TicketDto;
  /** Ticket thuộc hàng đợi chỉ admin xử lý (tranh chấp tiền, khiếu nại nhân viên, đã chuyển admin). */
  adminQueue: boolean;
  assigneeId: string | null;
  assigneeName: string | null;
  acknowledgedAt: string | null;
  escalationReason: string | null;
  escalatedAt: string | null;
};

export type TicketEventAction =
  | 'CREATED'
  | 'ACKNOWLEDGED'
  | 'STARTED'
  | 'ESCALATED'
  | 'RELEASED'
  | 'COMPLETED'
  | 'NOTE'
  | 'STATUS_CHANGED'
  | 'RESOLVED'
  | 'REJECTED'
  | 'CLOSED';

export type TicketDetailDto = {
  ticket: AdminTicketDto;
  history: { action: TicketEventAction; note: string | null; createdAt: string }[];
};

/** Backend giới hạn lý do chuyển admin 1000 ký tự (TicketEscalationRequest). */
export const ESCALATION_REASON_MAX = 1000;
/** Backend giới hạn ghi chú khi đóng 2000 ký tự (TicketDecisionRequest). */
export const RESOLUTION_NOTE_MAX = 2000;

const PAGE_SIZE = 20;
const QUERY_KEY = ['admin', 'tickets'];

/** Hàng đợi ticket mới nhất trước; `status` null là mọi trạng thái tài khoản được xem. */
export function useAdminTickets(status: TicketStatus | null) {
  return useInfiniteQuery({
    queryKey: [...QUERY_KEY, 'list', status ?? 'ALL'],
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams({ page: String(pageParam), size: String(PAGE_SIZE) });
      if (status) query.set('status', status);

      return apiRequest<PagedResponse<AdminTicketDto>>(`/admin/tickets?${query.toString()}`);
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined,
    // Nhiều người cùng xử lý một hàng đợi: mở lại tab là phải thấy ai vừa nhận ticket nào.
    refetchOnMount: 'always',
  });
}

export function useTicketDetail(id: string | undefined) {
  return useQuery({
    enabled: Boolean(id),
    queryKey: [...QUERY_KEY, 'detail', id],
    queryFn: () => apiRequest<TicketDetailDto>(`/admin/tickets/${id}`),
    refetchOnMount: 'always',
  });
}

const post = (id: string, action: string, body?: unknown) =>
  apiRequest<AdminTicketDto>(`/admin/tickets/${id}/${action}`, { method: 'POST', body });

function useTicketAction<TVariables>(request: (variables: TVariables) => Promise<AdminTicketDto>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: request,
    // Thành công hay bị người khác nhận trước (409) thì hàng đợi và chi tiết đều phải đọc lại.
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

/**
 * Nhận xử lý: ghi người nhận rồi chuyển luôn sang Đang xử lý. Backend tách hai bước (acknowledge,
 * start) nhưng với người làm thì bấm nhận là bắt đầu làm, nên app gộp lại cho khỏi thêm một nút.
 * Ticket đã nhận từ trước (ACKNOWLEDGED) thì chỉ còn bước bắt đầu.
 */
export function useClaimTicket() {
  return useTicketAction(async (ticket: AdminTicketDto) => {
    const id = ticket.ticket.ticketId;
    if (ticket.ticket.status === 'NEW') await post(id, 'acknowledge');

    return post(id, 'start');
  });
}

/** Chuyển admin: bắt buộc lý do; backend gửi mail cho admin và ticket rời hàng đợi nhân viên. */
export function useEscalateTicket() {
  return useTicketAction(({ id, reason }: { id: string; reason: string }) =>
    post(id, 'escalate', { reason }),
  );
}

/** Trả ticket đang giữ về hàng đợi để người khác nhận. */
export function useReleaseTicket() {
  return useTicketAction((id: string) => post(id, 'release'));
}

/**
 * Đóng ticket với kết quả và ghi chú (người mở ticket đọc được ghi chú này). Backend chỉ cho đóng
 * ticket đang xử lý hoặc đã chuyển admin; ticket mới chỉ "đã nhận" thì bắt đầu trước rồi đóng.
 */
export function useCompleteTicket() {
  return useTicketAction(
    async ({
      ticket,
      outcome,
      note,
    }: {
      ticket: AdminTicketDto;
      outcome: TicketOutcome;
      note: string;
    }) => {
      const id = ticket.ticket.ticketId;
      if (ticket.ticket.status === 'ACKNOWLEDGED') await post(id, 'start');

      return post(id, 'complete', { outcome, note });
    },
  );
}

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  NEW: 'Chờ nhận',
  ACKNOWLEDGED: 'Đã nhận',
  IN_PROGRESS: 'Đang xử lý',
  ESCALATED: 'Đã chuyển admin',
  DONE: 'Đã đóng',
};

export const TICKET_CATEGORY_LABEL: Record<TicketCategory, string> = {
  PAYMENT_DISPUTE: 'Tranh chấp thanh toán',
  OUT_OF_STOCK: 'Hết món',
  WRONG_DESCRIPTION: 'Món không đúng mô tả',
  CLOSED_EARLY: 'Quán đóng cửa sớm',
  STAFF_COMPLAINT: 'Khiếu nại nhân viên',
  OTHER: 'Khác',
};

export const TICKET_ORIGIN_LABEL: Record<TicketOrigin, string> = {
  BUYER: 'Người mua',
  MERCHANT: 'Người bán',
  SYSTEM: 'Hệ thống',
};

export const TICKET_OUTCOME_LABEL: Record<TicketOutcome, string> = {
  RESOLVED: 'Đã giải quyết',
  REJECTED: 'Từ chối',
};

export const TICKET_EVENT_LABEL: Record<TicketEventAction, string> = {
  CREATED: 'Tạo ticket',
  ACKNOWLEDGED: 'Nhận xử lý',
  STARTED: 'Bắt đầu xử lý',
  ESCALATED: 'Chuyển admin',
  RELEASED: 'Trả về hàng đợi',
  COMPLETED: 'Đóng ticket',
  NOTE: 'Ghi chú',
  STATUS_CHANGED: 'Đổi trạng thái',
  RESOLVED: 'Đã giải quyết',
  REJECTED: 'Từ chối',
  CLOSED: 'Đóng ticket',
};
