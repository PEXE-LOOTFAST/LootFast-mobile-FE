import { AdminOverviewScreen } from '@/features/admin/components/admin-overview-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

export default function AdminOverviewRoute() {
  return (
    <RequirePermission anyOf={['SYSTEM_REPORT_VIEW']}>
      <AdminOverviewScreen />
    </RequirePermission>
  );
}
