import { AdminTicketsScreen } from '@/features/admin/components/admin-tickets-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

export default function AdminTicketsRoute() {
  return (
    <RequirePermission anyOf={['SUPPORT_TICKET_HANDLE']}>
      <AdminTicketsScreen />
    </RequirePermission>
  );
}
