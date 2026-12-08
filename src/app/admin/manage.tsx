import { AdminManageScreen } from '@/features/admin/components/admin-manage-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

export default function AdminManageRoute() {
  return (
    <RequirePermission anyOf={['ACCOUNT_MANAGE']}>
      <AdminManageScreen />
    </RequirePermission>
  );
}
