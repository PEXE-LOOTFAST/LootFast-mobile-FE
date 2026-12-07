import { useLocalSearchParams } from 'expo-router';

import { RequirePermission } from '@/features/admin/components/require-permission';
import { StaffDetailScreen } from '@/features/admin/components/staff-detail-screen';

// key theo id: lỗi và hộp thoại của nhân viên trước không sót sang nhân viên sau.
export default function AdminStaffDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <RequirePermission anyOf={['STAFF_MANAGE']}>
      <StaffDetailScreen key={id} />
    </RequirePermission>
  );
}
