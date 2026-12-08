import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { BrandButton } from '@/components/ui/brand-button';
import { Card } from '@/components/ui/card';
import { InlineAlert } from '@/components/ui/inline-alert';
import { KeyboardAwareScrollView } from '@/components/ui/keyboard-aware-scroll-view';
import { LoadingState } from '@/components/ui/loading-state';
import { TabHeader } from '@/components/ui/tab-header';
import { TextField } from '@/components/ui/text-field';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  DELETION_CONFIRM_WORD,
  DELETION_DUE_DAYS,
  DELETION_REASON_MAX_LENGTH,
  toAccountDeletionErrorMessage,
} from '@/features/account-deletion/api/account-deletion';
import {
  useCanRequestDeletion,
  useMyDeletionRequest,
  useRequestAccountDeletion,
} from '@/features/account-deletion/api/use-account-deletion';
import { DeletionPendingNotice } from '@/features/account-deletion/components/deletion-pending-banner';
import {
  ACCOUNT_DELETION_SUBJECT,
  SUPPORT_EMAIL,
} from '@/features/support/constants/privacy-policy';
import { LEGAL_URLS, openLegalPage } from '@/features/support/open-legal-page';
import { useAuthSession } from '@/hooks/use-auth-session';
import { useTheme } from '@/hooks/use-theme';
import { requireAuth } from '@/lib/auth-session';
import { showToast } from '@/lib/toast';

// Khớp việc backend làm khi duyệt xóa (AccountAnonymizer): dữ liệu cá nhân bị xóa hẳn, còn đơn
// hàng và giao dịch được giữ nhưng không còn gắn với người dùng.
const DELETED_DATA = [
  'Họ tên, email, số điện thoại và ảnh đại diện.',
  'Mật khẩu, liên kết đăng nhập Google và mọi phiên đăng nhập trên các máy.',
  'Món và quán yêu thích, bộ lọc đã lưu, gợi ý và thông báo của bạn.',
  'Nội dung chữ trong đánh giá bạn đã viết; tên hiện thành "Người dùng đã xóa".',
  'Nếu bạn bán hàng: quán ngừng hiển thị, deal bị gỡ, tài khoản nhận tiền và ảnh giấy phép bị xóa.',
];

const KEPT_DATA = [
  'Đơn hàng và giao dịch đã có (món, số lượng, số tiền, thời gian) để quán đối soát và để đáp ứng nghĩa vụ kế toán, pháp lý.',
  'Những dữ liệu này được giữ ở dạng ẩn danh: không còn gắn với tên, email hay số điện thoại của bạn.',
];

/** So khớp chữ xác nhận: bỏ khoảng trắng, không phân biệt hoa thường, chấp nhận gõ không dấu. */
function matchesConfirmWord(value: string) {
  const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();

  return plain(value) === plain(DELETION_CONFIRM_WORD);
}

