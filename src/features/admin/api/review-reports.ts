import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import type { ReviewReportReason } from '@/features/review/api/review-reports';
import type { ManagedReviewDto } from '@/features/review/api/reviews';
import { apiRequest } from '@/lib/api-client';
import type { PagedResponse } from '@/types/api';

export type ReviewReportAction = 'HIDE_REVIEW' | 'DISMISS';

/** Khớp ReviewReportDtos.ReportedReview: một đánh giá bị báo cáo, gom mọi báo cáo đang mở. */
export type ReportedReviewDto = {
  reviewId: string;
  review: ManagedReviewDto;
  reportCount: number;
  /** Số lượt báo cáo theo từng lý do. */
  reasons: Partial<Record<ReviewReportReason, number>>;
  firstReportedAt: string;
  lastReportedAt: string;
  reports: {
    reporterId: string;
    reason: ReviewReportReason;
    note: string | null;
    createdAt: string;
  }[];
};

/** Backend chặn size ở 50 (@Max(50)). */
const PAGE_SIZE = 20;
const QUERY_KEY = ['admin', 'review-reports'];

/** Đánh giá có báo cáo đang mở, đánh giá bị báo cáo gần nhất lên đầu. */
export function useOpenReviewReports() {
  return useInfiniteQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams({
        status: 'OPEN',
        page: String(pageParam),
        size: String(PAGE_SIZE),
      });

      return apiRequest<PagedResponse<ReportedReviewDto>>(
        `/admin/review-reports?${query.toString()}`,
      );
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined,
    // Mở tab là thấy báo cáo mới nhất, không đọc bản cũ từ lần xem trước.
    refetchOnMount: 'always',
  });
}

/** HIDE_REVIEW ẩn đánh giá rồi đóng mọi báo cáo của nó; DISMISS chỉ đóng báo cáo. */
export function useResolveReviewReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewId, action }: { reviewId: string; action: ReviewReportAction }) =>
      apiRequest<{ reviewId: string; reviewHidden: boolean; resolvedReports: number }>(
        `/admin/review-reports/${reviewId}/resolve`,
        { method: 'POST', body: { action } },
      ),
    // Xử lý xong (hay đã bị admin khác xử lý) thì báo cáo đều rời hàng chờ: tải lại danh sách.
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
    // Đánh giá bị ẩn thì danh sách công khai của quán và điểm trung bình cũng đổi.
    onSuccess: (result) => {
      if (!result.reviewHidden) return;
      void queryClient.invalidateQueries({ queryKey: ['reviews', 'store'] });
    },
  });
}
