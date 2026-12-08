import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { useAuthSession } from '@/hooks/use-auth-session';

const CHANGE_PASSWORD_PATH = '/change-password';

/**
 * Giữ tài khoản đang dùng mật khẩu tạm ở màn đổi mật khẩu, dù cờ đến từ phản hồi đăng nhập hay từ
 * lỗi 403 PASSWORD_CHANGE_REQUIRED của bất kỳ API nào. Đặt một lần ở layout gốc thay vì lặp ở từng
 * khu (người mua, người bán, quản trị).
 */
export function PasswordChangeGate() {
  const { isAuthenticated, user } = useAuthSession();
  const pathname = usePathname();
  const mustChange = isAuthenticated && user?.passwordChangeRequired === true;

  useEffect(() => {
    if (mustChange && pathname !== CHANGE_PASSWORD_PATH) router.replace(CHANGE_PASSWORD_PATH);
  }, [mustChange, pathname]);

  return null;
}
