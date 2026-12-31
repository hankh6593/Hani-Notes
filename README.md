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
- Ghi chú mindmap (`src/mind.js`): là ghi chú có một trang `tpl: 'mind'`. Chữ của từng ý ở `p.f['m.…']`, cây nhánh, nét viết tay và ảnh của từng ý ở `p.mm`.
- Định dạng chữ gõ (`src/rich.js`): chữ thường vẫn ở `p.f`, còn phông, cỡ, màu, đậm nghiêng, tiêu đề và danh sách nằm riêng ở `p.fs` của từng trang. Ghi chú cũ không có `p.fs` thì mở như trước. Mã khác đọc và ghi ô qua `.value` như textarea. Bốn kiểu (chữ thường, tiêu đề 1 đến 3) người dùng tự sửa được, lưu ở bản ghi `kieu` của kho `days`, dùng chung cho mọi ghi chú.
- Mindmap tự vẽ là mẫu giấy `mindv` (`src/templates.js`), dùng các công cụ bút như trang thường. AI vẽ mindmap từ ghi chú (`maGo` trong `src/mind.js`) gửi chữ của ghi chú cho Gemini (web) hoặc Claude (artifact) khi người dùng bấm.
- Hỏi lại (`src/ask.js`): tìm trên máy trong ghi chú, sách, cuộc họp, việc và ghi nhanh, rồi chỉ gửi câu hỏi cùng các đoạn khớp nhất cho Gemini (web) hoặc Claude (artifact) để trả lời kèm chỗ lấy. Không có AI thì hiện các đoạn tìm được. Chữ của sách lấy ra một lần, giữ trên máy ở kho `files`, khoá `tx_…`.
- Ghi âm theo nét bút (`src/audio.js`): nét viết trong lúc ghi nhớ mình ở giây thứ mấy (`a:[id, giây]`), chạm vào nét thì nghe lại đúng lúc đó. Tiếng cắt thành khúc 80 giây (khoảng 11 MB mỗi giờ), nằm trong trình duyệt và tự lên tài khoản (Neon hoặc Firestore) tới 150 MB. File sao lưu không kèm tiếng. Không gửi cho AI nào.
- Bút thần (`src/wand.js`): khoanh bằng bút một chỗ trên trang ghi chú hoặc trang sách, câu trả lời hiện ngay bên dưới. Chỉ phần trong vòng (với sách thì thêm vài câu quanh đó) được gửi cho Gemini (web) hoặc Claude (artifact). Câu trả lời chỉ được lưu khi người dùng bấm "Ghi xuống trang", "Lưu trong sách" hoặc "Sang ghi chú".
- Kệ sổ (`src/shelf.js`): bìa của mỗi sổ nằm ở `b.cv` của bản ghi sổ (mẫu, màu, nét vẽ, ảnh), thứ tự trên kệ ở `b.o`. Sổ chưa chọn bìa thì dùng bìa mặc định tính từ id. Tính trên máy, không gửi đi đâu.
- Bầu trời (`src/sky.js`): mỗi ghi chú, sách, từ trong sổ từ là một ngôi sao trên canvas, nối với nhau theo ghi chú đi kèm sách, từ tra trong sách, từ có trong ghi chú, từ khoá chung và nội dung giống nhau. Xem riêng Ghi chú, Kiến thức hoặc từng sổ, sách, chủ đề. Tính trên máy, không gửi đi đâu, không lưu thêm dữ liệu.
- Nhìn lại (`src/past.js`): kéo thanh ngày để xem từng ngày đã qua. Lấy từ ngày giờ có sẵn trong dữ liệu, cộng nhật ký `lg` trong kho `days` (mỗi máy một bản ghi mỗi ngày: trang ghi chú đã sửa, trang sách đã đọc, từ đã ôn). Nhật ký chỉ giữ id, không giữ nội dung.
- Sticker (`src/stickers.js`): hình tự vẽ bằng SVG nằm sẵn trong app. Trên trang ghi chú hoặc trang sách, sticker là đối tượng ảnh `{k:'i', src:'stk_<mã>', p}` của `src/ink.js`, chỉ lưu mã nên rất nhẹ. Đừng đổi mã đã có. Chữ trên nhãn là nét của phông Mali (SIL OFL 1.1).
- Bảng ghim (`src/pin.js`, `src/pin.css`): mặt bàn thả giấy ghi, ảnh, ghi chú, đoạn sách, link, nét viết tay. Bảng là bản ghi `bd`, mỗi thứ trên bàn là một bản ghi `pi` trong kho `days`, nên hai máy sắp cùng lúc không đè nhau. Ảnh nằm trong kho `ink`.
- Trang Email (chỉ ở bản web) đọc Gmail và Google Lịch bằng quyền chỉ đọc của tài khoản đang đăng nhập (`src/mail.js`). Dự án Firebase cần bật Gmail API và Google Calendar API. Thư không được lưu, trừ thư đã bấm thành việc.
- Nói hoặc chụp ảnh thành việc (`src/say.js`, `src/pic.js`): AI tách thành danh sách, người dùng xem và sửa rồi mới lưu. Ảnh được thu nhỏ trên máy trước khi gửi và không được lưu lại, trừ khi người dùng cất vào hộp chờ.
- Họp xong ra việc (`src/meettask.js`): lúc tóm tắt cuộc họp, AI rút luôn việc và lịch hẹn vào `mt.td`. Người dùng duyệt trong hộp thoại của `src/say.js` rồi mới lưu. Giờ trống cho việc chưa có giờ do app tự tìm trên máy. Câu gốc chỉ hiện khi có thật trong lời chép.
- Giao diện: Dễ thương (màu ở đầu `src/style.css`) và Chuyên nghiệp sáng, tối (`src/pro.css`). Khi đóng gói, `src/build.mjs` đổi bo góc từ 9px và độ đậm chữ trong `style.css` thành biến, nên phần mới cứ viết như thường. Màu mới nên dùng biến (`--bg`, `--card`, `--field`, `--ink`, `--mute`, `--line`, `--acc`…) để bản tối đọc được. Lựa chọn lưu ở localStorage: `kieu`, `nen`, `mau`.
- Viết tay lên lịch (`src/calpen.js`): viết bằng bút vào ô trống của một ngày, chỉ cụm chữ vừa viết được gửi cho Gemini (web) hoặc Claude (artifact) để đọc thành cuộc hẹn. Người dùng xem lại rồi mới lưu; nét viết không được lưu, trừ khi cất vào hộp chờ.
- Bản artifact của Claude: `NEON='{"project":"…","database":"neondb"}' node src/build.mjs <font> <node_modules> <thư mục> --artifact`. Dùng chung mã nguồn, thay Firebase bằng Neon qua kết nối của người dùng (`src/claude-adapter.js`) và thêm phần nhờ Claude (`src/claude.js`).
