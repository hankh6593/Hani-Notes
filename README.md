# Lịch và ghi chú

App lịch, việc cần làm và ghi chú (gõ phím và viết tay), chạy trong trình duyệt và mở được khi mất mạng.

Dữ liệu nằm trong trình duyệt trên máy người dùng, không nằm trong repo này. Đừng tải file sao lưu (`lich-ghi-chu-*.json`) lên đây.

- Mã nguồn ở `src/`. Các file ở thư mục gốc là bản đã đóng gói để GitHub Pages phục vụ.
- Đóng gói lại: `npm install && npm run build`.
- Đồng bộ Firebase bật khi có `src/firebase-config.json`. Luật bảo mật mẫu ở `firestore.rules.mau`.
