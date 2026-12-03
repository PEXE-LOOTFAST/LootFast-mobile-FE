import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { EmptyCard } from '@/components/ui/empty-card';
import { ErrorState } from '@/components/ui/error-state';
import { InlineAlert } from '@/components/ui/inline-alert';
import { Radius, Spacing } from '@/constants/theme';
import { toReviewReportAdminErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  useOpenReviewReports,
  useResolveReviewReport,
  type ReportedReviewDto,
  type ReviewReportAction,
} from '@/features/admin/api/review-reports';
import {
  REVIEW_REPORT_REASON_LABEL,
  type ReviewReportReason,
} from '@/features/review/api/review-reports';
import { StarRating } from '@/features/review/components/star-rating';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, formatTimeOfDay } from '@/lib/format';
import { showToast } from '@/lib/toast';

/** Số ghi chú của người báo cáo hiện trên thẻ; đủ để hiểu vấn đề mà thẻ không quá dài. */
const MAX_NOTES = 3;

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : `${formatTimeOfDay(date)} · ${formatShortDate(date)}`;
}

/** Các đánh giá đang bị báo cáo, mỗi thẻ có hai nút Ẩn đánh giá / Bỏ qua. */
export function ReviewReportsPanel() {
  const theme = useTheme();
  const reports = useOpenReviewReports();
  const resolve = useResolveReviewReport();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = (reports.data?.pages ?? []).flatMap((page) => page.items);
  const total = reports.data?.pages[0]?.totalElements ?? 0;

  const run = (item: ReportedReviewDto, action: ReviewReportAction) => {
    setActionError(null);
    setBusyId(item.reviewId);
    resolve.mutate(
      { reviewId: item.reviewId, action },
      {
        onSuccess: (result) =>
          showToast(
            action === 'HIDE_REVIEW'
              ? `Đã ẩn đánh giá và đóng ${result.resolvedReports} báo cáo`
              : `Đã bỏ qua ${result.resolvedReports} báo cáo, đánh giá vẫn hiển thị`,
            { tone: 'success' },
          ),
        onError: (error) => setActionError(toReviewReportAdminErrorMessage(error)),
        onSettled: () => setBusyId(null),
      },
    );
  };

  const confirmHide = (item: ReportedReviewDto) =>
    confirmAction({
      title: 'Ẩn đánh giá này?',
      message:
        'Khách sẽ không còn thấy đánh giá này ở trang quán và chi tiết deal. Mọi báo cáo của nó được đóng lại.',
      confirmLabel: 'Ẩn đánh giá',
      isDestructive: true,
      onConfirm: () => run(item, 'HIDE_REVIEW'),
    });

  const confirmDismiss = (item: ReportedReviewDto) =>
    confirmAction({
      title: 'Bỏ qua báo cáo?',
      message: 'Đánh giá vẫn hiển thị như cũ. Các báo cáo hiện có được đóng lại.',
      confirmLabel: 'Bỏ qua',
      onConfirm: () => run(item, 'DISMISS'),
    });

  if (reports.isPending) {
    return <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />;
  }

  if (reports.isError) {
    return (
      <ErrorState
        message={toReviewReportAdminErrorMessage(reports.error)}
        onRetry={() => void reports.refetch()}
        retrying={reports.isRefetching}
      />
    );
  }

  return (
    <View style={styles.list}>
      <AppText tone="textSecondary" variant="bodySm">
        {total > 0
          ? `${total} đánh giá đang chờ xử lý, đánh giá bị báo cáo gần nhất ở trên.`
          : 'Báo cáo đánh giá từ người dùng sẽ hiện ở đây.'}
      </AppText>

      {actionError ? <InlineAlert message={actionError} /> : null}

      {items.length === 0 ? (
        <EmptyCard
          description="Khi người dùng báo cáo một đánh giá công khai, nó sẽ xuất hiện tại đây."
          title="Không có báo cáo nào đang mở"
        />
      ) : (
        items.map((item) => (
          <ReportedReviewCard
            key={item.reviewId}
            busy={busyId === item.reviewId}
            item={item}
            onDismiss={() => confirmDismiss(item)}
            onHide={() => confirmHide(item)}
          />
        ))
      )}

      {reports.hasNextPage ? (
        <BrandButton
          loading={reports.isFetchingNextPage}
          onPress={() => void reports.fetchNextPage()}
          variant="outline"
        >
          Tải thêm
        </BrandButton>
      ) : null}
    </View>
  );
}

type ReportedReviewCardProps = {
  item: ReportedReviewDto;
  busy: boolean;
  onHide: () => void;
  onDismiss: () => void;
};

function ReportedReviewCard({ item, busy, onHide, onDismiss }: ReportedReviewCardProps) {
  const theme = useTheme();
  const review = item.review.review;
  const reasons = Object.entries(item.reasons) as [ReviewReportReason, number][];
  const notes = item.reports.filter((report) => report.note?.trim()).slice(0, MAX_NOTES);

  return (
    <Card gap="md">
      <View style={styles.headerRow}>
        <Badge label={`${item.reportCount} lượt báo cáo`} size="sm" tone="danger" />
        <AppText tone="textSecondary" variant="footnote">
          Gần nhất {formatDateTime(item.lastReportedAt)}
        </AppText>
      </View>

      <View style={styles.reasons}>
        {reasons.map(([reason, count]) => (
          <Badge
            key={reason}
            label={`${REVIEW_REPORT_REASON_LABEL[reason] ?? reason} · ${count}`}
            size="sm"
            tone="neutral"
          />
        ))}
      </View>

      <View style={[styles.quote, { backgroundColor: theme.background }]}>
        <View style={styles.headerRow}>
          <AppText numberOfLines={1} style={styles.author} weight="bold">
            {review.authorName.trim() || 'Khách hàng'}
          </AppText>
          <StarRating size={12} value={review.rating} />
          <AppText tone="textSecondary" variant="footnote">
            {formatDateTime(review.createdAt)}
          </AppText>
        </View>
        <AppText style={styles.comment}>
          {review.comment?.trim() || '(Chỉ chấm sao, không có nhận xét)'}
        </AppText>
        {review.merchantReply ? (
          <AppText tone="textSecondary" variant="bodySm">
            Quán phản hồi: {review.merchantReply}
          </AppText>
        ) : null}
        {item.review.hidden ? <Badge label="Đang bị ẩn" size="sm" tone="neutral" /> : null}
      </View>

      {notes.length > 0 ? (
        <View style={styles.notes}>
          <AppText tone="textSecondary" variant="caption" weight="bold">
            GHI CHÚ CỦA NGƯỜI BÁO CÁO
          </AppText>
          {notes.map((report) => (
            <AppText key={`${report.reporterId}-${report.createdAt}`} variant="bodySm">
              • {REVIEW_REPORT_REASON_LABEL[report.reason] ?? report.reason}: {report.note}
            </AppText>
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <BrandButton disabled={busy} onPress={onDismiss} style={styles.action} variant="outline">
          Bỏ qua
        </BrandButton>
        <BrandButton loading={busy} onPress={onHide} style={styles.action} variant="danger">
          Ẩn đánh giá
        </BrandButton>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: Spacing.xxl },
  list: { gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.sm },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  quote: { gap: Spacing.xs, borderRadius: Radius.md, padding: Spacing.md },
  author: { flexShrink: 1 },
  comment: { lineHeight: 20 },
  notes: { gap: Spacing.xs },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  action: { flex: 1, paddingHorizontal: Spacing.md },
});
