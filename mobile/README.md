# Đặc Sản Ba Miền · Mobile

Ứng dụng khách hàng React Native, dùng Expo Router cho điều hướng, Zustand cho phiên và giỏ hàng, Axios cho API khách hàng và Socket.IO cho chat. App đọc dữ liệu món, đơn hàng, ưu đãi và bài viết trực tiếp từ backend.

## Chạy tại máy

1. Chạy `npm ci` và `npm run dev` trong `backend/` với cấu hình MongoDB của môi trường phát triển.
2. Chạy `npm ci` trong `mobile/` và dùng `.env.example` để cấu hình môi trường. Với backend phát triển chạy ở cổng 3000, có thể để trống URL hoặc dùng `http://localhost:3000/api/v1`.
3. Chạy `npm start` và chọn Android hoặc iOS. Chạy `npm run web` để xem bản Expo web.

Ở chế độ phát triển, ứng dụng dùng địa chỉ của Expo trên thiết bị thật cùng Wi-Fi, `10.0.2.2` trên Android Emulator và `localhost` trên iOS Simulator. Khi dùng Expo tunnel hoặc API ở máy khác, khai báo URL API có thể truy cập từ thiết bị. Backend phát triển tự cho phép Expo Web ở cổng 8081. Nếu dùng cổng khác hoặc triển khai web, đặt `MOBILE_WEB_URL` trong backend bằng đúng origin của Expo Web. `CLIENT_URL` vẫn trỏ tới frontend Vite. Ứng dụng Android và iOS lưu refresh token trong Expo SecureStore.

## Tích hợp dịch vụ

- **Google** đặt `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` bằng `VITE_GOOGLE_CLIENT_ID` của frontend và `GOOGLE_CLIENT_ID` của backend. Bản native cần development build hoặc bản cài đặt. Đăng ký Android package `vn.dacsanbamien.mobile` cùng SHA-1 của khóa build trong Google Cloud. iOS dùng bundle ID cùng tên và một OAuth Client ID riêng trong `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Expo Web cần đăng ký origin tương ứng trong Google Cloud.
- **MoMo và VNPAY** dùng cấu hình cổng thanh toán của backend. `SERVER_URL` là origin HTTPS công khai cho callback và trang quay lại app. Cấu hình IPN của VNPAY trỏ tới `/api/v1/order/vnpay-ipn`. Trang quay lại có nút mở ứng dụng qua deep link `dacsanbamien://order-success/<orderId>`. Ứng dụng hiển thị trạng thái đã xác nhận từ API.
- **Ảnh, OTP và chat AI** dùng Cloudinary, email và Gemini theo cấu hình backend hiện có. Chat có thể chuyển tiếp sang nhân viên.

## Kiểm tra

Chạy `npx tsc --noEmit` và `npx expo export --platform all`. Kiểm tra luồng duyệt món, đăng nhập, giỏ, checkout, đơn hàng và đánh giá trên môi trường thử. Dùng tài khoản thử và cổng thanh toán sandbox khi kiểm tra dịch vụ ngoài.

## Giao diện

Bốn tab gồm Trang chủ, Thực đơn, Giỏ hàng và Tài khoản. Chi tiết món, checkout, đơn hàng và các màn phụ mở theo ngăn xếp điều hướng. Giao diện dùng ảnh ẩm thực của dự án, màu đỏ thương hiệu trên nền kem, bảng màu tối theo thiết bị, nhãn thao tác rõ ràng và vùng bấm từ 48 dp.
