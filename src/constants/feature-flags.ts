/**
 * Bán gói trong app: Premium của người mua và gói Người bán Cao cấp.
 *
 * Google Play bắt buộc quyền lợi số (gói, tính năng mở khoá) phải bán qua Play Billing. Khi cờ
 * này tắt, app không có nút, link, giá tiền, mã QR chuyển khoản hay câu nào hướng người dùng đi
 * mua gói, kể cả dẫn sang web. Người đã có gói (mua ngoài app, admin cấp) vẫn dùng quyền lợi như
 * thường và chỉ thấy nhãn "Premium" trung tính.
 *
 * Tiền đồ ăn (tiền mặt, chuyển khoản cho quán) là hàng hoá thật nên không thuộc cờ này.
 *
 * Bật lại khi đã tích hợp Play Billing. Hai route /premium và /seller/plan hiện chỉ chuyển về màn
 * trước và cố ý không import màn mua gói cũ (VietQR, features/premium), để bản build không chứa
 * thông tin tài khoản nhận tiền; lúc bật cờ phải dựng lại màn mua gói trong hai route đó.
 */
export const PURCHASES_ENABLED = false;
