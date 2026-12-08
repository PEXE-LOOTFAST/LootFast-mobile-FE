import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandButton } from '@/components/ui/brand-button';
import { Icon } from '@/components/ui/icon';
import { UiIcons } from '@/constants/icons';
import { Radius, Spacing } from '@/constants/theme';
import {
  toAccountDeletionErrorMessage,
  type AccountDeletionRequestDto,
} from '@/features/account-deletion/api/account-deletion';
import {
  useCancelAccountDeletion,
  usePendingDeletion,
} from '@/features/account-deletion/api/use-account-deletion';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate } from '@/lib/format';
import { showToast } from '@/lib/toast';

/** "20/12/2026"; ngày hỏng thì để trống thay vì "NaN/NaN". */
export function formatDueDate(request: AccountDeletionRequestDto): string {
  const due = new Date(request.dueAt);

  return Number.isNaN(due.getTime()) ? '' : formatShortDate(due);
}

/** Hỏi lại rồi hủy yêu cầu xóa; dùng chung cho banner và màn xóa tài khoản. */
export function useConfirmCancelDeletion() {
  const cancel = useCancelAccountDeletion();

  const confirmCancel = () =>
    confirmAction({
      title: 'Hủy yêu cầu xóa?',
      message: 'Tài khoản sẽ được giữ lại và dùng bình thường: đặt đơn, đăng deal như trước.',
      confirmLabel: 'Hủy yêu cầu',
      cancelLabel: 'Không',
      onConfirm: () =>
        cancel.mutate(undefined, {
          onSuccess: () => showToast('Đã hủy yêu cầu xóa tài khoản', { tone: 'success' }),
          onError: (error) => showToast(toAccountDeletionErrorMessage(error), { tone: 'error' }),
        }),
    });

  return { confirmCancel, isCancelling: cancel.isPending };
}

type DeletionPendingNoticeProps = {
  request: AccountDeletionRequestDto;
  /** Câu giải thích dưới tiêu đề; mặc định nói về việc không đặt đơn, đăng deal được. */
  description?: string;
};

/** Khung cảnh báo "Tài khoản đang chờ xóa" kèm nút hủy yêu cầu. */
export function DeletionPendingNotice({ request, description }: DeletionPendingNoticeProps) {
  const theme = useTheme();
  const { confirmCancel, isCancelling } = useConfirmCancelDeletion();
  const dueDate = formatDueDate(request);

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.card, { backgroundColor: `${theme.danger}14`, borderColor: theme.danger }]}
    >
      <View style={styles.row}>
        <Icon name={UiIcons.warning} color={theme.danger} size={20} />
        <View style={styles.copy}>
          <AppText tone="danger" variant="body" weight="heavy">
            {dueDate ? `Tài khoản đang chờ xóa, hạn ${dueDate}` : 'Tài khoản đang chờ xóa'}
          </AppText>
          <AppText tone="textSecondary" variant="bodySm" style={styles.description}>
            {description ??
              'Trong lúc chờ, bạn vẫn xem được đơn cũ nhưng không đặt đơn hay đăng deal mới. Đổi ý thì hủy yêu cầu.'}
          </AppText>
        </View>
      </View>
      <BrandButton loading={isCancelling} onPress={confirmCancel} variant="outline">
        Hủy yêu cầu
      </BrandButton>
    </View>
  );
}

/** Banner tự ẩn khi không có yêu cầu đang chờ; đặt ở đầu màn Tài khoản, Hỗ trợ, Cài đặt quán. */
export function DeletionPendingBanner() {
  const pending = usePendingDeletion();

  return pending ? <DeletionPendingNotice request={pending} /> : null;
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md, borderWidth: 1, borderRadius: Radius.xl, padding: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  copy: { flex: 1, gap: Spacing.xs },
  description: { lineHeight: 19 },
});
