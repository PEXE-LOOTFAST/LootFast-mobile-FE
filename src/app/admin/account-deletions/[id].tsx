import { useLocalSearchParams } from 'expo-router';

import { AccountDeletionDetailScreen } from '@/features/admin/components/account-deletion-detail-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

// Tab navigator giữ màn này khi đổi sang yêu cầu khác; key theo id để lỗi và hộp thoại của yêu cầu
// trước không sót sang yêu cầu sau.
export default function AccountDeletionDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <RequirePermission anyOf={['ACCOUNT_DELETION_MANAGE']}>
      <AccountDeletionDetailScreen key={id} />
    </RequirePermission>
  );
}
