# Hướng dẫn chạy giao diện Freelance Connect (Vue 3)

Giao diện tách rời, gọi API Laravel qua token. Dùng logo của bạn (`src/assets/logo-light.png`, `public/favicon.svg`).

## 1. Cài Node.js (một lần)
Tải bản **LTS** tại https://nodejs.org, cài với tùy chọn mặc định, mở PowerShell mới và kiểm tra: `node -v` (cần 20 trở lên).

## 2. Chép và cài thư viện
Giải nén `freelancer-web.zip` vào `D:\DC24V7K518\CT501E` (ra thư mục `freelancer-web`), rồi:

```powershell
cd D:\DC24V7K518\CT501E\freelancer-web
npm install
```

File `.env` đã trỏ API về `http://127.0.0.1:8000`. Nếu `php artisan serve` chạy cổng khác, sửa `VITE_API_URL` trong `.env`.

## 3. Chạy (cần 2 cửa sổ PowerShell)
```powershell
# Cửa sổ 1: API
cd D:\DC24V7K518\CT501E\freelancer-api
php artisan serve

# Cửa sổ 2: giao diện
cd D:\DC24V7K518\CT501E\freelancer-web
npm run dev
```
Mở http://localhost:5173. Trong `freelancer-api\.env` phải có `FRONTEND_URL=http://localhost:5173` (đã hướng dẫn ở gói Tuần 3). Sau khi sửa `.env` của API nhớ chạy `php artisan config:clear`.

## 4. Thử theo thứ tự
1. **Đăng ký** (chọn Freelancer hoặc Doanh nghiệp) → màn hình "kiểm tra email". Với `MAIL_MAILER=log`, mở `freelancer-api\storage\logs\laravel.log`, tìm dòng chứa `verify-email`, dán liên kết vào trình duyệt → tự chuyển về trang đăng nhập với thông báo xác thực thành công.
2. Đăng nhập khi chưa xác thực → có nút "Gửi lại email xác thực".
3. Doanh nghiệp: Đăng dự án (có/không ngân sách), sửa, đóng; xem ứng viên, chấp nhận/từ chối.
4. Freelancer: tìm và lọc dự án, ứng tuyển (dự án không có ngân sách bắt buộc nhập giá), xem "Đơn ứng tuyển".
5. Admin (`admin@freelance.local` / `Admin@12345`): Người dùng (khóa, mở khóa, xóa; xóa tài khoản đã có dự án báo lỗi 409), Danh mục (thêm, sửa, xóa), Dự án.

## 5. Cấu trúc mã
- `src/api.js`: gọi API, tự gắn `Authorization: Bearer`, gặp 401 thì về trang đăng nhập.
- `src/stores/auth.js`: phiên đăng nhập (Pinia). `src/router.js`: phân quyền trang theo vai trò.
- `src/views/`: các màn hình; `src/components/`: header, phân trang, nhãn trạng thái, hộp xác nhận.
- `src/styles/main.css`: bảng màu (nền ngà, chữ đen mực, cam từ logo) và kiểu dáng.

Tuần 4 thêm: nút "Tiếp tục với Google", màn hình chọn vai trò cho tài khoản Google mới, trang **Tài khoản** (liên kết nhiều Google, gỡ liên kết). Cần cấu hình Google ở API, xem `HUONG-DAN-TUAN4.md`.

Chưa có: hồ sơ năng lực/doanh nghiệp, ký quỹ, chat, đánh giá (làm ở các tuần sau).

## 6. Lưu Git
```powershell
cd D:\DC24V7K518\CT501E\freelancer-web
git init
git add .
git commit -m "Tuan 3: giao dien Vue 3 (xac thuc, du an, ung tuyen, admin)"
```
