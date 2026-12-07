import { RequirePermission } from '@/features/admin/components/require-permission';
import { StaffNewScreen } from '@/features/admin/components/staff-new-screen';

export default function AdminNewStaffRoute() {
  return (
    <RequirePermission anyOf={['STAFF_MANAGE']}>
      <StaffNewScreen />
    </RequirePermission>
  );
}
