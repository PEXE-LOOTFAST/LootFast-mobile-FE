import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { InlineAlert } from '@/components/ui/inline-alert';
import { TabHeader } from '@/components/ui/tab-header';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { toStaffErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  DEACTIVATE_REASON_MAX,
  invitationEmailError,
  STAFF_STATUS_LABEL,
  useDeactivateStaff,
  useResendTemporaryPassword,
  useStaffDetail,
} from '@/features/admin/api/staff';
import { formatDateTime } from '@/features/admin/format';
import { RejectApplicationDialog } from '@/features/admin/components/reject-application-dialog';
import { StaffAuditLog } from '@/features/admin/components/staff-audit-log';
import { STAFF_STATUS_TONE, staffName } from '@/features/admin/components/staff-list-screen';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { showToast } from '@/lib/toast';

const goToList = () => router.navigate('/admin/staff');

export function StaffDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Mốc so hạn mật khẩu tạm, chốt lúc mở màn (render phải thuần, không gọi Date.now()).
  const [now] = useState(() => new Date());
  const detail = useStaffDetail(id);
  const resend = useResendTemporaryPassword();
  const deactivate = useDeactivateStaff();
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // null: chưa sửa, ô hiện email đã lưu. Tài khoản cũ chưa có email nhận thư thì ô để trống.
  const [recipientDraft, setRecipientDraft] = useState<string | null>(null);
  const [recipientError, setRecipientError] = useState<string | undefined>();
  const staff = detail.data;
  const busy = resend.isPending || deactivate.isPending;
  const recipient = recipientDraft ?? staff?.invitationEmail ?? '';

  const confirmResend = () => {
    if (!staff) return;
    const error = invitationEmailError(recipient);
    setRecipientError(error);
    if (error) return;

    const invitationEmail = recipient.trim().toLowerCase();
    confirmAction({
      title: 'Gửi lại mật khẩu tạm?',
      message: `Mật khẩu tạm cũ hết hiệu lực, mật khẩu mới (hạn 72 giờ) được gửi tới ${invitationEmail}.`,
      confirmLabel: 'Gửi lại',
      onConfirm: () => {
        setActionError(null);
        resend.mutate(
          { id: staff.staffId, invitationEmail },
          {
            onSuccess: (result) => {
              setRecipientDraft(null);
              if (result.invitationEmailSent === false) {
                setActionError('Chưa gửi được email. Thử lại sau ít phút.');
              } else {
                showToast(
                  `Đã gửi mật khẩu tạm mới tới ${result.invitationEmail ?? invitationEmail}`,
                  {
                    tone: 'success',
                  },
                );
              }
            },
            onError: (error) => setActionError(toStaffErrorMessage(error)),
          },
        );
      },
    });
  };

  const submitDeactivate = (reason: string) => {
    if (!staff) return;
    setActionError(null);
    deactivate.mutate(
      { id: staff.staffId, reason },
      {
        onSuccess: () => {
          setIsDeactivating(false);
          showToast(`Đã vô hiệu hóa ${staff.email}`, { tone: 'success' });
        },
        onError: (error) => {
          setIsDeactivating(false);
          setActionError(toStaffErrorMessage(error));
        },
      },
    );
  };

  let content;
  if (detail.isPending) {
    content = <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />;
  } else if (detail.isError || !staff) {
    content = (
      <ErrorState
        message={toStaffErrorMessage(detail.error)}
        onRetry={() => void detail.refetch()}
        retrying={detail.isRefetching}
      />
    );
  } else {
    const isDeactivated = staff.status === 'DEACTIVATED';
    const pending = staff.status === 'PENDING_PASSWORD_CHANGE';
    const expired =
      pending &&
      Boolean(staff.temporaryPasswordExpiresAt) &&
      Date.parse(staff.temporaryPasswordExpiresAt ?? '') < now.getTime();

    content = (
      <>
        <Card gap="sm">
          <View style={styles.row}>
            <Badge
              label={STAFF_STATUS_LABEL[staff.status]}
              size="sm"
              tone={STAFF_STATUS_TONE[staff.status]}
            />
            {expired ? <Badge label="Mật khẩu tạm đã hết hạn" size="sm" tone="danger" /> : null}
          </View>
          <AppText variant="subtitle" weight="heavy">
            {staffName(staff)}
          </AppText>
          <InfoLine label="Email đăng nhập" value={staff.email} />
          <InfoLine
            label="Email nhận thư"
            value={staff.invitationEmail ?? 'Chưa có (gửi về email đăng nhập)'}
          />
          <InfoLine
            label="Tài khoản cá nhân"
            value={staff.linkedAccount?.email ?? 'Không liên kết'}
          />
          <InfoLine label="Tạo lúc" value={formatDateTime(staff.createdAt)} />
          {pending ? (
            <InfoLine
              label="Mật khẩu tạm hết hạn"
              value={formatDateTime(staff.temporaryPasswordExpiresAt)}
            />
          ) : null}
        </Card>

        {actionError ? <InlineAlert message={actionError} /> : null}

        {!isDeactivated ? (
          <View style={styles.actions}>
            {pending ? (
              <Card gap="sm">
                <TextField
                  autoCapitalize="none"
                  autoComplete="off"
                  error={recipientError}
                  keyboardType="email-address"
                  label="Email nhận mật khẩu tạm"
                  onChangeText={(value) => {
                    setRecipientDraft(value);
                    setRecipientError(undefined);
                  }}
                  placeholder="Email cá nhân, vd. ten@gmail.com"
                  size="compact"
                  value={recipient}
                />
                <BrandButton
                  disabled={busy}
                  loading={resend.isPending}
                  onPress={confirmResend}
                  variant="outline"
                >
                  Gửi lại mật khẩu tạm
                </BrandButton>
              </Card>
            ) : null}
            <BrandButton disabled={busy} onPress={() => setIsDeactivating(true)} variant="danger">
              Vô hiệu hóa
            </BrandButton>
            <AppText align="center" tone="textSecondary" variant="footnote">
              Vô hiệu hóa đăng xuất nhân viên ngay trên mọi máy và trả các ticket họ đang giữ về
              hàng đợi. Nhật ký vẫn được giữ.
            </AppText>
          </View>
        ) : null}

        <AppText accessibilityRole="header" variant="bodyLg" weight="heavy">
          Nhật ký thao tác
        </AppText>
        <StaffAuditLog actorId={staff.staffId} />
      </>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader onBack={goToList} title="Chi tiết nhân viên" variant="admin" />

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
        key={isDeactivating ? 'open' : 'closed'}
        applicationTitle={isDeactivating ? (staff?.email ?? '') : null}
        confirmLabel="Vô hiệu hóa"
        isSubmitting={deactivate.isPending}
        maxLength={DEACTIVATE_REASON_MAX}
        message="Thao tác không hoàn tác được trong app. Lý do được lưu vào lịch sử tài khoản."
        onCancel={() => setIsDeactivating(false)}
        onConfirm={submitDeactivate}
        placeholder="Vd. Nghỉ việc từ ngày 01/12."
        title="Vô hiệu hóa nhân viên"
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
  infoLabel: { width: 128 },
  infoValue: { flex: 1, minWidth: 0 },
  actions: { gap: Spacing.sm },
});
