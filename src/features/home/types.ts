export type DealCategoryId =
  'all' | 'rice-noodle' | 'banh-mi' | 'bakery' | 'drink' | 'vegetarian' | 'other';

export type DealCategory = {
  id: DealCategoryId;
  label: string;
};

export type Store = {
  /** publicId của người bán — dùng để mở hồ sơ quán và lưu quán yêu thích. */
  merchantId: string;
  name: string;
  rating: number;
  /** Số lượt đánh giá backend đã tổng hợp; chỉ endpoint chi tiết deal trả về, feed thì bằng 0. */
  reviewCount: number;
  isVerified: boolean;
  address: string;
};

export type Deal = {
  id: string;
  name: string;
  categoryId: Exclude<DealCategoryId, 'all'>;
  store: Store;
  imageUrl: string;
  emoji: string;
  price: number;
  originalPrice: number;
  pickupWindow: { start: string; end: string };
  /** Cùng khung giờ nhưng giữ nguyên mốc ISO của backend, để gửi lại khi đặt đơn. */
  pickupWindowIso: { start: string; end: string };
  distanceKm: number;
  remaining: number;
  /**
   * Deal minh họa backend tự sinh khi khu vực chưa có quán thật: quán không có thật,
   * không đặt, không yêu thích và không mở trang quán được. Tuỳ chọn để bản xem trước
   * của người bán khỏi phải khai báo; dữ liệu từ API luôn có (thiếu thì là false).
   */
  demo?: boolean;
  /** Câu thông báo backend gửi kèm deal minh họa; null với deal thật. */
  demoNotice?: string | null;
};

/** Mức giảm giá tối thiểu (%) của bộ lọc nâng cao; 0 là không lọc. */
export type DiscountFilter = 0 | 30 | 40 | 50;

export type PickupFilter = 'any' | 'before-20' | 'after-20';

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  isRead: boolean;
};
