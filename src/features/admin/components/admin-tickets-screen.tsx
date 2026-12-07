import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyCard } from '@/components/ui/empty-card';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { toTicketErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  TICKET_CATEGORY_LABEL,
  TICKET_ORIGIN_LABEL,
  TICKET_STATUS_LABEL,
  useAdminTickets,
  type AdminTicketDto,
  type TicketStatus,
} from '@/features/admin/api/tickets';
import { AdminHeader } from '@/features/admin/components/admin-header';
import { AdminIcons } from '@/features/admin/constants/icons';
import { useProfile } from '@/features/profile/api/use-profile';
import { usePermissions } from '@/hooks/use-permissions';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate, formatTimeOfDay } from '@/lib/format';

type Filter = { id: string; label: string; status: TicketStatus | null; adminOnly?: boolean };

const ALL: Filter = { id: 'all', label: 'Tất cả', status: null };

const FILTERS: Filter[] = [
  ALL,
  { id: 'new', label: 'Chờ nhận', status: 'NEW' },
  { id: 'progress', label: 'Đang xử lý', status: 'IN_PROGRESS' },
  // Nhân viên không thấy ticket đã chuyển admin (backend ẩn khỏi hàng đợi của họ).
  { id: 'escalated', label: 'Chuyển admin', status: 'ESCALATED', adminOnly: true },
  { id: 'done', label: 'Đã đóng', status: 'DONE' },
];

export const TICKET_STATUS_TONE: Record<TicketStatus, BadgeTone> = {
  NEW: 'accent',
  ACKNOWLEDGED: 'primarySoft',
  IN_PROGRESS: 'primary',
  ESCALATED: 'danger',
  DONE: 'neutral',
};

export function ticketDateTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : `${formatTimeOfDay(date)} · ${formatShortDate(date)}`;
}

/** "Bạn đang xử lý" / "Đang xử lý: Lan" / "Chưa ai nhận", để cả nhóm biết ticket đang ở tay ai. */
export function describeAssignee(ticket: AdminTicketDto, myId: string | undefined) {
  if (!ticket.assigneeId) return null;
  const isMine = Boolean(myId) && ticket.assigneeId === myId;
  const name = ticket.assigneeName || 'Nhân viên';
  if (ticket.ticket.status === 'DONE') return isMine ? 'Bạn đã xử lý' : `Đã xử lý: ${name}`;

  return isMine ? 'Bạn đang xử lý' : `Đang xử lý: ${name}`;
}

/** Hàng đợi ticket hỗ trợ của khu quản trị (nhân viên và admin dùng chung). */
export function AdminTicketsScreen() {
  const theme = useTheme();
  const { can } = usePermissions();
  const [today] = useState(() => new Date());
  const [filterId, setFilterId] = useState('all');
  const filters = FILTERS.filter((f) => !f.adminOnly || can('SUPPORT_TICKET_ADMIN_QUEUE'));
  const filter = filters.find((f) => f.id === filterId) ?? ALL;
  const tickets = useAdminTickets(filter.status);
  const profile = useProfile(true);
  const myId = profile.data?.publicId;
  const items = (tickets.data?.pages ?? []).flatMap((page) => page.items);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <AdminHeader title="Hỗ trợ" date={today} />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void tickets.refetch()}
            refreshing={tickets.isRefetching && !tickets.isFetchingNextPage}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <ScrollView
            horizontal
            contentContainerStyle={styles.filters}
            showsHorizontalScrollIndicator={false}
          >
            {filters.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                onPress={() => setFilterId(item.id)}
                role="tab"
                selected={item.id === filter.id}
                size="sm"
              />
            ))}
          </ScrollView>

          {tickets.isPending ? (
            <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />
          ) : tickets.isError ? (
            <ErrorState
              message={toTicketErrorMessage(tickets.error)}
              onRetry={() => void tickets.refetch()}
              retrying={tickets.isRefetching}
            />
          ) : items.length === 0 ? (
            <EmptyCard
              description={
                filter.status === 'NEW'
                  ? 'Ticket mới của người mua và người bán sẽ hiện ở đây để nhận xử lý.'
                  : 'Đổi bộ lọc hoặc kéo xuống để tải lại.'
              }
              title="Không có ticket nào"
            />
          ) : (
            items.map((item) => <TicketRow key={item.ticket.ticketId} item={item} myId={myId} />)
          )}

          {tickets.hasNextPage ? (
            <BrandButton
              loading={tickets.isFetchingNextPage}
              onPress={() => void tickets.fetchNextPage()}
              variant="outline"
            >
              Tải thêm
            </BrandButton>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function TicketRow({ item, myId }: { item: AdminTicketDto; myId: string | undefined }) {
  const theme = useTheme();
  const { ticket } = item;
  const assignee = describeAssignee(item, myId);
  const isMine = Boolean(myId) && item.assigneeId === myId && ticket.status !== 'DONE';

  return (
    <Card
      accessibilityLabel={`${ticket.title}, ${TICKET_STATUS_LABEL[ticket.status]}. Mở chi tiết`}
      gap="sm"
      onPress={() =>
        router.navigate({ pathname: '/admin/ticket/[id]', params: { id: ticket.ticketId } })
      }
      style={isMine ? { borderColor: theme.primary } : undefined}
    >
      <View style={styles.row}>
        <AppText numberOfLines={1} style={styles.title} weight="bold">
          {ticket.title}
        </AppText>
        <Badge
          label={TICKET_STATUS_LABEL[ticket.status]}
          size="sm"
          tone={TICKET_STATUS_TONE[ticket.status]}
        />
        <Icon name={AdminIcons.chevronRight} color={theme.textSecondary} size={16} />
      </View>
      <AppText tone="textSecondary" variant="footnote">
        {TICKET_CATEGORY_LABEL[ticket.category]} · {TICKET_ORIGIN_LABEL[ticket.origin]} ·{' '}
        {ticketDateTime(ticket.createdAt)}
      </AppText>
      <AppText
        tone={isMine ? 'primary' : 'textSecondary'}
        variant="footnote"
        weight={assignee ? 'bold' : undefined}
      >
        {assignee ?? 'Chưa ai nhận'}
        {item.adminQueue && ticket.status !== 'DONE' ? ' · Hàng đợi admin' : ''}
      </AppText>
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
  filters: { gap: Spacing.sm },
  loader: { marginTop: Spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { flex: 1, minWidth: 0 },
});
