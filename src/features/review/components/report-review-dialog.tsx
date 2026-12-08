import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { BrandButton } from '@/components/ui/brand-button';
import { InlineAlert } from '@/components/ui/inline-alert';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing, StaticColors } from '@/constants/theme';
import {
  REPORT_NOTE_MAX_LENGTH,
  REVIEW_REPORT_REASONS,
  toReviewReportErrorMessage,
  type ReviewReportReason,
} from '@/features/review/api/review-reports';
import { useReportReview } from '@/features/review/api/use-reviews';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { useTheme } from '@/hooks/use-theme';
import { ApiException } from '@/lib/api-client';
import { showToast } from '@/lib/toast';

const FINAL_CODES = new Set(['ALREADY_REPORTED', 'REVIEW_NOT_ALLOWED', 'REVIEW_NOT_FOUND']);

type ReportReviewDialogProps = {
  /** Đánh giá đang báo cáo; null là hộp thoại đang đóng. */
  review: { reviewId: string; authorName: string } | null;
  onClose: () => void;
};

/**
 * Chọn lý do và ghi chú rồi gửi báo cáo một đánh giá. Nơi dùng gắn `key` theo đánh giá để mỗi lần
 * mở là một form trống. Lỗi hiện ngay trong hộp thoại vì toast bị Modal che mất.
 */
export function ReportReviewDialog({ review, onClose }: ReportReviewDialogProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const report = useReportReview();
  const [reason, setReason] = useState<ReviewReportReason | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const trimmedNote = note.trim();
  // Lý do "khác" mà không ghi gì thì admin không biết vi phạm ở đâu.
  const needsNote = reason === 'OTHER' && trimmedNote.length === 0;

  const submit = () => {
    if (!review || !reason || needsNote) return;
    setError(undefined);
    report.mutate(
      { reviewId: review.reviewId, reason, note: trimmedNote || undefined },
      {
        onSuccess: () => {
          onClose();
          showToast('Đã gửi báo cáo. LootFast sẽ xem xét đánh giá này.', { tone: 'success' });
        },
        onError: (failure) => {
          // Đã báo cáo từ trước, đánh giá của chính mình, hoặc đánh giá vừa bị ẩn: gửi lại cũng
          // vô ích, nên đóng hộp thoại và nói rõ lý do.
          if (failure instanceof ApiException && FINAL_CODES.has(failure.code)) {
            onClose();
            showToast(toReviewReportErrorMessage(failure));
            return;
          }
          setError(toReviewReportErrorMessage(failure));
        },
      },
    );
  };

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={review !== null}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + Spacing.lg,
            paddingBottom: Math.max(insets.bottom, keyboardHeight) + Spacing.lg,
          },
        ]}
      >
        <Pressable
          accessibilityLabel="Đóng"
          accessibilityRole="button"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />

        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AppText accessibilityRole="header" variant="title" weight="heavy">
              Báo cáo đánh giá
            </AppText>
            <AppText tone="textSecondary" style={styles.paragraph}>
              {review ? `Đánh giá của ${review.authorName}. ` : ''}Chọn lý do, LootFast sẽ xem xét
              và ẩn đánh giá nếu vi phạm. Người viết không biết ai đã báo cáo.
            </AppText>

            <View accessibilityRole="radiogroup" style={styles.reasons}>
              {REVIEW_REPORT_REASONS.map((option) => {
                const selected = option.value === reason;

                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      setError(undefined);
                      setReason(option.value);
                    }}
                    style={({ pressed }) => [
                      styles.reason,
                      {
                        borderColor: selected ? theme.primary : theme.border,
                        backgroundColor: selected ? theme.primarySoft : theme.backgroundElement,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.radio,
                        { borderColor: selected ? theme.primary : theme.textSecondary },
                      ]}
                    >
                      {selected ? (
                        <View style={[styles.radioDot, { backgroundColor: theme.primary }]} />
                      ) : null}
                    </View>
                    <View style={styles.reasonCopy}>
                      <AppText weight="bold">{option.label}</AppText>
                      <AppText tone="textSecondary" variant="footnote">
                        {option.description}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <TextField
              label={reason === 'OTHER' ? 'Ghi chú (bắt buộc)' : 'Ghi chú (không bắt buộc)'}
              maxLength={REPORT_NOTE_MAX_LENGTH}
              multiline
              numberOfLines={3}
              onChangeText={(text) => {
                setError(undefined);
                setNote(text);
              }}
              placeholder="Vd. Đánh giá chứa số điện thoại của nhân viên quán."
              size="compact"
              value={note}
            />
            <AppText align="right" tone="textSecondary" variant="footnote">
              {trimmedNote.length}/{REPORT_NOTE_MAX_LENGTH}
            </AppText>

            {error ? <InlineAlert message={error} /> : null}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={report.isPending}
                onPress={onClose}
                style={({ pressed }) => [
                  styles.cancel,
                  { backgroundColor: theme.background, borderColor: theme.border },
                  pressed && styles.pressed,
                ]}
              >
                <AppText weight="bold">Huỷ</AppText>
              </Pressable>
              <View style={styles.confirm}>
                <BrandButton
                  disabled={!reason || needsNote}
                  loading={report.isPending}
                  onPress={submit}
                >
                  Gửi báo cáo
                </BrandButton>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', paddingHorizontal: Spacing.lg },
  backdrop: { backgroundColor: StaticColors.backdrop },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '100%',
    alignSelf: 'center',
    borderRadius: Radius.xxl,
    overflow: 'hidden',
  },
  content: { gap: Spacing.md, padding: Spacing.xl },
  paragraph: { lineHeight: 20 },
  reasons: { gap: Spacing.sm },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  radio: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: Radius.full,
  },
  radioDot: { width: 10, height: 10, borderRadius: Radius.full },
  reasonCopy: { flex: 1, gap: Spacing.xxs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  cancel: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
  },
  confirm: { flex: 1 },
  pressed: { opacity: 0.85 },
});
