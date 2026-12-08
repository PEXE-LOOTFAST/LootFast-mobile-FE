import { DealPostingGate } from '@/features/seller/components/deal-posting-gate';
import { SellerNewDealScreen } from '@/features/seller/components/seller-new-deal-screen';
import { withSellerApproval } from '@/features/seller/components/seller-approved-only';

function NewDealRoute() {
  return (
    <DealPostingGate>
      <SellerNewDealScreen />
    </DealPostingGate>
  );
}

export default withSellerApproval(NewDealRoute, 'Đăng deal mới');
