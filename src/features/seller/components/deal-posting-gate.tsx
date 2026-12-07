import type { ReactNode } from 'react';

import { usePendingDeletion } from '@/features/account-deletion/api/use-account-deletion';
import { DeletionPendingNotice } from '@/features/account-deletion/components/deletion-pending-banner';
import { SellerPageScaffold } from '@/features/seller/components/seller-page-scaffold';

/**
 * Backend không nhận deal mới (tạo hay đăng) khi tài khoản đang chờ xóa
 * (409 ACCOUNT_DELETION_PENDING). Báo ngay ở tab Đăng deal thay vì để người bán điền xong form
 * mới gặp lỗi; hủy yêu cầu xóa là form hiện lại.
 */
export function DealPostingGate({ children }: { children: ReactNode }) {
  const pending = usePendingDeletion();

  if (!pending) return <>{children}</>;

  return (
    <SellerPageScaffold subtitle="Tài khoản đang chờ xóa" title="Đăng deal">
      <DeletionPendingNotice
        description="Trong lúc chờ xóa, quán không tạo hay đăng deal mới được. Đơn khách đã đặt vẫn cần giao như bình thường. Đổi ý thì hủy yêu cầu để đăng deal tiếp."
        request={pending}
      />
    </SellerPageScaffold>
  );
}
