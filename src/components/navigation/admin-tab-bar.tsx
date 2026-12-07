import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useMemo } from 'react';

import { AdminTabIcons } from '@/components/navigation/admin-tab-icons';
import { TabBar } from '@/components/navigation/tab-bar';
import { ADMIN_TAB_ACCESS } from '@/features/admin/access';
import { usePermissions } from '@/hooks/use-permissions';

// Không có nút nổi ở giữa: admin không có thao tác nào nổi trội hơn hẳn các mục còn lại.
// Chỉ vẽ tab mà tài khoản có quyền: TabBar bỏ qua route không có trong bảng icon.
export function AdminTabBar(props: BottomTabBarProps) {
  const { can } = usePermissions();
  const icons = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(AdminTabIcons).filter(([route]) => ADMIN_TAB_ACCESS[route]?.(can) ?? false),
      ),
    [can],
  );

  return <TabBar {...props} icons={icons} iconSize={22} />;
}
