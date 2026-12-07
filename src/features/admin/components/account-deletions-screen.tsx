import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyCard } from '@/components/ui/empty-card';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { TabHeader } from '@/components/ui/tab-header';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  DUE_SOON_DAYS,
  ROLE_LABEL,
  SOURCE_LABEL,
  getDueState,
  usePendingDeletions,
  type AdminDeletionItemDto,
} from '@/features/admin/api/account-deletions';
import { toAccountDeletionAdminErrorMessage } from '@/features/admin/api/admin-error-messages';
import { AdminIcons } from '@/features/admin/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/format';

function shortDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : formatShortDate(date);
}

/** Hàng chờ xóa tài khoản: yêu cầu PENDING, hạn gần nhất ở trên, quá hạn / sắp quá hạn được tô. */
export function AccountDeletionsScreen() {
  const theme = useTheme();
  const [now] = useState(() => new Date());
  const pending = usePendingDeletions();
  const items = pending.data ?? [];
  const urgentCount = items.filter((item) => getDueState(item.dueAt, now).urgent).length;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader
        onBack={() => router.navigate('/admin/manage')}
        subtitle="Yêu cầu đang chờ, hạn gần nhất ở trên"
        title="Yêu cầu xóa tài khoản"
        variant="admin"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void pending.refetch()}
            refreshing={pending.isRefetching}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          {pending.isPending ? (
            <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />
          ) : pending.isError ? (
            <ErrorState
              message={toAccountDeletionAdminErrorMessage(pending.error)}
              onRetry={() => void pending.refetch()}
              retrying={pending.isRefetching}
            />
          ) : items.length === 0 ? (
            <EmptyCard
              description="Khi người dùng gửi yêu cầu xóa tài khoản (trong app hoặc trên web), yêu cầu sẽ hiện ở đây."
              title="Không có yêu cầu nào đang chờ"
            />
          ) : (
            <>
              <AppText tone="textSecondary" variant="bodySm">
                {items.length} yêu cầu đang chờ
                {urgentCount > 0
                  ? `, ${urgentCount} yêu cầu quá hạn hoặc còn dưới ${DUE_SOON_DAYS} ngày.`
                  : '.'}{' '}
                Phải xử lý trong 30 ngày kể từ lúc gửi.
              </AppText>
              {items.map((item) => (
                <DeletionRow key={item.id} item={item} now={now} />
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function DeletionRow({ item, now }: { item: AdminDeletionItemDto; now: Date }) {
  const theme = useTheme();
  const due = getDueState(item.dueAt, now);
  const roles = item.roles
    .filter((role) => role !== 'ADMIN' && role !== 'STAFF')
    .map((role) => ROLE_LABEL[role] ?? role)
    .join(', ');

  return (
    <Card
      accessibilityLabel={`Yêu cầu xóa ${item.email}, ${due.label}. Mở chi tiết`}
      gap="sm"
      onPress={() =>
        router.navigate({ pathname: '/admin/account-deletions/[id]', params: { id: item.id } })
      }
      style={due.tone === 'danger' ? { borderColor: theme.danger } : undefined}
    >
      <View style={styles.row}>
        <AppText numberOfLines={1} style={styles.email} weight="bold">
          {item.email}
        </AppText>
        <Badge label={due.label} size="sm" tone={due.tone} />
        <Icon name={AdminIcons.chevronRight} color={theme.textSecondary} size={16} />
      </View>
      <AppText tone="textSecondary" variant="footnote">
        Gửi {shortDate(item.requestedAt)} · Hạn {shortDate(item.dueAt)} ·{' '}
        {SOURCE_LABEL[item.source]}
        {roles ? ` · ${roles}` : ''}
      </AppText>
      {item.blockerCount > 0 ? (
        <AppText tone="danger" variant="footnote" weight="bold">
          Còn {item.blockerCount} việc chưa xong, chưa duyệt xóa được
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 120 },
  body: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.md,
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  loader: { marginTop: Spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  email: { flex: 1, minWidth: 0 },
  queueCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  queueCopy: { flex: 1, gap: Spacing.xxs },
});

/** Lối vào hàng chờ xóa tài khoản, đặt đầu tab Quản lý; tô đỏ khi có yêu cầu quá hạn/sắp hạn. */
export function DeletionQueueCard() {
  const theme = useTheme();
  const [now] = useState(() => new Date());
  const pending = usePendingDeletions();
  const items = pending.data ?? [];
  const urgentCount = items.filter((item) => getDueState(item.dueAt, now).urgent).length;

  const summary = pending.isPending
    ? 'Đang tải…'
    : pending.isError
      ? 'Chưa tải được, bấm để thử lại'
      : items.length === 0
        ? 'Không có yêu cầu nào đang chờ'
        : `${items.length} yêu cầu đang chờ${urgentCount > 0 ? `, ${urgentCount} cần xử lý gấp` : ''}`;

  return (
    <Card
      accessibilityLabel={`Yêu cầu xóa tài khoản. ${summary}`}
      onPress={() => router.navigate('/admin/account-deletions')}
      style={[styles.queueCard, urgentCount > 0 && { borderColor: theme.danger }]}
    >
      <View style={styles.queueCopy}>
        <AppText weight="bold">Yêu cầu xóa tài khoản</AppText>
        <AppText tone={urgentCount > 0 ? 'danger' : 'textSecondary'} variant="bodySm">
          {summary}
        </AppText>
      </View>
      <Icon name={AdminIcons.chevronRight} color={theme.textSecondary} size={18} />
    </Card>
  );
}
