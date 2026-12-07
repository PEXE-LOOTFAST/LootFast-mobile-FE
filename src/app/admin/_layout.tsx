import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { AdminTabBar } from '@/components/navigation/admin-tab-bar';
import { usePendingDeletions } from '@/features/admin/api/account-deletions';
import { useAuthSession } from '@/hooks/use-auth-session';
import { usePermissions } from '@/hooks/use-permissions';

// Khu vực quản trị có thanh tab riêng, tách khỏi người mua (tabs) và người bán (seller).
// Thêm tab mới = tạo thêm file trong src/app/admin, khai báo icon trong AdminTabIcons, quyền
// trong ADMIN_TAB_ACCESS rồi thêm một Screen ở đây.
export default function AdminLayout() {
  const { isBackOffice, user } = useAuthSession();
  const { can, home } = usePermissions();
  // Gọi trước lệnh return sớm (luật của hook). Số trên tab Quản lý nhắc admin còn yêu cầu xóa
  // tài khoản đang chờ, vì phải xử lý trong 30 ngày. Nhân viên không có quyền nên không gọi.
  const deletions = usePendingDeletions(
    isBackOffice && !user?.passwordChangeRequired && can('ACCOUNT_DELETION_MANAGE'),
  );
  const pendingDeletions = deletions.data?.length ?? 0;

  // Chặn ở layout để mọi tab con đều được bảo vệ, kể cả khi mở thẳng bằng URL.
  // Đây chỉ là chặn giao diện — quyền thật vẫn phải do API kiểm tra.
  if (!isBackOffice) return <Redirect href="/admin-login" />;
  // Còn mật khẩu tạm thì mọi API /admin trả 403: sang thẳng màn đổi mật khẩu, không dựng tab.
  if (user?.passwordChangeRequired) return <Redirect href="/change-password" />;

  return (
    <Tabs
      // Admin mở Tổng quan; nhân viên không xem được báo cáo nên mở thẳng hàng việc.
      initialRouteName={home === '/admin/overview' ? 'overview' : 'tickets'}
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <AdminTabBar {...props} />}
    >
      <Tabs.Screen name="overview" options={{ title: 'Tổng quan' }} />
      <Tabs.Screen name="tickets" options={{ title: 'Hỗ trợ' }} />
      <Tabs.Screen name="index" options={{ title: 'Duyệt quán' }} />
      <Tabs.Screen name="moderation" options={{ title: 'Kiểm duyệt' }} />
      <Tabs.Screen
        name="manage"
        options={{
          title: 'Quản lý',
          tabBarBadge: pendingDeletions > 0 ? pendingDeletions : undefined,
        }}
      />
      <Tabs.Screen name="settings" options={{ title: 'Cài đặt' }} />
    </Tabs>
  );
}
