import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { BrandButton } from '@/components/ui/brand-button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { PasswordField } from '@/components/ui/password-field';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { toPasswordChangeErrorMessage } from '@/features/auth/api/auth-error-messages';
import { useChangePassword } from '@/features/auth/api/password-change';
import { AuthBackdrop } from '@/features/auth/components/auth-backdrop';
import type { ChangePasswordValues } from '@/features/auth/types';
import { validateChangePassword } from '@/features/auth/validation';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useForm } from '@/hooks/use-form';
import { useTheme } from '@/hooks/use-theme';
import { signOut } from '@/lib/auth-session';
import { backOfficeHome, isBackOfficeRole } from '@/lib/permissions';
import { showToast } from '@/lib/toast';

/** Backend nhận mật khẩu tối đa 72 ký tự (giới hạn của BCrypt). */
const MAX_PASSWORD_LENGTH = 72;

const homeOf = (roles: readonly string[]) =>
  isBackOfficeRole(roles) ? backOfficeHome(roles) : '/';

/**
 * Màn bắt buộc ở lần đăng nhập đầu bằng mật khẩu tạm. Không có nút quay lại: backend chặn mọi API
 * khác cho tới khi đổi xong, nên lối ra duy nhất ngoài đổi mật khẩu là đăng xuất.
 */
export function ForcePasswordChangeScreen() {
  const theme = useTheme();
  const { isAuthenticated, user } = useAuthSession();
  const change = useChangePassword((response) => {
    showToast('Đã đổi mật khẩu. Từ giờ hãy đăng nhập bằng mật khẩu mới.', { tone: 'success' });
    router.replace(homeOf(response.roles));
  });

  const { values, errors, isSubmitting, setField, submit } = useForm<ChangePasswordValues>({
    initialValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validate: validateChangePassword,
    onSubmit: async (next) => {
      try {
        await change.mutateAsync(next);
      } catch {
        // Lỗi đã nằm trong change.error để hiện banner.
      }
    },
  });

  if (!isAuthenticated || !user) return <Redirect href="/" />;
  // Mở thẳng màn này khi không còn phải đổi (vd. vừa đổi xong rồi bấm quay lại).
  if (!user.passwordChangeRequired && !change.isPending)
    return <Redirect href={homeOf(user.roles)} />;

  const changeField = (field: keyof ChangePasswordValues, value: string) => {
    if (change.error) change.reset();
    setField(field, value);
  };

  const leave = () => {
    const wasBackOffice = isBackOfficeRole(user.roles);
    signOut();
    router.replace(wasBackOffice ? '/admin-login' : '/');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AuthBackdrop />

      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}
        >
          <View style={styles.intro}>
            <AppText accessibilityRole="header" variant="title" weight="heavy">
              Đặt mật khẩu của bạn
            </AppText>
            <AppText tone="textSecondary" variant="bodySm">
              {user.email} đang dùng mật khẩu tạm. Đặt mật khẩu riêng để bắt đầu làm việc; mật khẩu
              tạm sẽ hết hiệu lực ngay sau đó.
            </AppText>
          </View>

          <PasswordField
            autoComplete="current-password"
            error={errors.currentPassword}
            label="Mật khẩu tạm (trong email)"
            maxLength={MAX_PASSWORD_LENGTH}
            onChangeText={(text) => changeField('currentPassword', text)}
            placeholder="Mật khẩu tạm"
            returnKeyType="next"
            value={values.currentPassword}
          />
          <PasswordField
            autoComplete="new-password"
            error={errors.newPassword}
            label="Mật khẩu mới"
            maxLength={MAX_PASSWORD_LENGTH}
            onChangeText={(text) => changeField('newPassword', text)}
            placeholder="Tối thiểu 8 ký tự"
            returnKeyType="next"
            value={values.newPassword}
          />
          <PasswordField
            autoComplete="new-password"
            error={errors.confirmPassword}
            label="Nhập lại mật khẩu mới"
            maxLength={MAX_PASSWORD_LENGTH}
            onChangeText={(text) => changeField('confirmPassword', text)}
            onSubmitEditing={() => void submit()}
            placeholder="Nhập lại mật khẩu mới"
            returnKeyType="done"
            value={values.confirmPassword}
          />

          {change.error ? (
            <InlineAlert message={toPasswordChangeErrorMessage(change.error)} />
          ) : null}

          <BrandButton loading={isSubmitting} onPress={() => void submit()}>
            Đổi mật khẩu
          </BrandButton>

          <Pressable accessibilityRole="button" hitSlop={8} onPress={leave} style={styles.leave}>
            <AppText tone="textSecondary" variant="bodySm" weight="bold">
              Đăng xuất
            </AppText>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxxl,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: Spacing.lg,
    borderWidth: 1,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    boxShadow: Shadow.overlay,
  },
  intro: { gap: Spacing.xs },
  leave: { alignSelf: 'center' },
});
