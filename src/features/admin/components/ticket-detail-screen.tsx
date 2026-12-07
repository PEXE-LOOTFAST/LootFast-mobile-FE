import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { InlineAlert } from '@/components/ui/inline-alert';
import { TabHeader } from '@/components/ui/tab-header';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { toTicketErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  ESCALATION_REASON_MAX,
  RESOLUTION_NOTE_MAX,
  TICKET_CATEGORY_LABEL,
  TICKET_EVENT_LABEL,
  TICKET_ORIGIN_LABEL,
  TICKET_OUTCOME_LABEL,
  TICKET_STATUS_LABEL,
  useClaimTicket,
  useCompleteTicket,
  useEscalateTicket,
  useReleaseTicket,
  useTicketDetail,
  type AdminTicketDto,
  type TicketOutcome,
} from '@/features/admin/api/tickets';
import {
  TICKET_STATUS_TONE,
  describeAssignee,
} from '@/features/admin/components/admin-tickets-screen';
import { formatDateTime } from '@/features/admin/format';
import { RejectApplicationDialog } from '@/features/admin/components/reject-application-dialog';
import { useProfile } from '@/features/profile/api/use-profile';
import { usePermissions } from '@/hooks/use-permissions';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { showToast } from '@/lib/toast';

const goToList = () => router.navigate('/admin/tickets');

type Dialog = 'escalate' | 'complete' | null;

/**
 * Những gì người đang xem làm được với ticket, theo đúng luật của AdminTicketService:
 * - Ticket chờ nhận: ai cũng nhận được.
 * - Ticket đang giữ: chỉ người giữ (hoặc admin) chuyển admin, trả lại, đóng.
 * - Ticket đã chuyển admin: chỉ admin đóng. Tranh chấp tiền, khiếu nại nhân viên và ticket thuộc
 *   hàng đợi admin thì không chuyển admin nữa.
 */
function allowedActions(item: AdminTicketDto, myId: string | undefined, isAdmin: boolean) {
  const { status, category } = item.ticket;
  const held = status === 'ACKNOWLEDGED' || status === 'IN_PROGRESS';
  const canHandle = isAdmin || (Boolean(myId) && item.assigneeId === myId);
  const adminOnly =
    item.adminQueue || category === 'PAYMENT_DISPUTE' || category === 'STAFF_COMPLAINT';

  return {
    claim: status === 'NEW' || (status === 'ACKNOWLEDGED' && canHandle),
    escalate: held && canHandle && !isAdmin && !adminOnly,
    release: held && canHandle,
    complete: (held && canHandle) || (status === 'ESCALATED' && isAdmin),
    heldByOther: held && !canHandle,
  };
}

