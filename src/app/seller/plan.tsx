import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

/**
 * Bản này không bán gói Người bán trong app (xem PURCHASES_ENABLED): mở /seller/plan thì quay về
 * màn trước, mặc định là Cài đặt quán. Cố ý không import màn mua gói cũ để bản build không chứa
 * giá và thông tin chuyển khoản.
 */
export default function SellerPlanRoute() {
  const { from } = useLocalSearchParams<{ from?: string }>();

  return <Redirect href={(from ?? '/seller/settings') as Href} />;
}
