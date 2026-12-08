import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { EmptyCard } from '@/components/ui/empty-card';
import { ErrorState } from '@/components/ui/error-state';
import { Spacing } from '@/constants/theme';
import { toStaffErrorMessage } from '@/features/admin/api/admin-error-messages';
import { describeAuditEntry, useStaffAuditLog } from '@/features/admin/api/staff';
import { formatDateTime } from '@/features/admin/format';
import { useTheme } from '@/hooks/use-theme';

type StaffAuditLogProps = {
  /** Lọc theo một nhân viên; bỏ trống là nhật ký của mọi nhân viên. */
  actorId?: string;
};

/**
 * Nhật ký thao tác của nhân viên trong khu quản trị, mới nhất trước. Backend chỉ ghi route, mã đối
 * tượng và mã phản hồi (không ghi nội dung), nên lý do hay kết quả xem ở lịch sử của từng ticket.
 */
export function StaffAuditLog({ actorId }: StaffAuditLogProps) {
  const theme = useTheme();
  const log = useStaffAuditLog(actorId);
  const entries = (log.data?.pages ?? []).flatMap((page) => page.items);

  if (log.isPending) {
    return <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />;
  }
  if (log.isError) {
    return (
      <ErrorState
        message={toStaffErrorMessage(log.error)}
        onRetry={() => void log.refetch()}
        retrying={log.isRefetching}
      />
    );
  }
  if (entries.length === 0) {
    return (
      <EmptyCard
        description="Mỗi lần nhân viên xem hay thao tác trong khu quản trị đều được ghi lại ở đây."
        title="Chưa có thao tác nào"
      />
    );
  }

  return (
    <View style={styles.list}>
      <Card gap="md">
        {entries.map((entry) => {
          const denied = entry.responseStatus >= 400;

          return (
            <View key={entry.id} style={styles.entry}>
              <View style={styles.row}>
                <AppText style={styles.action} variant="bodySm" weight="bold">
                  {describeAuditEntry(entry)}
                </AppText>
                {denied ? (
                  <Badge label={`Lỗi ${entry.responseStatus}`} size="sm" tone="danger" />
                ) : null}
              </View>
              <AppText tone="textSecondary" variant="footnote">
                {formatDateTime(entry.createdAt)}
                {actorId ? '' : ` · ${entry.actorEmail}`}
                {entry.targetId ? ` · ${entry.targetId}` : ''}
              </AppText>
            </View>
          );
        })}
      </Card>

      {log.hasNextPage ? (
        <BrandButton
          loading={log.isFetchingNextPage}
          onPress={() => void log.fetchNextPage()}
          variant="outline"
        >
          Tải thêm
        </BrandButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: Spacing.xxl },
  list: { gap: Spacing.md },
  entry: { gap: Spacing.xxs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  action: { flex: 1, minWidth: 0 },
});
