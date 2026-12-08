import { AdminModerationScreen } from '@/features/admin/components/admin-moderation-screen';
import { RequirePermission } from '@/features/admin/components/require-permission';

export default function AdminModerationRoute() {
  return (
    <RequirePermission anyOf={['REVIEW_MODERATE', 'DEAL_IMAGE_MODERATE']}>
      <AdminModerationScreen />
    </RequirePermission>
  );
}
