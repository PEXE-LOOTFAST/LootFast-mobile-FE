import { Badge } from '@/components/ui/badge';
import { usePremiumStatus, type PlanAudience } from '@/features/premium/api/premium';

type PremiumBadgeProps = {
  audience: PlanAudience;
  enabled: boolean;
};

/**
 * Nhãn "Premium" trung tính cho tài khoản đã có gói (mua ngoài app hoặc admin cấp): không bấm
 * được, không kèm giá hay cách mua. Chưa có gói hoặc lỗi tải thì không hiện gì.
 */
export function PremiumBadge({ audience, enabled }: PremiumBadgeProps) {
  const status = usePremiumStatus(audience, enabled);

  return status.data?.isPremium ? <Badge label="Premium" size="sm" tone="primarySoft" /> : null;
}
