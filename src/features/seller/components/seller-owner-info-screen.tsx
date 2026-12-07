import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { InlineAlert } from '@/components/ui/inline-alert';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { SellerFormCard } from '@/features/seller/components/seller-form-card';
import { SellerPageScaffold } from '@/features/seller/components/seller-page-scaffold';
import { useMerchantCurrentUser } from '@/features/seller/hooks/use-merchant-shop';
import { useTheme } from '@/hooks/use-theme';
import { toDisplayPhone } from '@/lib/phone';

const goToSettings = () => router.navigate('/seller/settings');

/**
 * Thông tin chủ quán đọc từ `GET /users/me`, chỉ để xem. Họ tên và số điện thoại sửa ở Hồ sơ tài
 * khoản (`PUT /users/me/profile`, dùng chung một tài khoản), nên màn này dẫn sang đó thay vì báo
 * "sắp ra mắt".
 */
export function SellerOwnerInfoScreen() {
  const theme = useTheme();
  const { data: currentUser, isLoading, isError } = useMerchantCurrentUser();

  if (isLoading) {
    return (
      <SellerOwnerInfoScaffold>
        <View style={styles.loading}>
          <ActivityIndicator color={theme.primary} />
        </View>
      </SellerOwnerInfoScaffold>
    );
  }

  if (isError || !currentUser) {
    return (
      <SellerOwnerInfoScaffold>
        <InlineAlert message="Không tải được thông tin tài khoản. Kiểm tra kết nối rồi thử lại." />
      </SellerOwnerInfoScaffold>
    );
  }

  const fullName = currentUser.displayName ?? '';
  const email = currentUser.email ?? '';
  // Chỉ thêm số 0 đầu cho số 9 chữ số của backend; số đã có 0 đầu giữ nguyên, tránh hiện "00…".
  const phone = toDisplayPhone(currentUser.phoneNumber);

  return (
    <SellerOwnerInfoScaffold>
      <SellerFormCard>
        <TextField
          size="compact"
          editable={false}
          label="Họ và tên"
          placeholder="Chưa cập nhật"
          value={fullName}
        />
        <TextField
          size="compact"
          editable={false}
          label="Email"
          placeholder="Chưa cập nhật"
          value={email}
        />
        <TextField
          size="compact"
          editable={false}
          label="Số điện thoại"
          placeholder="Chưa cập nhật"
          value={phone}
        />
      </SellerFormCard>

      <Pressable
        accessibilityRole="link"
        hitSlop={Spacing.sm}
        onPress={() => router.navigate('/profile-info')}
      >
        <AppText align="center" tone="textSecondary" variant="bodySm">
          Muốn đổi họ tên hay số điện thoại?{' '}
          <AppText tone="primary" variant="bodySm" weight="bold">
            Sửa trong Hồ sơ tài khoản
          </AppText>
        </AppText>
      </Pressable>
    </SellerOwnerInfoScaffold>
  );
}

function SellerOwnerInfoScaffold({ children }: { children: ReactNode }) {
  return (
    <SellerPageScaffold
      onPressBack={goToSettings}
      subtitle="Họ tên, email và số điện thoại của bạn"
      title="Thông tin & Liên hệ"
    >
      {children}
    </SellerPageScaffold>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 },
});
