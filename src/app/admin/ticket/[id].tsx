import { useLocalSearchParams } from 'expo-router';

import { RequirePermission } from '@/features/admin/components/require-permission';
import { TicketDetailScreen } from '@/features/admin/components/ticket-detail-screen';

// Tab navigator giữ màn này khi mở ticket khác; key theo id để lỗi và hộp thoại của ticket trước
// không sót sang ticket sau.
export default function AdminTicketDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <RequirePermission anyOf={['SUPPORT_TICKET_HANDLE']}>
      <TicketDetailScreen key={id} />
    </RequirePermission>
  );
}
