import { RequirePermission } from '@/features/admin/components/require-permission';
import { StaffListScreen } from '@/features/admin/components/staff-list-screen';

export default function AdminStaffRoute() {
  return (
    <RequirePermission anyOf={['STAFF_MANAGE']}>
      <StaffListScreen />
    </RequirePermission>
  );
}