async function openSupportMail() {
  try {
    await Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(ACCOUNT_DELETION_SUBJECT)}`,
    );
  } catch {
    showToast(`Không mở được ứng dụng email. Hãy gửi thư tới ${SUPPORT_EMAIL}.`, {
      tone: 'error',
      durationMs: 8000,
    });
  }
}

/**
 * Xóa tài khoản ngay trong app (yêu cầu của Google Play): nói rõ dữ liệu nào bị xóa, dữ liệu nào
 * được giữ ẩn danh, hạn xử lý, rồi xác nhận hai bước — bấm Tiếp tục, sau đó gõ chữ XÓA.
 */
export function AccountDeletionScreen() {
  const theme = useTheme();
  const { isAuthenticated, user } = useAuthSession();
  const canRequest = useCanRequestDeletion();
  const latest = useMyDeletionRequest();
  const pending = latest.data?.status === 'PENDING' ? latest.data : null;
  const scrollRef = useRef<ScrollView>(null);

  const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/support'));

  let content: ReactNode;
  if (!isAuthenticated) {
    content = (
      <Card gap="md">
        <AppText variant="bodyLg" weight="heavy">
          Đăng nhập để xóa tài khoản
        </AppText>
        <AppText tone="textSecondary" style={styles.paragraph}>
          Chúng tôi cần biết đúng tài khoản cần xóa, nên hãy đăng nhập trước rồi gửi yêu cầu.
        </AppText>
        <BrandButton onPress={() => requireAuth()}>Đăng nhập</BrandButton>
        <Pressable
          accessibilityRole="link"
          hitSlop={Spacing.sm}
          onPress={() => void openLegalPage(LEGAL_URLS.deleteAccount)}
        >
          <AppText align="center" tone="textSecondary" variant="bodySm">
            Không đăng nhập được? Gửi yêu cầu tại{' '}
            <AppText tone="primary" variant="bodySm" weight="bold">
              lootfast.id.vn/delete-account
            </AppText>
          </AppText>
        </Pressable>
      </Card>
    );
  } else if (!canRequest) {
    content = (
      <InlineAlert
        message={`Tài khoản quản trị (${user?.email ?? ''}) không tự xóa được trong app. Hãy liên hệ nhóm vận hành LootFast.`}
      />
    );
  } else if (latest.isPending) {
    content = <LoadingState label="Đang kiểm tra yêu cầu xóa..." size="small" />;
  } else if (pending) {
    content = (
      <>
        <DeletionPendingNotice
          description="LootFast sẽ xử lý trước hạn này và gửi email cho bạn khi xong. Trong lúc chờ, bạn vẫn đăng nhập và xem đơn cũ được nhưng không đặt đơn hay đăng deal mới."
          request={pending}
        />
        <DataSummary />
      </>
    );
  } else {
    // Không đọc được trạng thái vẫn cho gửi: backend trả lại yêu cầu đang chờ nếu đã có.
    content = (
      // Gửi xong thì thẻ "đang chờ xóa" thay form ở đầu màn; cuộn lên để người dùng thấy ngay.
      <DeletionForm onSent={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <TabHeader onBack={goBack} title="Xóa tài khoản" />
      <KeyboardAwareScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {content}
      </KeyboardAwareScrollView>
    </View>
  );
}

function BulletList({ items }: { items: string[] }) {
  const theme = useTheme();

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <View key={item} style={styles.bullet}>
          <AppText color={theme.primary} weight="heavy">
            •
          </AppText>
          <AppText style={[styles.paragraph, styles.bulletText]}>{item}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Ba khối giải thích: bị xóa, được giữ ẩn danh, thời gian xử lý. */
function DataSummary() {
  return (
    <>
      <Card gap="sm">
        <AppText accessibilityRole="header" variant="bodyLg" weight="heavy">
          Sẽ bị xóa
        </AppText>
        <BulletList items={DELETED_DATA} />
      </Card>

      <Card gap="sm">
        <AppText accessibilityRole="header" variant="bodyLg" weight="heavy">
          Được giữ ở dạng ẩn danh
        </AppText>
        <BulletList items={KEPT_DATA} />
      </Card>

      <Card gap="sm">
        <AppText accessibilityRole="header" variant="bodyLg" weight="heavy">
          Thời gian xử lý
        </AppText>
        <AppText style={styles.paragraph}>
          LootFast xử lý yêu cầu trong tối đa {DELETION_DUE_DAYS} ngày và gửi email cho bạn khi
          xong. Nếu tài khoản còn đơn chưa hoàn tất, deal đang bán hoặc khoản thanh toán chưa xong,
          chúng tôi sẽ liên hệ để bạn hoàn tất trước. Trong thời gian chờ, bạn hủy yêu cầu được bất
          cứ lúc nào.
        </AppText>
      </Card>
    </>
  );
}

function DeletionForm({ onSent }: { onSent: () => void }) {
  const theme = useTheme();
  const submit = useRequestAccountDeletion();
  const [reason, setReason] = useState('');
  const [step, setStep] = useState<'review' | 'confirm'>('review');
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState<string>();

  const trimmedReason = reason.trim();
  const confirmed = matchesConfirmWord(confirmText);

  const send = () => {
    if (!confirmed) return;
    setError(undefined);
    submit.mutate(trimmedReason || undefined, {
      onSuccess: () => {
        showToast('Đã gửi yêu cầu xóa tài khoản', { tone: 'success' });
        onSent();
      },
      onError: (failure) => setError(toAccountDeletionErrorMessage(failure)),
    });
  };

  return (
    <>
      <View style={styles.intro}>
        <AppText variant="titleLg" weight="heavy">
          Xóa tài khoản LootFast
        </AppText>
        <AppText tone="textSecondary" style={styles.paragraph}>
          Sau khi được xử lý, tài khoản không khôi phục được. Đọc kỹ những gì bị xóa và được giữ lại
          trước khi gửi.
        </AppText>
      </View>

      <DataSummary />

      <Card gap="sm">
        <TextField
          editable={step === 'review'}
          label="Lý do (không bắt buộc)"
          maxLength={DELETION_REASON_MAX_LENGTH}
          multiline
          numberOfLines={3}
          onChangeText={setReason}
          placeholder="Vd. Tôi không còn dùng LootFast nữa."
          size="compact"
          value={reason}
        />
        <AppText align="right" tone="textSecondary" variant="footnote">
          {trimmedReason.length}/{DELETION_REASON_MAX_LENGTH}
        </AppText>
      </Card>

      {step === 'review' ? (
        <BrandButton onPress={() => setStep('confirm')} variant="danger">
          Tiếp tục
        </BrandButton>
      ) : (
        <Card gap="md" style={{ borderColor: theme.danger }}>
          <AppText accessibilityRole="header" tone="danger" variant="bodyLg" weight="heavy">
            Xác nhận lần cuối
          </AppText>
          <AppText style={styles.paragraph}>
            Gõ chữ <AppText weight="heavy">{DELETION_CONFIRM_WORD}</AppText> vào ô dưới để gửi yêu
            cầu xóa tài khoản. Bàn phím không có dấu thì gõ XOA cũng được.
          </AppText>
          <TextField
            accessibilityLabel={`Gõ ${DELETION_CONFIRM_WORD} để xác nhận`}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            onChangeText={(text) => {
              setError(undefined);
              setConfirmText(text);
            }}
            placeholder={DELETION_CONFIRM_WORD}
            size="compact"
            value={confirmText}
          />

          {error ? <InlineAlert message={error} /> : null}

          <BrandButton
            disabled={!confirmed}
            loading={submit.isPending}
            onPress={send}
            variant="danger"
          >
            Gửi yêu cầu xóa
          </BrandButton>
          <BrandButton
            disabled={submit.isPending}
            onPress={() => {
              setStep('review');
              setConfirmText('');
              setError(undefined);
            }}
            variant="outline"
          >
            Quay lại
          </BrandButton>
        </Card>
      )}

      <Pressable accessibilityRole="link" hitSlop={Spacing.sm} onPress={openSupportMail}>
        <AppText align="center" tone="textSecondary" variant="bodySm">
          Không gửi được trong app? Gửi email tới{' '}
          <AppText tone="primary" variant="bodySm" weight="bold">
            {SUPPORT_EMAIL}
          </AppText>
        </AppText>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 14,
    padding: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  intro: { gap: Spacing.xs },
  paragraph: { lineHeight: 21 },
  list: { gap: Spacing.xs },
  bullet: { flexDirection: 'row', gap: Spacing.sm, paddingLeft: Spacing.xs },
  bulletText: { flex: 1 },
});
