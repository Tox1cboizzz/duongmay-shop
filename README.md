# Đường May — Website bán quần áo (Spring Boot)

Backend Spring Boot 3 + giao diện HTML/CSS/JS (nằm trong `src/main/resources/static`).
Gồm: cửa hàng, giỏ hàng, voucher, thanh toán COD / VNPay / chuyển khoản, đơn hàng, đánh giá,
trang quản trị, phân công giao hàng, trang shipper, bán tại quầy.

## Chạy trong IntelliJ IDEA
1. Cần **JDK 17 trở lên**.
2. `File > Open…` → chọn thư mục này (có `pom.xml`) → *Open as Project*. Đợi Maven tải thư viện (lần đầu vài phút).
3. Nếu IntelliJ hỏi bật **Annotation processing** cho Lombok → chọn *Enable*
   (hoặc `Settings > Build, Execution, Deployment > Compiler > Annotation Processors > Enable`).
4. Mở `src/main/java/com/duongmay/DuongMayApplication.java` → bấm ▶ **Run**.
5. Vào http://localhost:8080

Lần chạy đầu tự tạo database H2 trong thư mục `./data` và nạp dữ liệu mẫu (`seed.json`).
Muốn làm lại từ đầu: tắt app, xoá thư mục `data/`, chạy lại.

| Vai trò | Tài khoản | Mật khẩu | Vào đâu |
|---|---|---|---|
| Quản trị | `admin` | `123` | http://localhost:8080/#admin |
| Nhân viên | `nhanvien` | `123` | đơn hàng, phân công giao hàng, bán tại quầy |
| Khách | `khach` | `123` | cửa hàng, đơn hàng của tôi |
| Shipper | `shipper1` … `shipper4` | `123` | http://localhost:8080/#shipper-login (trang đăng nhập riêng) |

Xem database: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:file:./data/duongmay`, user `sa`, không mật khẩu).

## Chạy với SQL Server (như project cũ)
1. Tạo database: `CREATE DATABASE duongmay;`
2. Sửa user/mật khẩu trong `src/main/resources/application-sqlserver.properties`.
3. IntelliJ: `Run > Edit Configurations… > Active profiles` điền `sqlserver` → Run.
Bảng được Hibernate tự tạo (`ddl-auto=update`), dữ liệu mẫu tự nạp khi bảng trống.

## Thanh toán VNPay
Trong `application.properties` điền `vnpay.tmn-code` và `vnpay.hash-secret` (đăng ký sandbox tại sandbox.vnpayment.vn).
Khi để trống, nút VNPay dùng trang thanh toán mô phỏng (`app.payment.mock=true`).
Khi đưa lên mạng, sửa `vnpay.return-url` thành tên miền thật.

## Cấu trúc
```
src/main/java/com/duongmay
├── DuongMayApplication.java
├── config/      SecurityConfig (session + BCrypt + CSRF), WebConfig, xử lý lỗi
├── entity/      Account, Product, Variant, ProductImage, Category, Brand, Color,
│                Voucher, ShippingFee, Shipper, ShopOrder, OrderItem, OrderLog, Review
├── repository/  Spring Data JPA
├── service/     OrderService (đặt hàng, luồng trạng thái), AdminService, AccountService,
│                BootstrapService, VnPayService, SeedService, Views (entity → JSON)
└── web/         REST controller
src/main/resources
├── application.properties, application-sqlserver.properties, seed.json
└── static/      index.html, css/, js/ (store.js gọi API), img/
```

## Luồng trạng thái đơn
```
Khách đặt       → PENDING (Chờ xác nhận)
Admin           → CONFIRMED → WAIT_PICKUP (chọn shipper) → PICKED (shipper đã lấy hàng)
Shipper         → (PICKED: shipper cũng tự bấm “Đã lấy hàng” được) → RECEIVED → SHIPPING → DONE | FAILED (kèm lý do)
Admin xử lý     → FAILED → WAIT_PICKUP (giao lại) | RETURNED (hoàn kho)
Khách huỷ được khi PENDING / CONFIRMED. Admin huỷ được tới WAIT_PICKUP.
```
Quy tắc nằm trong `OrderService.FLOW`; mỗi lần đổi trạng thái ghi vào bảng `order_logs`.

## API chính
| Method | URL | Ai dùng |
|---|---|---|
| GET | `/api/bootstrap` | mọi người (dữ liệu lọc theo vai trò) |
| POST | `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout` | |
| POST | `/api/orders` · `/{id}/cancel` · `/{id}/reviews` · `/{id}/vnpay` | khách |
| PUT/POST | `/api/me`, `/api/me/password`, `/api/me/vip`, `/api/me/wallet/{code}` | khách |
| POST | `/api/admin/orders/{id}/status`, `/api/admin/delivery/auto`, `/api/admin/pos` | admin, nhân viên |
| POST/PATCH/DELETE | `/api/admin/products…`, `/api/admin/{categories,brands,colors,vouchers,shipping}`, `/api/admin/shippers…`, `/api/admin/accounts/{u}` | admin |
| POST | `/api/shipper/orders/{id}/status`, PUT `/api/shipper/me` | shipper |

Server luôn tính lại giá, tồn kho, voucher, phí ship khi đặt hàng; không tin số tiền từ trình duyệt.

## Trước khi bán thật
- `app.demo.allow-reset=false` và `app.payment.mock=false`.
- Đổi mật khẩu các tài khoản mẫu, xoá đơn/khách mẫu (hoặc tắt `app.seed-on-empty` và tự tạo dữ liệu).
- Chạy sau HTTPS, cấu hình VNPay thật, điền thông tin cửa hàng ở trang Liên hệ (`static/js/app.js`, `V.contact`).
- Gửi email (xác nhận đơn, thông báo VIP) chưa có trong bản này; có thể thêm `spring-boot-starter-mail`.
