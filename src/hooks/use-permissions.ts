import { useMemo } from 'react';

import { useAuthSession } from '@/hooks/use-auth-session';
import { backOfficeHome, permissionsOf, type Permission } from '@/lib/permissions';

/** Quyền back-office của phiên hiện tại, suy ra từ role giống cách backend làm. */
export function usePermissions() {
  const { user } = useAuthSession();
  const roles = user?.roles;

  return useMemo(() => {
    const granted = permissionsOf(roles ?? []);

    return {
      can: (permission: Permission) => granted.has(permission),
      home: backOfficeHome(roles ?? []),
    };
  }, [roles]);
}
