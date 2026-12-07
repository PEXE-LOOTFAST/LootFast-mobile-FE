import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { InlineAlert } from '@/components/ui/inline-alert';
import { TabHeader } from '@/components/ui/tab-header';
import { UiIcons } from '@/constants/icons';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  ROLE_LABEL,
  SOURCE_LABEL,
  getDueState,
  useApproveDeletion,
  useDeletionDetail,
  useRejectDeletion,
  type AdminDeletionDetailDto,
} from '@/features/admin/api/account-deletions';
import { toAccountDeletionAdminErrorMessage } from '@/features/admin/api/admin-error-messages';
import { RejectApplicationDialog } from '@/features/admin/components/reject-application-dialog';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, formatTimeOfDay } from '@/lib/format';
import { toDisplayPhone } from '@/lib/phone';
import { showToast } from '@/lib/toast';

const STATUS_LABEL: Record<AdminDeletionDetailDto['status'], string> = {
  PENDING: 'Đang chờ xử lý',
  COMPLETED: 'Đã xóa',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Người dùng đã hủy',
};

function dateTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : `${formatTimeOfDay(date)} · ${formatShortDate(date)}`;
}

const goToList = () => router.navigate('/admin/account-deletions');

export function AccountDeletionDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [now] = useState(() => new Date());
  const detail = useDeletionDetail(id);
  const approve = useApproveDeletion();
  const reject = useRejectDeletion();
  const [isRejecting, setIsRejecting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const data = detail.data;
  const isPending = data?.status === 'PENDING';
  const blocked = (data?.blockers.length ?? 0) > 0;
  const busy = approve.isPending || reject.isPending;

  const runApprove = () => {
    if (!data) return;
    setActionError(null);
    approve.mutate(data.id, {
      onSuccess: () => {
        showToast(`Đã xóa tài khoản ${data.account.email}`, { tone: 'success' });
        goToList();
      },
      onError: (error) => setActionError(toAccountDeletionAdminErrorMessage(error)),
    });
  };

  // Xác nhận hai lần: lần đầu nói rõ hậu quả, lần hai hỏi lại đúng email sẽ bị xóa.
  const confirmApprove = () => {
    if (!data) return;
    confirmAction({
      title: 'Duyệt xóa tài khoản?',
      message:
        'Dữ liệu cá nhân bị xóa, mọi phiên đăng nhập bị thu hồi, quán (nếu có) bị gỡ khỏi LootFast. Đơn hàng cũ được giữ ở dạng ẩn danh.',
      confirmLabel: 'Tiếp tục',
      isDestructive: true,
      onConfirm: () =>
        confirmAction({
          title: 'Xác nhận lần cuối',
          message: `Xóa vĩnh viễn tài khoản ${data.account.email}? Thao tác này không hoàn tác được.`,
          confirmLabel: 'Duyệt xóa',
          cancelLabel: 'Không',
          isDestructive: true,
          onConfirm: runApprove,
        }),
    });
  };

  const submitReject = (reason: string) => {
    if (!data) return;
    setActionError(null);
    reject.mutate(
      { id: data.id, reason },
      {
        onSuccess: () => {
          setIsRejecting(false);
          showToast('Đã từ chối yêu cầu và gửi lý do cho người dùng', { tone: 'success' });
          goToList();
        },
        onError: (error) => {
          setIsRejecting(false);
          setActionError(toAccountDeletionAdminErrorMessage(error));
        },
      },
    );
  };

  let content;
  if (detail.isPending) {
    content = <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />;
  } else if (detail.isError || !data) {
    content = (
      <ErrorState
        message={toAccountDeletionAdminErrorMessage(detail.error)}
        onRetry={() => void detail.refetch()}
        retrying={detail.isRefetching}
      />
    );
  } else {
    const due = getDueState(data.dueAt, now);
    const name = [data.account.firstName, data.account.lastName].filter(Boolean).join(' ');
    const roles = data.roles.map((role) => ROLE_LABEL[role] ?? role).join(', ');

    content = (
      <>
        <Card gap="sm">
          <View style={styles.row}>
            <Badge
              label={STATUS_LABEL[data.status] ?? data.status}
              size="sm"
              tone={isPending ? 'primarySoft' : 'neutral'}
            />
            {isPending ? <Badge label={due.label} size="sm" tone={due.tone} /> : null}
          </View>
          <AppText variant="subtitle" weight="heavy">
            {data.account.email}
          </AppText>
          <InfoLine label="Họ tên" value={name || '—'} />
          <InfoLine
            label="Điện thoại"
            value={data.account.phoneNumber ? toDisplayPhone(data.account.phoneNumber) : '—'}
          />
          <InfoLine label="Vai trò" value={roles || '—'} />
          <InfoLine label="Tạo tài khoản" value={dateTime(data.account.createdAt)} />
          <InfoLine label="Nguồn" value={SOURCE_LABEL[data.source] ?? data.source} />
          <InfoLine label="Gửi lúc" value={dateTime(data.requestedAt)} />
          <InfoLine label="Hạn xử lý" value={dateTime(data.dueAt)} />
          <InfoLine label="Lý do" value={data.reason?.trim() || '(Không ghi lý do)'} />
          {data.handledAt ? <InfoLine label="Xử lý lúc" value={dateTime(data.handledAt)} /> : null}
          {data.rejectReason ? <InfoLine label="Lý do từ chối" value={data.rejectReason} /> : null}
        </Card>

        {isPending ? <BlockersCard blockers={data.blockers} /> : null}

        {actionError ? <InlineAlert message={actionError} /> : null}

        {isPending ? (
          <View style={styles.actions}>
            <BrandButton
              disabled={blocked || busy}
              loading={approve.isPending}
              onPress={confirmApprove}
              variant="danger"
            >
              Duyệt xóa
            </BrandButton>
            {blocked ? (
              <AppText align="center" tone="textSecondary" variant="footnote">
                Xử lý xong các việc ở trên rồi kéo xuống để tải lại, nút Duyệt xóa sẽ mở.
              </AppText>
            ) : null}
            <BrandButton disabled={busy} onPress={() => setIsRejecting(true)} variant="outline">
              Từ chối
            </BrandButton>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader onBack={goToList} title="Chi tiết yêu cầu xóa" variant="admin" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void detail.refetch()}
            refreshing={detail.isRefetching}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>{content}</View>
      </ScrollView>

      {/* key: mỗi lần mở là một ô lý do trống. */}
      <RejectApplicationDialog
        key={isRejecting ? 'open' : 'closed'}
        applicationTitle={isRejecting ? (data?.account.email ?? '') : null}
        confirmLabel="Từ chối"
        isSubmitting={reject.isPending}
        message="Người dùng nhận email kèm lý do này. Ghi rõ vì sao chưa xóa được và họ cần làm gì."
        onCancel={() => setIsRejecting(false)}
        onConfirm={submitReject}
        placeholder="Vd. Không xác minh được chủ tài khoản, vui lòng gửi lại từ app."
        title="Từ chối yêu cầu xóa"
      />
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoLine}>
      <AppText style={styles.infoLabel} tone="textSecondary" variant="bodySm">
        {label}
      </AppText>
      <AppText style={styles.infoValue} variant="bodySm">
        {value}
      </AppText>
    </View>
  );
}

function BlockersCard({ blockers }: { blockers: AdminDeletionDetailDto['blockers'] }) {
  const theme = useTheme();

  if (blockers.length === 0) {
    return (
      <InlineAlert message="Không còn việc nào chặn việc xóa. Có thể duyệt xóa." tone="success" />
    );
  }

  return (
    <Card gap="sm" style={{ borderColor: theme.danger }}>
      <View style={styles.row}>
        <Icon name={UiIcons.warning} color={theme.danger} size={18} />
        <AppText accessibilityRole="header" tone="danger" variant="bodyLg" weight="heavy">
          Chưa thể xóa
        </AppText>
      </View>
      {blockers.map((blocker) => (
        <View key={blocker.type} style={styles.blocker}>
          <AppText style={styles.infoValue} variant="bodySm">
            {blocker.description}
          </AppText>
          <Badge label={`${blocker.count}`} size="sm" tone="danger" />
        </View>
      ))}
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
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.sm },
  infoLine: { flexDirection: 'row', gap: Spacing.md },
  infoLabel: { width: 104 },
  infoValue: { flex: 1, minWidth: 0 },
  blocker: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  actions: { gap: Spacing.sm },
});