export function TicketDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = usePermissions();
  const isAdmin = can('SUPPORT_TICKET_ADMIN_QUEUE');
  const profile = useProfile(true);
  const myId = profile.data?.publicId;
  const detail = useTicketDetail(id);
  const claim = useClaimTicket();
  const escalate = useEscalateTicket();
  const release = useReleaseTicket();
  const complete = useCompleteTicket();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [outcome, setOutcome] = useState<TicketOutcome>('RESOLVED');
  const [actionError, setActionError] = useState<string | null>(null);

  const data = detail.data?.ticket;
  const busy = claim.isPending || escalate.isPending || release.isPending || complete.isPending;
  const onError = (error: unknown) => {
    setDialog(null);
    setActionError(toTicketErrorMessage(error));
  };

  const runClaim = () => {
    if (!data) return;
    setActionError(null);
    claim.mutate(data, {
      onSuccess: () => showToast('Bạn đã nhận xử lý ticket này', { tone: 'success' }),
      onError,
    });
  };

  const confirmRelease = () => {
    if (!data) return;
    confirmAction({
      title: 'Trả ticket về hàng đợi?',
      message: 'Ticket quay lại mục Chờ nhận để người khác nhận xử lý.',
      confirmLabel: 'Trả lại',
      onConfirm: () => {
        setActionError(null);
        release.mutate(data.ticket.ticketId, {
          onSuccess: () => {
            showToast('Đã trả ticket về hàng đợi', { tone: 'success' });
            goToList();
          },
          onError,
        });
      },
    });
  };

  const submitEscalate = (reason: string) => {
    if (!data) return;
    setActionError(null);
    escalate.mutate(
      { id: data.ticket.ticketId, reason },
      {
        onSuccess: () => {
          setDialog(null);
          showToast('Đã chuyển ticket cho admin', { tone: 'success' });
          // Ticket đã chuyển admin rời khỏi hàng đợi nhân viên; ở lại sẽ chỉ thấy lỗi 404.
          goToList();
        },
        onError,
      },
    );
  };

  const submitComplete = (note: string) => {
    if (!data) return;
    setActionError(null);
    complete.mutate(
      { ticket: data, outcome, note },
      {
        onSuccess: () => {
          setDialog(null);
          showToast('Đã đóng ticket và gửi kết quả cho người mở ticket', { tone: 'success' });
        },
        onError,
      },
    );
  };

  let content;
  if (detail.isPending) {
    content = <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />;
  } else if (detail.isError || !data || !detail.data) {
    content = (
      <ErrorState
        message={toTicketErrorMessage(detail.error)}
        onRetry={() => void detail.refetch()}
        retrying={detail.isRefetching}
      />
    );
  } else {
    const { ticket } = data;
    const actions = allowedActions(data, myId, isAdmin);
    const assignee = describeAssignee(data, myId);

    content = (
      <>
        <Card gap="sm">
          <View style={styles.row}>
            <Badge
              label={TICKET_STATUS_LABEL[ticket.status]}
              size="sm"
              tone={TICKET_STATUS_TONE[ticket.status]}
            />
            {data.adminQueue && ticket.status !== 'DONE' ? (
              <Badge label="Hàng đợi admin" size="sm" tone="neutral" />
            ) : null}
          </View>
          <AppText variant="subtitle" weight="heavy">
            {ticket.title}
          </AppText>
          <InfoLine label="Loại" value={TICKET_CATEGORY_LABEL[ticket.category]} />
          <InfoLine label="Người gửi" value={TICKET_ORIGIN_LABEL[ticket.origin]} />
          <InfoLine label="Gửi lúc" value={formatDateTime(ticket.createdAt)} />
          {ticket.orderId ? <InfoLine label="Mã đơn" value={ticket.orderId} /> : null}
          <AppText variant="bodySm">{ticket.description}</AppText>
          {ticket.evidenceImageUrl ? (
            <Image
              accessibilityLabel="Ảnh bằng chứng"
              contentFit="contain"
              source={{ uri: ticket.evidenceImageUrl }}
              style={[styles.evidence, { backgroundColor: theme.background }]}
            />
          ) : null}
        </Card>

        <Card gap="sm">
          <AppText accessibilityRole="header" weight="bold">
            Người xử lý
          </AppText>
          <AppText tone={assignee ? 'text' : 'textSecondary'} variant="bodySm">
            {assignee ?? 'Chưa ai nhận'}
            {data.acknowledgedAt && ticket.status !== 'NEW'
              ? ` · nhận lúc ${formatDateTime(data.acknowledgedAt)}`
              : ''}
          </AppText>
          {data.escalationReason ? (
            <InfoLine label="Lý do chuyển admin" value={data.escalationReason} />
          ) : null}
          {ticket.status === 'DONE' ? (
            <>
              <InfoLine
                label="Kết quả"
                value={ticket.outcome ? TICKET_OUTCOME_LABEL[ticket.outcome] : '—'}
              />
              <InfoLine label="Ghi chú" value={ticket.resolutionNote || '—'} />
            </>
          ) : null}
        </Card>

        {actionError ? <InlineAlert message={actionError} /> : null}

        {actions.heldByOther ? (
          <AppText align="center" tone="textSecondary" variant="footnote">
            Ticket đang do người khác xử lý. Chỉ người đó hoặc admin mới thao tác được.
          </AppText>
        ) : null}

        <View style={styles.actions}>
          {actions.claim ? (
            <BrandButton disabled={busy} loading={claim.isPending} onPress={runClaim}>
              Nhận xử lý
            </BrandButton>
          ) : null}
          {actions.complete ? (
            <BrandButton
              disabled={busy}
              onPress={() => {
                setOutcome('RESOLVED');
                setDialog('complete');
              }}
              variant={actions.claim ? 'outline' : 'primary'}
            >
              Đóng ticket
            </BrandButton>
          ) : null}
          {actions.escalate ? (
            <BrandButton disabled={busy} onPress={() => setDialog('escalate')} variant="outline">
              Chuyển admin
            </BrandButton>
          ) : null}
          {actions.release ? (
            <BrandButton
              disabled={busy}
              loading={release.isPending}
              onPress={confirmRelease}
              variant="secondary"
            >
              Trả về hàng đợi
            </BrandButton>
          ) : null}
        </View>

        {detail.data.history.length > 0 ? (
          <Card gap="sm">
            <AppText accessibilityRole="header" weight="bold">
              Lịch sử xử lý
            </AppText>
            {detail.data.history.map((event, index) => (
              <View key={`${event.createdAt}-${index}`} style={styles.event}>
                <AppText tone="textSecondary" variant="footnote">
                  {formatDateTime(event.createdAt)}
                </AppText>
                <AppText variant="bodySm" weight="bold">
                  {TICKET_EVENT_LABEL[event.action] ?? event.action}
                </AppText>
                {event.note ? <AppText variant="bodySm">{event.note}</AppText> : null}
              </View>
            ))}
          </Card>
        ) : null}
      </>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader onBack={goToList} title="Chi tiết ticket" variant="admin" />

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
        key={`escalate-${dialog === 'escalate'}`}
        applicationTitle={dialog === 'escalate' ? 'Lý do chuyển admin' : null}
        confirmLabel="Chuyển admin"
        isSubmitting={escalate.isPending}
        maxLength={ESCALATION_REASON_MAX}
        message="Admin nhận email kèm lý do này. Ghi rõ vì sao bạn không tự xử lý được."
        onCancel={() => setDialog(null)}
        onConfirm={submitEscalate}
        placeholder="Vd. Khách yêu cầu hoàn tiền, cần admin quyết định."
        title="Chuyển ticket cho admin"
      />

      <RejectApplicationDialog
        key={`complete-${dialog === 'complete'}`}
        applicationTitle={dialog === 'complete' ? 'Ghi chú gửi người mở ticket' : null}
        confirmLabel="Đóng ticket"
        extra={
          <View style={styles.row}>
            {(['RESOLVED', 'REJECTED'] as const).map((value) => (
              <Chip
                key={value}
                label={TICKET_OUTCOME_LABEL[value]}
                onPress={() => setOutcome(value)}
                role="radio"
                selected={outcome === value}
                size="sm"
              />
            ))}
          </View>
        }
        isSubmitting={complete.isPending}
        maxLength={RESOLUTION_NOTE_MAX}
        message="Chọn kết quả và ghi chú. Người mở ticket đọc được ghi chú này."
        onCancel={() => setDialog(null)}
        onConfirm={submitComplete}
        placeholder="Vd. Đã liên hệ quán, quán xác nhận và hoàn lại món."
        title="Đóng ticket"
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
  infoLabel: { width: 112 },
  infoValue: { flex: 1, minWidth: 0 },
  evidence: { width: '100%', height: 200, borderRadius: Radius.md },
  event: { gap: Spacing.xxs },
  actions: { gap: Spacing.sm },
});
