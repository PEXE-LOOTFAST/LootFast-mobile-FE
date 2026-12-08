import { RequirePermission } from '@/features/admin/components/require-permission';
import { StoreApprovalScreen } from '@/features/admin/components/store-approval-screen';

export default function AdminStoreApprovalRoute() {
  return (
    <RequirePermission anyOf={['MERCHANT_APPLICATION_REVIEW']}>
      <StoreApprovalScreen />
    </RequirePermission>
  );
}
