import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { UiIcons } from '@/constants/icons';
import { Radius, Spacing } from '@/constants/theme';
import type { Deal } from '@/features/home/types';
import { useTheme } from '@/hooks/use-theme';

export const DEFAULT_DEMO_NOTICE = 'Đây là deal minh họa, quán không có thật và không thể đặt.';

export const DEMO_BADGE_LABEL = 'DEMO';

/** Deal minh họa do backend tự sinh: quán không có thật nên mọi thao tác thật đều phải tắt. */
export function isDemoDeal(deal: Pick<Deal, 'demo'>) {
  return deal.demo === true;
}

type DemoBadgeProps = {
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
};

// Màu cam `accent` để tách khỏi badge % giảm (đỏ) nằm ngay cạnh.
export function DemoBadge({ size = 'md', style }: DemoBadgeProps) {
  return <Badge label={DEMO_BADGE_LABEL} size={size} style={style} tone="accent" />;
}

/** Khung thông báo ở màn chi tiết: hiện nguyên văn câu backend gửi, rỗng thì dùng câu mặc định. */
export function DemoDealNotice({ notice }: { notice?: string | null }) {
  const theme = useTheme();
  const message = notice?.trim() || DEFAULT_DEMO_NOTICE;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.notice,
        { backgroundColor: theme.backgroundElement, borderColor: theme.accent },
      ]}
    >
      <View style={styles.header}>
        <Icon name={UiIcons.info} color={theme.accent} />
        <DemoBadge size="sm" />
      </View>
      <AppText style={styles.message} variant="bodySm" weight="medium">
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  message: { lineHeight: 19 },
});
