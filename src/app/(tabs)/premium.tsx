import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

/**
 * Bản này không bán gói trong app (xem PURCHASES_ENABLED): ai mở /premium (link cũ, thông báo cũ)
 * đều được đưa về màn họ vừa rời, mặc định là tab Tài khoản. Cố ý không import màn mua gói cũ để
 * bản build không chứa giá và thông tin chuyển khoản.
 */
export default function PremiumRoute() {
  const { from } = useLocalSearchParams<{ from?: string }>();

  return <Redirect href={(from ?? '/profile') as Href} />;
}
