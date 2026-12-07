import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';

import { signinRequest, toAuthUser, type SigninPayload } from '@/features/auth/api/signin';
import { authenticate, authenticateAsAdmin } from '@/lib/auth-session';
import { backOfficeHome, isBackOfficeRole } from '@/lib/permissions';

export function useSignin(onSuccess: () => void) {
  return useMutation({
    mutationFn: (payload: SigninPayload) => signinRequest(payload),
    // Lưu token trước khi gọi onSuccess: điều hướng xong là mọi request sau đã có Authorization.
    onSuccess: async (response) => {
      // Tài khoản nội bộ (admin, nhân viên) đăng nhập ở cổng nào cũng vào thẳng khu /admin.
      if (isBackOfficeRole(response.roles)) {
        await authenticateAsAdmin(
          { accessToken: response.accessToken, refreshToken: response.refreshToken },
          toAuthUser(response),
        );
        router.replace(backOfficeHome(response.roles));
        return;
      }

      await authenticate(
        { accessToken: response.accessToken, refreshToken: response.refreshToken },
        toAuthUser(response),
      );
      onSuccess();
    },
  });
}
