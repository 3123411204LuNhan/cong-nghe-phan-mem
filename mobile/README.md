# Đặc Sản Ba Miền · Mobile

Ứng dụng khách hàng React Native, dùng Expo Router cho điều hướng, Zustand cho phiên và giỏ hàng, Axios cho API khách hàng và Socket.IO cho chat. App đọc dữ liệu món, đơn hàng, ưu đãi và bài viết trực tiếp từ backend.

## Chạy tại máy

1. Chạy `npm ci` và `npm run dev` trong `backend/` với cấu hình MongoDB của môi trường phát triển.
2. Chạy `npm ci` trong `mobile/`, sao chép `.env.example` sang `.env.local` và chỉnh URL theo thiết bị.
3. Chạy `npm start` và chọn Android hoặc iOS. Chạy `npm run web` để xem bản Expo web.

Thiết bị thật cần dùng IP mạng LAN của máy chạy API hoặc API HTTPS. Android Emulator có thể dùng `10.0.2.2`, iOS Simulator có thể dùng `localhost`. Bản Expo web tại `http://localhost:8081` cần `MOBILE_WEB_URL=http://localhost:8081` trong cấu hình backend để gửi cookie và kết nối Socket.IO. Nếu ảnh từ API là đường dẫn tương đối, `EXPO_PUBLIC_WEB_URL` trỏ tới host đang phục vụ ảnh đó.

## Tích hợp dịch vụ

- **Google** dùng Web Client ID trùng với `GOOGLE_CLIENT_ID` của backend. Bản native cần development build hoặc bản cài đặt. Đăng ký Android package `vn.dacsanbamien.mobile` cùng SHA-1 của khóa build trong Google Cloud. iOS dùng bundle ID cùng tên và `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Expo web cần đăng ký origin tương ứng.
- **MoMo và VNPAY** dùng cấu hình cổng thanh toán của backend. `SERVER_URL` là origin HTTPS công khai cho callback và trang quay lại app. Cấu hình IPN của VNPAY trỏ tới `/api/v1/order/vnpay-ipn`. Trang quay lại mở deep link `dacsanbamien://order-success/<orderId>` để app đọc trạng thái từ API.
- **Ảnh, OTP và chat AI** dùng Cloudinary, email và Gemini theo cấu hình backend hiện có. Chat có thể chuyển tiếp sang nhân viên.

## Kiểm tra

Chạy `npx tsc --noEmit` và `npx expo export --platform all`. Kiểm tra luồng duyệt món, đăng nhập, giỏ, checkout, đơn hàng và đánh giá trên môi trường thử. Dùng tài khoản thử và cổng thanh toán sandbox khi kiểm tra dịch vụ ngoài.

## Giao diện

Bốn tab gồm Trang chủ, Thực đơn, Giỏ hàng và Tài khoản. Chi tiết món, checkout, đơn hàng và các màn phụ mở theo ngăn xếp điều hướng. Giao diện dùng ảnh ẩm thực của dự án, màu đỏ thương hiệu trên nền kem, bảng màu tối theo thiết bị, nhãn thao tác rõ ràng và vùng bấm từ 48 dp.
