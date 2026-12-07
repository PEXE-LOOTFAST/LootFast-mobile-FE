import { AccountDeletionsScreen } from '@/features/admin/components/account-deletions-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

export default function AccountDeletionsRoute() {
  return (
    <RequirePermission anyOf={['ACCOUNT_DELETION_MANAGE']}>
      <AccountDeletionsScreen />
    </RequirePermission>
  );
}
