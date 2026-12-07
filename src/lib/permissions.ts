import type { AuthRole } from '@/lib/auth-session';

/**
 * Thao tác back-office, chép từ enum Permission của backend (security/Permission.java). Backend
 * mới là nơi kiểm tra quyền thật ở từng endpoint /admin/*; bảng ở đây chỉ để app ẩn những tab và
 * nút mà tài khoản không dùng được, thay vì để người dùng bấm vào rồi nhận 403.
 */
export type Permission =
  | 'SUPPORT_TICKET_HANDLE'
  | 'MERCHANT_APPLICATION_REVIEW'
  | 'DEAL_IMAGE_MODERATE'
  | 'REVIEW_MODERATE'
  | 'SUPPORT_TICKET_ADMIN_QUEUE'
  | 'LINKED_ACCOUNT_CASES'
  | 'ACCOUNT_MANAGE'
  | 'ACCOUNT_DELETION_MANAGE'
  | 'MERCHANT_SANCTION'
  | 'REFUND_MANAGE'
  | 'PREMIUM_MANAGE'
  | 'SYSTEM_CONFIG'
  | 'SYSTEM_REPORT_VIEW'
  | 'STAFF_MANAGE';

const STAFF_PERMISSIONS: readonly Permission[] = [
  'SUPPORT_TICKET_HANDLE',
  'MERCHANT_APPLICATION_REVIEW',
  'DEAL_IMAGE_MODERATE',
  'REVIEW_MODERATE',
];

const ALL_PERMISSIONS: readonly Permission[] = [
  ...STAFF_PERMISSIONS,
  'SUPPORT_TICKET_ADMIN_QUEUE',
  'LINKED_ACCOUNT_CASES',
  'ACCOUNT_MANAGE',
  'ACCOUNT_DELETION_MANAGE',
  'MERCHANT_SANCTION',
  'REFUND_MANAGE',
  'PREMIUM_MANAGE',
  'SYSTEM_CONFIG',
  'SYSTEM_REPORT_VIEW',
  'STAFF_MANAGE',
];

/** Khớp RolePermissions.GRANTS của backend: ADMIN có mọi quyền, STAFF chỉ bốn việc vận hành. */
const GRANTS: Record<AuthRole, readonly Permission[]> = {
  ADMIN: ALL_PERMISSIONS,
  STAFF: STAFF_PERMISSIONS,
  MERCHANT: [],
  BUYER: [],
};

export function permissionsOf(roles: readonly string[]): Set<Permission> {
  const result = new Set<Permission>();
  for (const role of roles) {
    for (const permission of GRANTS[role as AuthRole] ?? []) result.add(permission);
  }

  return result;
}

/** Tài khoản nội bộ (ADMIN hoặc STAFF): vào khu /admin, không tự xóa tài khoản, không dùng Google. */
export function isBackOfficeRole(roles: readonly string[]): boolean {
  return roles.includes('ADMIN') || roles.includes('STAFF');
}

/**
 * Tab mở đầu tiên của khu quản trị. Admin vào Tổng quan; nhân viên không xem được báo cáo hệ
 * thống nên vào thẳng hàng việc của mình.
 */
export function backOfficeHome(roles: readonly string[]) {
  const permissions = permissionsOf(roles);
  if (permissions.has('SYSTEM_REPORT_VIEW')) return '/admin/overview' as const;
  if (permissions.has('SUPPORT_TICKET_HANDLE')) return '/admin/tickets' as const;

  return '/admin' as const;
}
