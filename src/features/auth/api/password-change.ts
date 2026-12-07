import { useMutation } from '@tanstack/react-query';

import { toAuthUser, type SigninResponse } from '@/features/auth/api/signin';
import { apiRequest } from '@/lib/api-client';
import { authenticate, authenticateAsAdmin } from '@/lib/auth-session';
import { isBackOfficeRole } from '@/lib/permissions';

export type PasswordChangePayload = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

/**
 * Đổi mật khẩu khi đã đăng nhập (POST /auth/password/change). Backend thu hồi mọi phiên cũ và trả
 * cặp token mới không còn cờ mật khẩu tạm, nên mở lại phiên bằng token đó.
 */
export function useChangePassword(onSuccess: (response: SigninResponse) => void) {
  return useMutation({
    mutationFn: (payload: PasswordChangePayload) =>
      apiRequest<SigninResponse>('/auth/password/change', { method: 'POST', body: payload }),
    onSuccess: async (response) => {
      const tokens = { accessToken: response.accessToken, refreshToken: response.refreshToken };
      const user = toAuthUser(response);
      if (isBackOfficeRole(response.roles)) await authenticateAsAdmin(tokens, user);
      else await authenticate(tokens, user);
      onSuccess(response);
    },
  });
}
