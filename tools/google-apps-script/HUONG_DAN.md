# Hướng dẫn kết nối Google Sheets để theo dõi tiến độ

1. Vào https://sheets.google.com và tạo một bảng tính mới, ví dụ đặt tên **Theo dõi học Tiếng Anh 9**.
2. Trong bảng tính, mở menu **Tiện ích mở rộng (Extensions) > Apps Script**.
3. Xóa nội dung mẫu trong file `Code.gs`, dán toàn bộ nội dung file `tools/google-apps-script/Code.gs`, rồi bấm **Lưu** (biểu tượng đĩa mềm).
4. Bấm **Triển khai (Deploy) > Tùy chọn triển khai mới (New deployment)**. Bấm biểu tượng bánh răng cạnh **Chọn loại (Select type)** và chọn **Ứng dụng web (Web app)**.
5. Đặt **Thực thi dưới dạng (Execute as): Tôi (Me)** và **Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)**. Bấm **Triển khai (Deploy)**.
6. Bấm **Ủy quyền truy cập (Authorize access)**, chọn tài khoản Google của thầy. Nếu Google báo "Google chưa xác minh ứng dụng này", bấm **Nâng cao (Advanced)** rồi **Đi tới ... (không an toàn)** để tiếp tục, vì đây là script của chính thầy.
7. Sao chép **URL ứng dụng web (Web app URL)**, URL này kết thúc bằng `/exec`. Mở URL đó trên trình duyệt: nếu thấy chữ **OK** là đã chạy.
8. Mở file `js/tracking.js` trên GitHub, bấm sửa, dán URL vào giữa hai dấu nháy của dòng `const TRACKING_URL = '';` rồi lưu (commit). Netlify sẽ tự cập nhật web.
9. Khi học sinh học, sheet **Nhật ký** ghi từng sự kiện, sheet **Tổng hợp** có mỗi học sinh một dòng.

Lưu ý:
- Nếu sửa `Code.gs` sau này, vào **Triển khai > Quản lý tùy chọn triển khai (Manage deployments)**, bấm biểu tượng bút chì, chọn **Phiên bản: Phiên bản mới (New version)** rồi **Triển khai**. Làm vậy URL `/exec` giữ nguyên.
- Nếu tạo một deployment mới thì URL sẽ đổi và phải dán lại vào `TRACKING_URL`.
- Khi mất mạng, web lưu sự kiện trên máy học sinh và tự gửi lại khi có mạng.
