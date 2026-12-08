import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Popover } from '@/components/ui/popover';
import { FontSize, FontWeight, Radius, Spacing } from '@/constants/theme';
import type { ReviewDto } from '@/features/review/api/reviews';
import { StarRating } from '@/features/review/components/star-rating';
import { ReviewIcons } from '@/features/review/constants/icons';
import { getInitials } from '@/features/profile/get-initials';
import { useAnchor } from '@/hooks/use-anchor';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/format';

type ReviewItemProps = {
  review: ReviewDto;
  /** Có thì hiện nút ⋮ với mục "Báo cáo đánh giá"; bỏ trống với đánh giá của chính mình. */
  onReport?: () => void;
  /** Đã báo cáo trong phiên này: mục báo cáo đổi thành "Đã báo cáo" và không bấm được. */
  reported?: boolean;
};

const MENU_WIDTH = 220;

/** Một đánh giá: người viết, số sao, ngày, nhận xét và phản hồi của quán (nếu có). */
export function ReviewItem({ review, onReport, reported = false }: ReviewItemProps) {
  const theme = useTheme();
  const { ref: menuRef, anchor, open: openMenu, close: closeMenu } = useAnchor();
  const author = review.authorName.trim() || 'Khách hàng';
  const createdAt = new Date(review.createdAt);

  return (
    <View style={styles.container}>
      <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
        <Text style={[styles.initials, { color: theme.primary }]}>{getInitials(author)}</Text>
      </View>

      <View style={styles.copy}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={[styles.author, { color: theme.text }]}>
            {author}
          </Text>
          <StarRating value={review.rating} size={12} />
          {Number.isNaN(createdAt.getTime()) ? null : (
            <Text style={[styles.date, { color: theme.textSecondary }]}>
              {formatShortDate(createdAt)}
            </Text>
          )}
          {onReport ? (
            <Pressable
              ref={menuRef}
              accessibilityLabel={`Tuỳ chọn cho đánh giá của ${author}`}
              accessibilityRole="button"
              hitSlop={Spacing.sm}
              onPress={openMenu}
              style={({ pressed }) => [styles.more, pressed && styles.pressed]}
            >
              <Icon name={ReviewIcons.more} color={theme.textSecondary} size={18} />
            </Pressable>
          ) : null}
        </View>

        {review.comment ? (
          <Text style={[styles.comment, { color: theme.text }]}>{review.comment}</Text>
        ) : null}

        {review.merchantReply ? (
          <View style={[styles.reply, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.replyLabel, { color: theme.primary }]}>Phản hồi từ quán</Text>
            <Text style={[styles.replyText, { color: theme.text }]}>{review.merchantReply}</Text>
          </View>
        ) : null}
      </View>

      {onReport ? (
        <Popover align="right" anchor={anchor} onClose={closeMenu} width={MENU_WIDTH}>
          <Pressable
            accessibilityRole="menuitem"
            accessibilityState={{ disabled: reported }}
            disabled={reported}
            onPress={() => {
              closeMenu();
              onReport();
            }}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <Icon
              name={reported ? ReviewIcons.check : ReviewIcons.flag}
              color={reported ? theme.textSecondary : theme.danger}
              size={18}
            />
            <AppText tone={reported ? 'textSecondary' : 'danger'} weight="bold">
              {reported ? 'Đã báo cáo đánh giá này' : 'Báo cáo đánh giá'}
            </AppText>
          </Pressable>
        </Popover>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: Spacing.md },
  avatar: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  initials: { fontSize: FontSize.footnote, fontWeight: FontWeight.bold },
  copy: { flex: 1, gap: Spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  // Nút ⋮ đẩy sang mép phải của dòng tên; hitSlop nới vùng chạm cho đủ ngón tay.
  more: { marginLeft: 'auto', padding: Spacing.xxs },
  pressed: { opacity: 0.6 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    paddingHorizontal: Spacing.xs,
  },
  author: { flexShrink: 1, fontSize: FontSize.body, fontWeight: FontWeight.bold },
  date: { fontSize: FontSize.footnote },
  comment: { fontSize: FontSize.body, lineHeight: 21 },
  reply: { gap: Spacing.xxs, borderRadius: Radius.md, padding: 10 },
  replyLabel: { fontSize: FontSize.footnote, fontWeight: FontWeight.bold },
  replyText: { fontSize: FontSize.bodySm, lineHeight: 19 },
});
