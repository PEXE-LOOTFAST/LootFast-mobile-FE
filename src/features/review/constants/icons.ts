import type { IconMap } from '@/components/ui/icon';

// SF Symbols chỉ có trên iOS, Android và web dùng Material Symbols — mỗi icon khai báo đủ cả hai tên.
export const ReviewIcons = {
  more: { ios: 'ellipsis', android: 'more_vert', web: 'more_vert' },
  flag: { ios: 'flag', android: 'flag', web: 'flag' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
} satisfies IconMap;
