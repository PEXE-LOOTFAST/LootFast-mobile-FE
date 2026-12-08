import type { Permission } from '@/lib/permissions';

type Can = (permission: Permission) => boolean;

/**
 * Tab nào của khu quản trị mở được với quyền nào. Key trùng tên route trong src/app/admin (như
 * AdminTabIcons). Nhân viên không có quyền xem báo cáo hệ thống, quản lý tài khoản hay cấu hình nên
 * chỉ thấy các tab việc vận hành; Cài đặt (giao diện, đăng xuất) thì ai cũng có.
 */
export const ADMIN_TAB_ACCESS: Record<string, (can: Can) => boolean> = {
  overview: (can) => can('SYSTEM_REPORT_VIEW'),
  tickets: (can) => can('SUPPORT_TICKET_HANDLE'),
  index: (can) => can('MERCHANT_APPLICATION_REVIEW'),
  moderation: (can) => can('REVIEW_MODERATE') || can('DEAL_IMAGE_MODERATE'),
  manage: (can) => can('ACCOUNT_MANAGE'),
  settings: () => true,
};
