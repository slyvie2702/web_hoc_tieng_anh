# Tiếng Anh 9 · Global Success (Ngữ pháp & Từ vựng)

Ứng dụng web tĩnh (HTML/CSS/JS thuần, không cần bước build) giúp học sinh lớp 9 lấy lại gốc ngữ pháp và học từ vựng bám sát chương trình **Tiếng Anh 9 Global Success**. Ưu tiên hiển thị mượt trên điện thoại và hỗ trợ học offline (PWA).

## Nội dung & Tính năng

- **Trang chủ tối giản**: chọn nhanh giữa 2 phần **Ngữ pháp** và **Từ vựng**, kèm tiến độ tổng quan.
- **Ngữ pháp (24 bài · 192 câu bài tập)**:
  - *Nền tảng (Lấy lại gốc)*: 12 bài cơ bản từ con số 0 (to be, đại từ/sở hữu, các thì cơ bản, câu hỏi, so sánh, động từ khuyết thiếu, bị động, giới từ in/on/at).
  - *Theo Unit 1–12 Global Success*: 12 chủ điểm bám sát từng Unit trong SGK.
  - Mỗi bài gồm: giải thích ngắn gọn bằng tiếng Việt, khung công thức, 4 câu ví dụ có nút nghe phát âm (TTS), mẹo "Lỗi hay gặp", và 8 câu thực hành 4 dạng (trắc nghiệm, điền từ, sắp xếp câu bằng chip, tìm lỗi sai) có chấm điểm ngay và xem lại câu sai.
- **Từ vựng (12 chủ đề · 96 từ · 108 ảnh thật WebP)**:
  - Bám sát Unit 1–12 Global Success (bao gồm Unit 11: Electronic devices và Unit 12: Career choices).
  - Thẻ từ vựng có ảnh thật từ Wikimedia Commons (ghi nguồn đầy đủ trong `CREDITS.md` và `credits.html`), phiên âm, ẩn/hiện nghĩa, câu ví dụ, nghe phát âm (bình thường & đọc chậm), đánh dấu từ khó, vuốt/phím mũi tên chuyển thẻ.
  - 6 dạng bài kiểm tra: chọn nghĩa, Việt → Anh, nghe chọn từ, nhìn ảnh chọn từ, gõ từ, ghép từ với nghĩa.
- **Học offline (PWA)**: Service Worker (`sw.js`, bộ nhớ đệm `ta9-v6`) lưu sẵn toàn bộ dữ liệu ngữ pháp, từ vựng và ảnh.
- **Theo dõi tiến độ qua Google Sheets**: lưu tên học sinh cục bộ và gửi sự kiện học tập (`lesson_complete`, `quiz_complete`, `grammar_complete`) qua `js/tracking.js` tới Google Apps Script (`tools/google-apps-script/Code.gs`).

## Chạy cục bộ

```bash
python3 -m http.server 8000
```

Mở `http://localhost:8000`.

## Deploy lên Netlify

Repo có sẵn `netlify.toml`:
- **Build command**: để trống
- **Publish directory**: `.`
