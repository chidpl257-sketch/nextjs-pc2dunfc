# Ghi chú bảo mật trước khi dùng thật

SQL này là schema khởi đầu để review, không phải bản bảo mật cuối cùng. Các policy catalog hiện cố ý chặn evidence assigned/gm_only ở client, nhưng thao tác tạo phòng, join bằng code, phát hành nội dung và chấm điểm cần được triển khai qua server actions/RPC có xác minh quyền. Không cho client tự ghi role=gm, điểm hoặc đáp án chuẩn.

Việc tiếp theo trước khi đưa nội dung game thật vào:
1. Viết RPC `create_room` để tạo room + membership GM trong một transaction.
2. Viết RPC `join_room(join_code, display_name)` giới hạn join code và số ghế.
3. Viết RPC `assign_character` chỉ GM gọi, không trùng nhân vật.
4. Tạo view/server endpoint chỉ trả đúng evidence được cấp cho member hiện tại.
5. Chuyển đáp án GM, ghi chú bí mật và rubric khỏi bảng client-readable; lưu trong schema riêng chỉ server đọc.
6. Viết RPC `award_score` kiểm tra GM, max_points và chống ghi trùng.
7. Viết test RLS bằng hai tài khoản người chơi + một tài khoản GM.
