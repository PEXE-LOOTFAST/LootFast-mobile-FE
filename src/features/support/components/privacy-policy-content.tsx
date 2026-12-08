import { StyleSheet, Text, View } from 'react-native';

import { MenuSection, type MenuItem } from '@/components/ui/menu-section';
import { FontSize, FontWeight, Spacing } from '@/constants/theme';
import { SupportIcons } from '@/features/support/constants/icons';
import {
  PRIVACY_POLICY_INTRO,
  PRIVACY_POLICY_SECTIONS,
  PRIVACY_POLICY_UPDATED_AT,
} from '@/features/support/constants/privacy-policy';
import { LEGAL_URLS, openLegalPage } from '@/features/support/open-legal-page';
import { useTheme } from '@/hooks/use-theme';

const LEGAL_LINKS: MenuItem[] = [
  {
    key: 'privacy',
    icon: SupportIcons.privacy,
    title: 'Chính sách quyền riêng tư (bản đầy đủ)',
    subtitle: 'lootfast.id.vn/privacy',
    onPress: () => void openLegalPage(LEGAL_URLS.privacy),
  },
  {
    key: 'terms',
    icon: SupportIcons.terms,
    title: 'Điều khoản sử dụng',
    subtitle: 'lootfast.id.vn/terms',
    onPress: () => void openLegalPage(LEGAL_URLS.terms),
  },
  {
    key: 'delete-account',
    icon: SupportIcons.deleteAccount,
    title: 'Xóa tài khoản trên web',
    subtitle: 'lootfast.id.vn/delete-account',
    onPress: () => void openLegalPage(LEGAL_URLS.deleteAccount),
  },
];

/**
 * Tóm tắt chính sách quyền riêng tư kèm liên kết tới bản đầy đủ trên web, dùng chung cho màn riêng
 * và hộp xem ở form đăng ký.
 */
export function PrivacyPolicyContent() {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.updated, { color: theme.textSecondary }]}>
        Cập nhật lần cuối: {PRIVACY_POLICY_UPDATED_AT}
      </Text>
      <Text style={[styles.paragraph, { color: theme.text }]}>{PRIVACY_POLICY_INTRO}</Text>

      {PRIVACY_POLICY_SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
            {section.title}
          </Text>
          {section.paragraphs?.map((paragraph) => (
            <Text key={paragraph} style={[styles.paragraph, { color: theme.text }]}>
              {paragraph}
            </Text>
          ))}
          {section.bullets?.map((bullet) => (
            <View key={bullet.text} style={styles.bullet}>
              <Text style={[styles.dot, { color: theme.primary }]}>•</Text>
              <Text style={[styles.paragraph, styles.bulletText, { color: theme.text }]}>
                {bullet.label ? <Text style={styles.label}>{bullet.label}: </Text> : null}
                {bullet.text}
              </Text>
            </View>
          ))}
          {section.footer ? (
            <Text style={[styles.paragraph, { color: theme.text }]}>{section.footer}</Text>
          ) : null}
        </View>
      ))}

      <MenuSection items={LEGAL_LINKS} title="BẢN ĐẦY ĐỦ TRÊN WEB" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.lg },
  updated: { fontSize: FontSize.footnote, fontWeight: FontWeight.bold },
  section: { gap: Spacing.sm },
  heading: { fontSize: FontSize.bodyLg, fontWeight: FontWeight.heavy },
  paragraph: { fontSize: FontSize.body, lineHeight: 21 },
  bullet: { flexDirection: 'row', gap: Spacing.sm, paddingLeft: Spacing.xs },
  dot: { fontSize: FontSize.body, lineHeight: 21, fontWeight: FontWeight.heavy },
  bulletText: { flex: 1 },
  label: { fontWeight: FontWeight.bold },
});
