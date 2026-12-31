# Lịch và ghi chú

App lịch, việc cần làm và dự án, ghi chú (gõ phím và viết tay), đọc PDF/EPUB hoặc xem clip cạnh ghi chú, chạy trong trình duyệt và mở được khi mất mạng.

Dữ liệu nằm trong trình duyệt trên máy người dùng, không nằm trong repo này. Đừng tải file sao lưu (`lich-ghi-chu-*.json`) lên đây.

- Mã nguồn ở `src/`. Các file ở thư mục gốc là bản đã đóng gói để GitHub Pages phục vụ.
- Đóng gói lại: `npm install && npm run build`.
- Đồng bộ Firebase bật khi có `src/firebase-config.json`. Luật bảo mật mẫu ở `firestore.rules.mau`.
- Thư viện dùng để đọc sách (pdf.js, JSZip, DOMPurify) được đóng gói vào `lib/`, giấy phép ở `lib/LICENSES.txt`.
- Sách người dùng thêm vào chỉ nằm trên máy và trong Firebase của họ. Đừng tải sách lên đây.
- Dịch từ bằng Gemini (Firebase AI Logic) bật khi `src/firebase-config.json` có thêm `recaptcha`: khoá trang web của reCAPTCHA Enterprise. Khoá này công khai được. Chưa có khoá thì app dùng phần dịch sẵn có của Chrome nếu máy hỗ trợ.
- Đọc chữ viết tay (`src/hand.js`): chỉ gửi nét của trang người dùng bấm "Đọc chữ" cho Gemini (web) hoặc Claude (artifact); chữ đọc được lưu cùng nét ở bản ghi `ink`, trường `hw`, và được tìm chung với ghi chú.
- Trang Email (chỉ ở bản web) đọc Gmail và Google Lịch bằng quyền chỉ đọc của tài khoản đang đăng nhập (`src/mail.js`). Dự án Firebase cần bật Gmail API và Google Calendar API. Thư không được lưu, trừ thư đã bấm thành việc.
- Nhắc trên điện thoại (`src/gtask.js`, chỉ ở bản web): việc đi hai chiều với một danh sách riêng trong Google Tasks, việc có giờ được gửi sang một lịch riêng trong Google Lịch để điện thoại tự nhắc. Dự án Firebase cần bật thêm Google Tasks API.
- Nói hoặc chụp ảnh thành việc (`src/say.js`, `src/pic.js`): AI tách thành danh sách, người dùng xem và sửa rồi mới lưu. Ảnh được thu nhỏ trên máy trước khi gửi và không được lưu lại, trừ khi người dùng cất vào hộp chờ.
- Bản artifact của Claude: `NEON='{"project":"…","database":"neondb"}' node src/build.mjs <font> <node_modules> <thư mục> --artifact`. Dùng chung mã nguồn, thay Firebase bằng Neon qua kết nối của người dùng (`src/claude-adapter.js`) và thêm phần nhờ Claude (`src/claude.js`).
