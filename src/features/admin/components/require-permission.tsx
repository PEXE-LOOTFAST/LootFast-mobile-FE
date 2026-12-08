import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { usePermissions } from '@/hooks/use-permissions';
import type { Permission } from '@/lib/permissions';

type RequirePermissionProps = {
  /** Đủ một trong các quyền này là được vào. */
  anyOf: Permission[];
  children: ReactNode;
};

/**
 * Chặn màn quản trị khi mở thẳng bằng URL mà tài khoản không có quyền: đưa về tab đầu của tài
 * khoản thay vì để màn gọi API rồi nhận 403. Quyền thật vẫn do backend kiểm tra.
 */
export function RequirePermission({ anyOf, children }: RequirePermissionProps) {
  const { can, home } = usePermissions();
  if (!anyOf.some(can)) return <Redirect href={home} />;

  return children;
}
