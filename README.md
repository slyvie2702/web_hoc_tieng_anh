# Web học từ vựng Tiếng Anh 9 (Global Success)

Web app học từ vựng tiếng Anh lớp 9, thiết kế ưu tiên điện thoại (mobile-first). Viết bằng HTML, CSS và JavaScript thuần, không dùng thư viện ngoài, không cần bước build.

## Tính năng

- **Trang chủ**: giới thiệu, tiến độ toàn bộ, lưới 10 bài học kèm ảnh bìa, nút học tiếp và ôn từ khó.
- **Thẻ từ vựng**: ảnh thật, từ, phiên âm IPA, nghĩa tiếng Việt, câu ví dụ.
  - Nghe từ và nghe câu ví dụ (Web Speech API), chế độ **Đọc chậm** (được ghi nhớ).
  - Luyện nói bằng nhận diện giọng nói; nếu trình duyệt không hỗ trợ hoặc không cho dùng micro thì chuyển sang tự luyện.
  - **Ẩn nghĩa để tự nhớ** (chạm để xem nghĩa), đánh dấu **Từ khó**.
  - Chuyển thẻ bằng nút, vuốt trái/phải hoặc phím mũi tên ← →.
- **Kiểm tra** với 6 dạng bài, hỏi hết các từ trong bài (không giới hạn 4 câu):
  1. Chọn nghĩa (Anh → Việt)
  2. Nghe và chọn
  3. Nhìn ảnh chọn từ
  4. Việt → Anh
  5. Gõ từ
  6. Ghép từ với nghĩa
  - Sau bài kiểm tra, màn tổng kết liệt kê các câu sai để xem lại; từ sai được tự thêm vào **Ôn từ khó**.
- **Ôn từ khó**: học lại các từ đã đánh dấu hoặc trả lời sai.
- **Điều hướng bằng hash** (`#/`, `#/hoc/...`, `#/kiem-tra/...`, `#/tong-ket/...`) nên nút Back của trình duyệt hoạt động.
- **Lưu tiến độ** trên thiết bị bằng localStorage (không cần đăng nhập hay backend).
- **PWA**: cài được lên màn hình chính và học offline nhờ service worker lưu sẵn toàn bộ trang, dữ liệu và ảnh.

## Nội dung

10 bài theo chủ đề sách Tiếng Anh 9 Global Success, mỗi bài 8 từ (tổng 80 từ):

| Bài | Chủ đề |
|---|---|
| Unit 1 | Local community |
| Unit 2 | City life |
| Unit 3 | Healthy living for teens |
| Unit 4 | Remembering the past |
| Unit 5 | Our experiences |
| Unit 6 | Vietnamese lifestyle: Then and now |
| Unit 7 | Natural wonders of the world |
| Unit 8 | Tourism |
| Unit 9 | World Englishes |
| Unit 10 | Planet Earth |

Dữ liệu nằm duy nhất trong `data/lessons.json`. Muốn thêm hoặc sửa từ thì chỉ cần sửa file này (và thêm ảnh vào `assets/images/`, rồi thêm đường dẫn ảnh vào danh sách trong `sw.js` và tăng `CACHE_VERSION`).

## Cấu trúc

```
index.html              Trang chính (trang chủ, thẻ từ, kiểm tra, tổng kết)
credits.html            Danh sách nguồn ảnh
css/style.css           Giao diện
js/data.js              Tải data/lessons.json
js/storage.js           Lưu tiến độ, từ khó, cài đặt (localStorage)
js/speech.js            Phát âm và nhận diện giọng nói
js/app.js               Điều hướng và logic các màn hình
data/lessons.json       Dữ liệu bài học
assets/images/          Ảnh WebP 640×400
assets/icons/           Icon PWA, favicon, ảnh OG
sw.js                   Service worker (offline)
manifest.webmanifest    Manifest PWA
netlify.toml            Cấu hình Netlify
CREDITS.md              Nguồn ảnh và giấy phép
```

## Chạy thử trên máy

Cần chạy qua HTTP (không mở trực tiếp file) để tải được dữ liệu và service worker:

```bash
python -m http.server 8000
```

Sau đó mở http://localhost:8000.

## Deploy lên Netlify

1. Vào Netlify → **Add new site** → **Import an existing project** → chọn GitHub → repo `slyvie2702/web_hoc_tieng_anh`.
2. **Build command**: để trống.
3. **Publish directory**: `.` (đã khai báo trong `netlify.toml`).
4. Bấm **Deploy**. Mỗi lần push lên `main`, Netlify tự deploy lại.

Không cần biến môi trường hay backend. Netlify dùng HTTPS nên micro và nhận diện giọng nói hoạt động được. Cách khác: kéo thả thư mục dự án vào Netlify Drop.

## Nguồn ảnh

Xem [CREDITS.md](CREDITS.md) hoặc trang `credits.html`.
