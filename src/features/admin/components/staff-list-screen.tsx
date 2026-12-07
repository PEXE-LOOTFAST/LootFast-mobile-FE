import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { EmptyCard } from '@/components/ui/empty-card';
import { ErrorState } from '@/components/ui/error-state';
import { Icon } from '@/components/ui/icon';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { TabHeader } from '@/components/ui/tab-header';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { toStaffErrorMessage } from '@/features/admin/api/admin-error-messages';
import {
  STAFF_STATUS_LABEL,
  useStaffList,
  type StaffDto,
  type StaffStatus,
} from '@/features/admin/api/staff';
import { StaffAuditLog } from '@/features/admin/components/staff-audit-log';
import { AdminIcons } from '@/features/admin/constants/icons';
import { useTheme } from '@/hooks/use-theme';

type StaffTab = 'staff' | 'log';

const TABS: { id: StaffTab; label: string }[] = [
  { id: 'staff', label: 'Nhân viên' },
  { id: 'log', label: 'Nhật ký' },
];

export const STAFF_STATUS_TONE: Record<StaffStatus, BadgeTone> = {
  PENDING_PASSWORD_CHANGE: 'accent',
  ACTIVE: 'primarySoft',
  DEACTIVATED: 'neutral',
};

export const staffName = (staff: StaffDto) =>
  `${staff.lastName} ${staff.firstName}`.trim() || staff.email;

/** Danh sách nhân viên và nhật ký thao tác của cả nhóm; mở từ tab Quản lý. */
export function StaffListScreen() {
  const theme = useTheme();
  const [tab, setTab] = useState<StaffTab>('staff');
  const staff = useStaffList();
  const items = (staff.data?.pages ?? []).flatMap((page) => page.items);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader
        onBack={() => router.navigate('/admin/manage')}
        subtitle="Tài khoản nội bộ xử lý ticket, duyệt quán, kiểm duyệt"
        title="Nhân viên"
        variant="admin"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          tab === 'staff' ? (
            <RefreshControl
              onRefresh={() => void staff.refetch()}
              refreshing={staff.isRefetching && !staff.isFetchingNextPage}
              tintColor={theme.primary}
            />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <SegmentedTabs items={TABS} onChange={setTab} value={tab} />

          {tab === 'log' ? (
            <StaffAuditLog />
          ) : (
            <>
              <BrandButton onPress={() => router.navigate('/admin/staff/new')}>
                Thêm nhân viên
              </BrandButton>

              {staff.isPending ? (
                <ActivityIndicator color={theme.primary} size="large" style={styles.loader} />
              ) : staff.isError ? (
                <ErrorState
                  message={toStaffErrorMessage(staff.error)}
                  onRetry={() => void staff.refetch()}
                  retrying={staff.isRefetching}
                />
              ) : items.length === 0 ? (
                <EmptyCard
                  description="Tạo tài khoản cho nhân viên; mật khẩu tạm được gửi thẳng vào email của họ."
                  title="Chưa có nhân viên nào"
                />
              ) : (
                items.map((item) => <StaffRow key={item.staffId} staff={item} />)
              )}

              {staff.hasNextPage ? (
                <BrandButton
                  loading={staff.isFetchingNextPage}
                  onPress={() => void staff.fetchNextPage()}
                  variant="outline"
                >
                  Tải thêm
                </BrandButton>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StaffRow({ staff }: { staff: StaffDto }) {
  const theme = useTheme();

  return (
    <Card
      accessibilityLabel={`${staffName(staff)}, ${STAFF_STATUS_LABEL[staff.status]}. Mở chi tiết`}
      gap="xs"
      onPress={() =>
        router.navigate({ pathname: '/admin/staff/[id]', params: { id: staff.staffId } })
      }
    >
      <View style={styles.row}>
        <AppText numberOfLines={1} style={styles.name} weight="bold">
          {staffName(staff)}
        </AppText>
        <Badge
          label={STAFF_STATUS_LABEL[staff.status]}
          size="sm"
          tone={STAFF_STATUS_TONE[staff.status]}
        />
        <Icon name={AdminIcons.chevronRight} color={theme.textSecondary} size={16} />
      </View>
      <AppText numberOfLines={1} tone="textSecondary" variant="footnote">
        {staff.email}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 120 },
  body: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.md,
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  loader: { marginTop: Spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { flex: 1, minWidth: 0 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  entryCopy: { flex: 1, gap: Spacing.xxs },
});

/** Lối vào quản lý nhân viên, đặt ở đầu tab Quản lý (chỉ tài khoản có quyền STAFF_MANAGE). */
export function StaffEntryCard() {
  const theme = useTheme();

  return (
    <Card
      accessibilityLabel="Nhân viên. Tạo, gửi lại mật khẩu tạm, vô hiệu hóa, xem nhật ký"
      onPress={() => router.navigate('/admin/staff')}
      style={styles.entry}
    >
      <View style={styles.entryCopy}>
        <AppText weight="bold">Nhân viên</AppText>
        <AppText tone="textSecondary" variant="bodySm">
          Tạo tài khoản, gửi lại mật khẩu tạm, vô hiệu hóa, xem nhật ký
        </AppText>
      </View>
      <Icon name={AdminIcons.chevronRight} color={theme.textSecondary} size={18} />
    </Card>
  );
}
