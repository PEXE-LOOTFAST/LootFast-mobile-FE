import { focusManager, MutationCache, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { ApiException } from '@/lib/api-client';

/** Yêu cầu xóa tài khoản của chính người dùng (GET /me/account-deletion-request). */
export const ACCOUNT_DELETION_QUERY_KEY = ['account-deletion'] as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Mạng di động hay chập chờn nên vẫn retry, nhưng chỉ 1 lần —
      // mặc định 3 lần khiến người dùng chờ khá lâu mới thấy thông báo lỗi.
      retry: 1,
    },
  },
  mutationCache: new MutationCache({
    onError: (error) => {
      // Backend chặn đặt đơn và đăng deal khi tài khoản đang chờ xóa. Gặp lỗi này ở bất kỳ màn nào
      // thì đọc lại yêu cầu xóa, để banner "đang chờ xóa" và màn chặn đăng deal hiện ra ngay.
      if (error instanceof ApiException && error.code === 'ACCOUNT_DELETION_PENDING') {
        void queryClient.invalidateQueries({ queryKey: ACCOUNT_DELETION_QUERY_KEY });
      }
    },
  }),
});

// Trên web React Query tự biết tab được mở lại; trên máy thì phải báo theo AppState. Nhờ vậy quay lại
// app là dữ liệu cũ (đơn, thông báo) được tải lại ngay, và các truy vấn tự làm mới định kỳ tạm dừng
// khi app chạy nền thay vì tốn pin và dữ liệu.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (state) => {
      handleFocus(state === 'active');
    });

    return () => subscription.remove();
  });
}
