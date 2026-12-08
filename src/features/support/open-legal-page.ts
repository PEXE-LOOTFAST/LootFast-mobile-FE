import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

import { showToast } from '@/lib/toast';

/** Bản đầy đủ của các văn bản pháp lý nằm trên web, để app và web luôn là một nội dung. */
export const LEGAL_URLS = {
  privacy: 'https://lootfast.id.vn/privacy',
  terms: 'https://lootfast.id.vn/terms',
  deleteAccount: 'https://lootfast.id.vn/delete-account',
} as const;

/**
 * Mở trang trong trình duyệt nhúng (Custom Tabs trên Android) để người dùng đọc xong là quay lại
 * app. Bản build cũ chưa có module expo-web-browser thì mở bằng trình duyệt ngoài; vẫn không được
 * thì hiện địa chỉ để người dùng tự mở.
 */
export async function openLegalPage(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    try {
      await Linking.openURL(url);
    } catch {
      showToast(`Không mở được trang. Hãy truy cập ${url} bằng trình duyệt.`, {
        tone: 'error',
        durationMs: 8000,
      });
    }
  }
}
