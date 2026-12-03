import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createOrderReview,
  getMyOrderReview,
  getStoreReviews,
  type CreateReviewPayload,
} from '@/features/review/api/reviews';
import { reportReview, type ReviewReportReason } from '@/features/review/api/review-reports';
import { markReviewReported, rememberOwnReview } from '@/features/review/own-reviews';
import { ApiException } from '@/lib/api-client';

const PAGE_SIZE = 5;

/** Danh sách đánh giá công khai của cửa hàng, tải thêm từng trang. */
export function useStoreReviews(merchantId: string | undefined) {
  return useInfiniteQuery({
    enabled: Boolean(merchantId),
    queryKey: ['reviews', 'store', merchantId],
    queryFn: ({ pageParam }) => getStoreReviews(merchantId as string, pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  });
}

export function useMyOrderReview(orderId: string | undefined, enabled: boolean) {
  return useQuery({
    enabled: Boolean(orderId) && enabled,
    queryKey: ['reviews', 'order', orderId],
    queryFn: async () => {
      const review = await getMyOrderReview(orderId as string);
      // Nhớ đánh giá của mình để danh sách công khai không hiện nút báo cáo trên nó.
      if (review) rememberOwnReview(review.review.reviewId);
      return review;
    },
  });
}

export function useCreateReview(orderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateReviewPayload) => createOrderReview(orderId, payload),
    onError: (error) => {
      // Đơn đã có đánh giá (gửi từ máy khác): tải lại để hiện đánh giá đó thay vì để nguyên form.
      if (error instanceof ApiException && error.code === 'REVIEW_ALREADY_EXISTS') {
        void queryClient.invalidateQueries({ queryKey: ['reviews', 'order', orderId] });
      }
    },
    onSuccess: (created) => {
      rememberOwnReview(created.review.reviewId);
      // Hiện ngay đánh giá vừa gửi, không chờ tải lại.
      queryClient.setQueryData(['reviews', 'order', orderId], created);
      void queryClient.invalidateQueries({ queryKey: ['reviews', 'store'] });
      // Điểm trung bình và số lượt đánh giá nằm trong chi tiết deal và hồ sơ cửa hàng.
      void queryClient.invalidateQueries({ queryKey: ['deal'] });
      void queryClient.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

/** Gửi báo cáo một đánh giá công khai (POST /reviews/{reviewId}/reports). */
export function useReportReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      reviewId,
      reason,
      note,
    }: {
      reviewId: string;
      reason: ReviewReportReason;
      note?: string;
    }) => reportReview(reviewId, reason, note),
    onSuccess: (_data, { reviewId }) => markReviewReported(reviewId),
    onError: (error, { reviewId }) => {
      if (!(error instanceof ApiException)) return;
      // Đã báo cáo từ trước (máy khác, lần mở app trước): coi như đã báo cáo.
      if (error.code === 'ALREADY_REPORTED') markReviewReported(reviewId);
      // Backend nhận ra đây là đánh giá của chính mình: nhớ lại để ẩn nút báo cáo.
      if (error.code === 'REVIEW_NOT_ALLOWED') rememberOwnReview(reviewId);
      // Đánh giá vừa bị ẩn: tải lại danh sách để nó biến mất.
      if (error.code === 'REVIEW_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: ['reviews', 'store'] });
      }
    },
  });
}
