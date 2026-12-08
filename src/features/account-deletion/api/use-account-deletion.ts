import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelAccountDeletion,
  getMyDeletionRequest,
  requestAccountDeletion,
  type AccountDeletionRequestDto,
} from '@/features/account-deletion/api/account-deletion';
import { useAuthSession } from '@/hooks/use-auth-session';
import { isBackOfficeRole } from '@/lib/permissions';
import { ACCOUNT_DELETION_QUERY_KEY } from '@/lib/query-client';

/**
 * Chỉ tài khoản người mua/người bán mới tự xóa được; backend trả 403 cho ADMIN và STAFF nên mục
 * xóa tài khoản không hiện với tài khoản nội bộ.
 */
export function useCanRequestDeletion() {
  const { isAuthenticated, user } = useAuthSession();

  return isAuthenticated && Boolean(user) && !isBackOfficeRole(user?.roles ?? []);
}

/** Yêu cầu xóa gần nhất (null khi chưa từng gửi). Lỗi tải thì các banner chỉ im lặng không hiện. */
export function useMyDeletionRequest() {
  const enabled = useCanRequestDeletion();

  return useQuery({
    enabled,
    queryKey: ACCOUNT_DELETION_QUERY_KEY,
    queryFn: getMyDeletionRequest,
  });
}

/** Yêu cầu đang chờ xóa, hoặc null khi không có. */
export function usePendingDeletion(): AccountDeletionRequestDto | null {
  const query = useMyDeletionRequest();

  return query.data?.status === 'PENDING' ? query.data : null;
}

export function useRequestAccountDeletion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reason?: string) => requestAccountDeletion(reason),
    onSuccess: (request) => queryClient.setQueryData(ACCOUNT_DELETION_QUERY_KEY, request),
  });
}

export function useCancelAccountDeletion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelAccountDeletion,
    onSuccess: (request) => queryClient.setQueryData(ACCOUNT_DELETION_QUERY_KEY, request),
    // Yêu cầu đã được xử lý ở nơi khác (admin duyệt/từ chối): tải lại để banner theo đúng trạng thái.
    onError: () => queryClient.invalidateQueries({ queryKey: ACCOUNT_DELETION_QUERY_KEY }),
  });
}
