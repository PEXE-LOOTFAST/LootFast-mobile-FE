import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';
import { Icon, type IconName } from '@/components/ui/icon';
import { useCanRequestDeletion } from '@/features/account-deletion/api/use-account-deletion';
import { DeletionPendingBanner } from '@/features/account-deletion/components/deletion-pending-banner';
import { SupportPage } from '@/features/support/components/support-page';
import { SupportIcons } from '@/features/support/constants/icons';
import { SUPPORT_EMAIL } from '@/features/support/constants/privacy-policy';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useTheme } from '@/hooks/use-theme';
import { requireAuth } from '@/lib/auth-session';
import { showToast } from '@/lib/toast';

/** Mở ứng dụng email; máy không có ứng dụng email thì hiện địa chỉ để người dùng tự chép. */
async function openMail() {
  try {
    await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
  } catch {
    // Để lâu hơn bình thường cho người dùng kịp chép địa chỉ.
    showToast(`Không mở được ứng dụng email. Hãy gửi thư tới ${SUPPORT_EMAIL}.`, {
      tone: 'error',
      durationMs: 8000,
    });
  }
}

type SupportCardProps = {
  icon: IconName;
  title: string;
  description: string;
  actionLabel: string;
  onPress: () => void;
};

function SupportCard({ icon, title, description, actionLabel, onPress }: SupportCardProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityLabel={actionLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: theme.primarySoft }]}>
        <Icon name={icon} color={theme.primary} size={19} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>{description}</Text>
        <Text style={[styles.action, { color: theme.primary }]}>{actionLabel}</Text>
      </View>
      <Icon name={SupportIcons.chevronRight} color={theme.textSecondary} size={17} />
    </Pressable>
  );
}

export function SupportScreen() {
  const { isAuthenticated } = useAuthSession();
  const canRequestDeletion = useCanRequestDeletion();
  // Khách cũng thấy mục xóa tài khoản (bấm thì đăng nhập trước); chỉ tài khoản quản trị bị ẩn vì
  // backend không cho admin tự xóa.
  const showDeletion = !isAuthenticated || canRequestDeletion;

  return (
    <SupportPage fallbackHref="/profile" title="Hỗ trợ">
      <DeletionPendingBanner />
      <SupportCard
        actionLabel={SUPPORT_EMAIL}
        description="Gửi câu hỏi, góp ý hoặc báo lỗi về tài khoản, đơn hàng và cửa hàng cho nhóm LootFast."
        icon={SupportIcons.mail}
        onPress={() => void openMail()}
        title="Liên hệ hỗ trợ"
      />
      {showDeletion ? (
        <SupportCard
          actionLabel="Xóa tài khoản"
          description="Gửi yêu cầu xóa tài khoản ngay trong app. Xem trước dữ liệu nào bị xóa, dữ liệu nào được giữ ẩn danh và thời hạn xử lý."
          icon={SupportIcons.deleteAccount}
          onPress={() => requireAuth(() => router.navigate('/account-deletion'))}
          title="Xóa tài khoản và dữ liệu"
        />
      ) : null}
      <SupportCard
        actionLabel="Xem chính sách"
        description="Cách LootFast thu thập, sử dụng, chia sẻ và bảo vệ thông tin của bạn."
        icon={SupportIcons.privacy}
        onPress={() => router.navigate('/privacy-policy')}
        title="Chính sách quyền riêng tư"
      />
    </SupportPage>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.xl,
    padding: 14,
  },
  pressed: { opacity: 0.7 },
  icon: {
    alignItems: 'center',
    borderRadius: Radius.full,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  copy: { flex: 1, gap: Spacing.xs },
  cardTitle: { fontSize: FontSize.body, fontWeight: FontWeight.bold },
  description: { fontSize: FontSize.footnote, lineHeight: 17 },
  action: { fontSize: FontSize.bodySm, fontWeight: FontWeight.bold },
});
