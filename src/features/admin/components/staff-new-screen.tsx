import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { InlineAlert } from '@/components/ui/inline-alert';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { TabHeader } from '@/components/ui/tab-header';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { toStaffErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  invitationEmailError,
  STAFF_EMAIL_DOMAIN,
  useCreateStaff,
} from '@/features/admin/api/staff';
import { useTheme } from '@/hooks/use-theme';
import { showToast } from '@/lib/toast';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Form = {
  email: string;
  invitationEmail: string;
  lastName: string;
  firstName: string;
  linkedAccountEmail: string;
};
type Errors = Partial<Record<keyof Form, string>>;

const EMPTY: Form = {
  email: '',
  invitationEmail: '',
  lastName: '',
  firstName: '',
  linkedAccountEmail: '',
};

function validate(form: Form): Errors {
  const errors: Errors = {};
  const email = form.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) errors.email = 'Nhập đúng địa chỉ email.';
  else if (!email.endsWith(`@${STAFF_EMAIL_DOMAIN}`)) {
    errors.email = `Email nhân viên phải có dạng ten@${STAFF_EMAIL_DOMAIN}.`;
  }
  const invitationError = invitationEmailError(form.invitationEmail);
  if (invitationError) errors.invitationEmail = invitationError;
  if (!form.lastName.trim()) errors.lastName = 'Nhập họ.';
  if (!form.firstName.trim()) errors.firstName = 'Nhập tên.';
  const linked = form.linkedAccountEmail.trim();
  if (linked && !EMAIL_PATTERN.test(linked)) errors.linkedAccountEmail = 'Nhập đúng địa chỉ email.';

  return errors;
}

/**
 * Tạo nhân viên: backend gửi mật khẩu tạm tới email cá nhân của nhân viên, admin không bao giờ
 * thấy mật khẩu. Nhân viên đăng nhập bằng email công việc @lootfast.id.vn.
 */
export function StaffNewScreen() {
  const theme = useTheme();
  const create = useCreateStaff();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const update = (key: keyof Form) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmitError(null);
  };

  const submit = () => {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const linked = form.linkedAccountEmail.trim();
    create.mutate(
      {
        email: form.email.trim().toLowerCase(),
        invitationEmail: form.invitationEmail.trim().toLowerCase(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        ...(linked ? { linkedAccountEmail: linked } : {}),
      },
      {
        onSuccess: (staff) => {
          showToast(
            staff.invitationEmailSent === false
              ? 'Đã tạo nhân viên nhưng chưa gửi được email. Bấm "Gửi lại mật khẩu tạm".'
              : `Đã tạo nhân viên và gửi mật khẩu tạm tới ${staff.invitationEmail ?? staff.email}`,
            { tone: staff.invitationEmailSent === false ? 'error' : 'success' },
          );
          router.replace({ pathname: '/admin/staff/[id]', params: { id: staff.staffId } });
        },
        onError: (error) => setSubmitError(toStaffErrorMessage(error)),
      },
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader
        onBack={() => router.navigate('/admin/staff')}
        title="Thêm nhân viên"
        variant="admin"
      />

      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <Card gap="md">
            <AppText tone="textSecondary" variant="bodySm">
              Nhân viên đăng nhập bằng email công việc. Mật khẩu tạm được gửi tới email cá nhân của
              nhân viên và hết hạn sau 72 giờ. Lần đăng nhập đầu, nhân viên phải đổi sang mật khẩu
              của mình.
            </AppText>
            <TextField
              autoCapitalize="none"
              autoComplete="off"
              error={errors.email}
              keyboardType="email-address"
              label="Email công việc (để đăng nhập)"
              onChangeText={update('email')}
              placeholder={`ten@${STAFF_EMAIL_DOMAIN}`}
              size="compact"
              value={form.email}
            />
            <TextField
              autoCapitalize="none"
              autoComplete="off"
              error={errors.invitationEmail}
              keyboardType="email-address"
              label="Email nhận mật khẩu tạm"
              onChangeText={update('invitationEmail')}
              placeholder="Email cá nhân, vd. ten@gmail.com"
              size="compact"
              value={form.invitationEmail}
            />
            <TextField
              error={errors.lastName}
              label="Họ"
              maxLength={100}
              onChangeText={update('lastName')}
              placeholder="Vd. Nguyễn"
              size="compact"
              value={form.lastName}
            />
            <TextField
              error={errors.firstName}
              label="Tên"
              maxLength={100}
              onChangeText={update('firstName')}
              placeholder="Vd. Lan"
              size="compact"
              value={form.firstName}
            />
            <TextField
              autoCapitalize="none"
              autoComplete="off"
              error={errors.linkedAccountEmail}
              keyboardType="email-address"
              label="Email tài khoản cá nhân (không bắt buộc)"
              onChangeText={update('linkedAccountEmail')}
              placeholder="Email nhân viên dùng để mua/bán trên LootFast"
              size="compact"
              value={form.linkedAccountEmail}
            />
            <AppText tone="textSecondary" variant="footnote">
              Ticket và đơn mở quán của tài khoản cá nhân này sẽ chỉ do admin xử lý, để nhân viên
              không tự xử lý việc của mình.
            </AppText>
          </Card>

          {submitError ? <InlineAlert message={submitError} /> : null}

          <BrandButton loading={create.isPending} onPress={submit}>
            Tạo và gửi mật khẩu tạm
          </BrandButton>
        </View>
      </KeyboardAwareScrollView>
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
});
