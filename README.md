# GIA PHẢ MÁU — Giai đoạn 09: Game Engine & Multiplayer Backend

Đây là bộ khung khởi đầu cho ứng dụng online nhiều thiết bị. Chưa kết nối với dự án Supabase thật và chưa được deploy.

## Mày sẽ làm gì trước tiên?
1. Tạo tài khoản Supabase tại https://supabase.com/ nếu chưa có.
2. Tạo một project mới, đặt tên `gia-pha-mau`.
3. Vào **Project Settings → API** và lấy:
   - Project URL
   - Publishable/anon key
4. Không gửi `service_role` key cho người chơi hoặc đưa vào frontend.
5. Mở **SQL Editor → New query**, dán toàn bộ `supabase/001_schema.sql`, rồi nhấn Run.
6. Sau khi schema chạy thành công, cấu hình biến môi trường theo `.env.example`.
7. Chạy frontend theo hướng dẫn bên dưới.

## Kiến trúc
- Next.js: giao diện web responsive.
- Supabase Auth: đăng nhập.
- PostgreSQL: lưu phòng, người chơi, tiến độ, nhiệm vụ, vật chứng và điểm.
- Supabase Realtime: báo cập nhật cho các thiết bị trong cùng phòng.
- Row Level Security (RLS): giới hạn dữ liệu theo vai trò.

## Lệnh chạy (sau khi có Node.js)
```bash
npm install
cp .env.example .env.local
npm run dev
```
Mở http://localhost:3000

## Những gì bộ khung đã chuẩn bị
- SQL schema cho rooms, memberships, game state, character assignments, evidence, missions, player progress và score entries.
- RLS bật trên các bảng dữ liệu trò chơi.
- Khung Next.js tối thiểu để bắt đầu nối giao diện.
- Hướng dẫn từng bước dành cho quản trò mới.

## Những gì CHƯA có
- Chưa tạo Supabase project thay mày.
- Chưa có thông tin kết nối thật.
- Chưa có xác thực email/OTP hoàn chỉnh.
- Chưa triển khai RPC an toàn cho mọi thao tác quản trò.
- Chưa deploy thành website công khai.
- Các prototype HTML 01–08 vẫn là bản độc lập, chưa tự động nhập dữ liệu vào backend.

**Lưu ý bảo mật:** Không dùng dữ liệu bí mật của game thật cho đến khi các policy và thao tác server-side được kiểm thử. `service_role` key tuyệt đối không đưa vào trình duyệt.
