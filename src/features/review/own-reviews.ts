import { useSyncExternalStore } from 'react';

import { useAuthSession } from '@/hooks/use-auth-session';
import { getSessionState } from '@/lib/auth-session';
import { draftStorage } from '@/lib/storage';

/**
 * Đánh giá công khai (PublicReview) không cho biết ai viết, nên app tự nhớ mã các đánh giá của
 * chính tài khoản: lúc gửi đánh giá, lúc mở đánh giá của một đơn, và khi backend từ chối báo cáo
 * vì là đánh giá của mình. Nhờ vậy menu "Báo cáo đánh giá" không hiện trên đánh giá của mình.
 * Máy mới chưa kịp nhớ thì backend vẫn chặn (409 REVIEW_NOT_ALLOWED) và app báo rõ lý do.
 *
 * Danh sách đánh giá đã báo cáo chỉ giữ trong phiên chạy app, để menu đổi thành "Đã báo cáo".
 */
type Bucket = { owner: string; own: Set<string>; reported: Set<string> };

/** SecureStore khuyên giá trị dưới 2 KB; mỗi mã ~37 ký tự nên chỉ giữ các đánh giá gần nhất. */
const MAX_REMEMBERED = 40;

let bucket: Bucket = { owner: '', own: new Set(), reported: new Set() };
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version++;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const storageKey = (owner: string) => `own-reviews.${owner}`;

async function load(owner: string) {
  try {
    const json = await draftStorage.get(storageKey(owner));
    if (!json || bucket.owner !== owner) return;
    const ids = JSON.parse(json) as unknown;
    if (!Array.isArray(ids)) return;
    ids.forEach((id) => typeof id === 'string' && bucket.own.add(id));
    emit();
  } catch {
    // Không đọc được thì coi như chưa nhớ gì; backend vẫn chặn báo cáo đánh giá của mình.
  }
}

/** Đổi tài khoản là đổi bộ nhớ, để người dùng sau không thừa hưởng danh sách của người trước. */
function currentBucket(): Bucket {
  const owner = getSessionState().user?.email ?? '';
  if (bucket.owner !== owner) {
    bucket = { owner, own: new Set(), reported: new Set() };
    if (owner) void load(owner);
  }
  return bucket;
}

export function rememberOwnReview(reviewId: string) {
  const current = currentBucket();
  if (!current.owner || current.own.has(reviewId)) return;

  current.own.add(reviewId);
  const recent = [...current.own].slice(-MAX_REMEMBERED);
  void draftStorage.set(storageKey(current.owner), JSON.stringify(recent)).catch(() => {});
  emit();
}

export function markReviewReported(reviewId: string) {
  const current = currentBucket();
  if (current.reported.has(reviewId)) return;

  current.reported.add(reviewId);
  emit();
}

/** Trạng thái của từng đánh giá với tài khoản đang đăng nhập; tự vẽ lại khi có thay đổi. */
export function useReviewFlags() {
  // Đọc phiên để đổi tài khoản thì component vẽ lại với bộ nhớ của tài khoản mới.
  useAuthSession();
  useSyncExternalStore(subscribe, () => version);
  const current = currentBucket();

  return {
    isOwn: (reviewId: string) => current.own.has(reviewId),
    isReported: (reviewId: string) => current.reported.has(reviewId),
  };
}
