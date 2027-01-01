/* ---- Trang Hướng dẫn: mỗi chức năng một hình, một câu chỉ cách dùng, tìm được theo tên. Không AI, không cần mạng.
   Thêm chức năng mới: thêm một dòng vào GDL và một hình src/hd/<mã>.webp cỡ 800×520, chụp bằng dữ liệu mẫu (repo này công khai).
   Một dòng: [mã, tên, cách dùng, nằm ở đâu, từ khoá thêm để tìm, chỗ mở, nút cần khoanh, 'w' chỉ có ở bản web | 'n' cần mạng | 'wn' cả hai]
   Chỗ mở: tên trang của show(); 'type' | 'draw' ghi chú đang gõ | viết tay; 'mind' mindmap; 'rd' sách; 'side:notes|books|clips' cột bên; 'set' bảng cài đặt; 'kn:<mục>' Knowledge; hoặc hàm ---- */
const GD={q:'',g:'',t:0,pre:false,run:0},GDL=[
 ['start','Bắt đầu','star',[
  ['tim','Tìm mọi thứ, gõ câu thành việc','Gõ vài chữ để tìm trong việc, ghi chú, sách, từ vựng; gõ "thêm việc gọi anh Nam 9h mai" thì thành việc có sẵn ngày giờ.','Nút Tìm trên cùng menu. Điện thoại: Thêm, rồi Tìm hoặc thêm việc.','kính lúp search tạo nhanh',()=>fdOpen(),''],
  ['ghinhanh','Ghi nhanh','Bấm tia sét ở góc màn hình, gõ, viết tay hoặc thả ảnh, rồi bấm Cất vào hộp chờ để tính sau.','Nút nổi hình tia sét, có ở mọi trang. Khi đọc sách thì nằm trên đầu sách.','hộp chờ ý tưởng nháp','day','#qbtn'],
  ['chiase','Chia sẻ thẳng vào app','Đang xem web, ảnh hay tin nhắn trên điện thoại, bấm Chia sẻ rồi chọn Hani Workspace, nó tự nằm trong hộp chờ.','Cần cài app trước: mở app bằng Chrome, bấm ba chấm, chọn Thêm vào màn hình chính.','share link ảnh zalo cài app android hộp chờ màn hình chính','day','#dinbox','w'],
  ['tratu','Tra từ ở mọi trang','Bấm nút nổi hình quyển từ điển ở góc màn hình, gõ từ Anh hoặc Việt, app tìm trong máy trước rồi mới hỏi AI.','Nút nổi hình quyển từ điển, ngay trên tia sét. Khi đọc sách thì nằm trên đầu sách.','từ điển dịch nghĩa tiếng anh','day','#twbtn'],
  ['menugap','Gập nhóm, thu nhỏ menu','Chạm tên nhóm trên menu để gập hoặc mở các trang bên trong; bấm hình khung cạnh nút Tìm để menu chỉ còn hình, chỗ viết rộng hơn.','Menu bên trái. Điện thoại: nút Thêm có nhóm gập, không có nút thu nhỏ.','gọn sidebar rộng hẹp danh sách nhóm mở','day','#nmini'],
  ['menu','Ẩn bớt trang trên menu','Bỏ chọn trang ít dùng cho menu gọn lại; dữ liệu trong trang đó vẫn còn nguyên.','Nút đám mây, rồi Chọn trang trên menu.','cất hiện sắp xếp','set','#navopen'],
  ['giaodien','Đổi giao diện, nền tối','Chọn Dễ thương hoặc Chuyên nghiệp, rồi chọn màu, hoặc nền sáng hay tối.','Nút đám mây, mục Giao diện.','dark mode màu chế độ tối theme','set','#looks'],
  ['dongbo','Dùng chung nhiều máy','Đăng nhập cùng một tài khoản Google trên mỗi máy, dữ liệu sẽ tự giống nhau.','Nút đám mây, rồi Đăng nhập Google.','đồng bộ tablet điện thoại máy tính sync','set','#sin,#sout','wn'],
  ['saoluu','Sao lưu ra file','Bấm Tải file sao lưu để giữ một bản; khi cần thì mở lại file đó, app gộp vào dữ liệu đang có.','Nút đám mây, rồi Tải file sao lưu.','backup khôi phục phục hồi','set','#bsave'],
  ['mang','Cái nào cần mạng','Nút có hình sóng wifi nhỏ thì cần mạng, còn lại mất mạng vẫn dùng được.','Nút đám mây, rồi Cái nào cần mạng.','wifi offline internet','set','#netopen']]],
 ['day','Hôm nay và lịch','cal',[
  ['homnay','Việc chính hôm nay','Mở app là thấy ba việc nên làm trước; bấm vòng tròn khi làm xong.','Trang Hôm nay, khung Việc chính.','ưu tiên top 3 hoàn thành','day','#dtop'],
  ['baviec','Chỉ để ba việc hôm nay','Nhiều việc quá thì bấm nút này rồi chọn ba việc, phần còn lại cất vào Kho việc và mai tự hiện lại. Việc có giờ hẹn hoặc sắp tới hạn vẫn hiện.','Trang Hôm nay, đầu khung Việc cần làm. Nút chỉ hiện khi có hơn ba việc.','ngợp quá tải nhiều việc kho việc cất bớt giấu ẩn tập trung','day','#do3'],
  ['khung','Chọn khung ở trang Hôm nay','Bỏ chọn khung ít dùng cho trang gọn lại, dữ liệu vẫn còn nguyên. Khung nhỏ thì chạm vào tên để mở hoặc gập.','Trang Hôm nay, nút hai thanh gạt ở góc trên, hoặc cuối trang.','ẩn hiện cất gập tuỳ chỉnh sắp xếp dọn gọn năng lượng thời gian tổng kết','day','#dbx'],
  ['baphut','Mình có 3 phút','Rảnh một chút mà không biết làm gì thì bấm nút này, app đưa đúng một thứ vừa sức: một mẩu sách, năm từ vựng hoặc một việc nhỏ.','Trang Hôm nay, nút Mình có 3 phút trên cùng.','rảnh chờ đợi ngắn nhanh năm từ mẩu sách việc nhỏ 5 phút','day','#dthree'],
  ['themviec','Thêm việc','Gõ tên việc rồi bấm dấu cộng; bấm Thêm chi tiết nếu muốn đặt giờ, thời lượng, ưu tiên.','Trang Hôm nay hoặc Lịch, ô Việc cần làm.','tạo việc task to do','day','#dadd .qmore'],
  ['noi','Nói thành việc','Bấm micro và nói một hơi, AI tách thành từng việc cho bạn xem lại rồi mới lưu.','Hình micro trong ô thêm việc.','giọng nói voice đọc','day','#dadd [data-say]','n'],
  ['chup','Chụp thành việc','Chụp tờ giấy, bảng trắng hoặc tin nhắn, AI rút ra danh sách việc cho bạn duyệt.','Hình máy ảnh trong ô thêm việc.','ảnh camera bảng trắng zalo','day','#dadd [data-pic]','n'],
  ['kehoach','Lên kế hoạch ngày','Chọn mức năng lượng, app xếp sẵn giờ cho từng việc; chỉnh lại giờ nếu cần rồi lưu.','Trang Hôm nay, nút Lên kế hoạch ngày.','xếp lịch sắp lịch năng lượng','day','#dplan'],
  ['dotxuat','Có việc đột xuất','Ghi việc chen ngang và kéo dài bao lâu, app dời các việc còn lại cho vừa ngày.','Trang Hôm nay, cạnh Lịch trình hôm nay.','gấp chen ngang phát sinh xếp lại','day','#dline [data-a=urgent]'],
  ['keolich','Kéo việc vào lịch','Giữ sáu chấm ở đầu việc rồi kéo thả vào giờ muốn làm.','Trang Lịch, cột Việc cần làm.','thả giờ calendar sáu chấm','cal','#list .grip'],
  ['doi','Dời sang ngày mai','Bấm nút Mai ở cuối việc chưa kịp làm, việc tự sang hôm sau.','Trang Lịch, cột Việc cần làm.','hoãn trễ postpone','cal','#list [data-a=delay]'],
  ['amlich','Xem ngày âm','Số nhỏ cạnh mỗi ngày là ngày âm; mùng 1 và rằm có màu đậm.','Trang Lịch, cả ba kiểu Ngày, Tuần, Tháng.','âm lịch lunar rằm mùng một tết nhuận','cal','.heads em,.mcell em'],
  ['viettaylich','Viết tay lên lịch','Viết thẳng bằng bút vào ô trống của ngày, ví dụ "họp 3h", rồi xem lại và lưu thành cuộc hẹn.','Trang Lịch, nút Viết tay (có bút thì viết luôn, không cần bật).','bút s pen cuộc hẹn','cal','#calpen','n'],
  ['hencu','Ghi chú cho cuộc hẹn','Chạm hình tờ giấy trên cuộc hẹn để mở ghi chú riêng của nó; lần gặp sau app hiện sẵn lần trước nói gì.','Góc phải mỗi cuộc hẹn ở Lịch và Hôm nay, hoặc chạm vào cuộc hẹn.','lần trước gặp khách họp biên bản sự kiện lịch hẹn','cal','.ev .apb'],
  ['giotrong','Tìm giờ trống để hẹn','Chọn cần bao lâu, app liệt kê các khung giờ trống trong tuần, bấm Chép để gửi cho khách hay đồng nghiệp; chữ chép ra không có tên việc.','Trang Lịch, nút Giờ trống (màn hình nhỏ là hình đồng hồ).','rảnh hẹn khách lịch hẹn khung giờ free availability chép gửi','cal','#frbtn'],
  ['ngaykin','Báo khi ngày đã kín','Thêm hay dời việc vào ngày đã hết chỗ thì app báo liền; chạm một ngày còn trống để chuyển việc sang đó, hoặc bấm Vẫn để đó.','Tự hiện khi thêm việc. Đổi mức hay tắt: trang Hôm nay, khung Thời gian, dòng Ngày của bạn.','quá tải quá sức ngợp nhiều việc đầy lịch ngày trống dời bớt mức giờ tắt báo','day','#dtime [data-a=hours]'],
  ['ngayqt','Đếm ngược ngày quan trọng','Thêm sinh nhật, ngày giỗ, hạn nộp hay ngày ký hợp đồng, chọn theo dương lịch hoặc âm lịch; app đếm còn mấy ngày.','Trang Hôm nay, khung Ngày quan trọng.','sinh nhật deadline kỷ niệm hợp đồng countdown còn mấy ngày giỗ âm lịch','day','#dcount'],
  ['vieccon','Chia việc con','Bấm hình danh sách ở cuối việc, thêm từng bước nhỏ và tích dần.','Nút danh sách trên mỗi việc.','subtask bước nhỏ checklist','day','#dlist [data-a=subs]'],
  ['dangcho','Đang chờ người khác','Ở Thêm chi tiết, ghi bạn đang chờ ai; quá 3 ngày chưa thấy gì, app nhắc bạn hỏi lại ngay đầu trang Hôm nay.','Trang Hôm nay, ô thêm việc, hoặc chạm vào việc đã có.','chờ trả lời phản hồi hỏi lại nhắc khách waiting follow up','day','#dadd [name=wait],#dadd .qmore'],
  ['batdau','Bày sẵn đồ cho việc','Gắn ghi chú, sách, clip, link vào việc; lúc làm bấm Bắt đầu là app mở ra, thứ chưa mở thì chạm trên thanh vàng.','Ô thêm việc hoặc hộp sửa việc, bấm Thêm chi tiết rồi Gắn ghi chú, sách, link.','trì hoãn lười khó bắt đầu đính kèm tài liệu chuẩn bị mở hết start','day','#dlist .ktgo,#dadd .qmore'],
  ['tamdung','Dừng ở đâu, làm tiếp ở đó','Nghỉ giữa chừng thì bấm Tạm dừng, ghi một dòng lần sau làm gì; hôm sau bấm Làm tiếp là thấy lại dòng đó và đồ đang mở.','Thanh vàng trên đầu trang, hiện sau khi bấm Bắt đầu.','tạm nghỉ dở dang tiếp tục nhớ chỗ trì hoãn pause resume','day','#ktbar [data-kt=stop],#dlist .ktgo'],
  ['laplai','Việc lặp lại','Mở việc ra, chọn lặp hằng ngày, hằng tuần hoặc hằng tháng ở ô Lặp lại.','Chạm vào việc, rồi ô Lặp lại.','định kỳ thói quen mỗi tuần','day','#dlist .body'],
  ['taptrung','Chế độ tập trung','Bấm hình tam giác cạnh việc để chạy đồng hồ, chọn 25/5, 50/10 hoặc theo việc.','Hình tam giác cạnh mỗi việc ở Hôm nay.','pomodoro đồng hồ đếm giờ','day','#dtop [data-a=focus],#dlist [data-a=focus]'],
  ['tuan','Nhìn lại một tuần','Bấm Tổng kết tuần để biết tuần qua xong gì, dời gì.','Trang Hôm nay, khung Tuần này.','tổng kết tuần báo cáo','day','#dweek [data-a=week]'],
  ['nhinlai','Xem lại một ngày cũ','Kéo thanh ngày để thấy hôm đó đã làm, viết và học gì.','Trang Nhìn lại.','lịch sử quá khứ nhật ký','past',''],
  ['email','Email thành việc','Nối Gmail và Google Lịch, rồi bấm một nút để biến thư thành việc.','Trang Email.','gmail google lịch thư','mail','','wn']]],
 ['work','Công việc','plan',[
  ['duan','Bảng dự án','Kéo việc qua các cột, hoặc đổi sang Danh sách, Lịch trình, Biểu đồ.','Trang Dự án, mở một dự án.','kanban planner tiến độ cột','plan','#pviews'],
  ['chiacot','Chia cột theo cách khác','Bấm Theo cột để chia lại bảng theo tiến độ, hạn, ưu tiên hoặc nhãn.','Trang Dự án, góc phải trên.','nhóm lọc group','plan','#pby'],
  ['thanhtich','Ghi thành tích','Bấm Thêm thành tích, hoặc Ghi lại ở việc vừa xong, cuối năm có sẵn để làm review.','Trang Thành tích.','review đánh giá kết quả','imp','#impadd'],
  ['hop','Nghe cuộc họp','Bấm Cuộc họp mới rồi Bắt đầu nghe, app chép lời và tóm tắt giúp bạn.','Ghi chú, tab Họp.','ghi âm meeting biên bản','meet','#newmeet','n'],
  ['hopviec','Việc từ cuộc họp vào lịch','Sau khi họp, bấm Duyệt việc rồi đưa vào lịch, sửa ngày giờ rồi lưu.','Ghi chú, tab Họp, mở một cuộc họp đã tóm tắt.','meeting giao việc','meet','','n'],
  ['link','Cất link','Dán link, chọn nhóm rồi bấm Lưu link để mở lại sau.','Trang Link.','đường dẫn web bookmark','link','#lform .btn.pri']]],
 ['note','Ghi chú','note',[
  ['taonote','Tạo ghi chú, chọn mẫu giấy','Bấm Ghi chú mới rồi chọn mẫu: trang trắng, từ vựng, ngữ pháp, mindmap…','Ghi chú, tab Sổ.','template trang mới flexcil','side:notes','#newnote'],
  ['timso','Tìm trong mọi sổ','Gõ vào ô tìm, không cần dấu; chữ viết tay đã đọc cũng tìm ra.','Ghi chú, ô trên cùng cột bên.','search kiếm','side:notes','#q'],
  ['dinhdang','Chỉnh chữ như Word','Bôi chữ rồi chọn tiêu đề, phông, cỡ, đậm, màu hoặc danh sách.','Thanh trên cùng khi đang Gõ.','font in đậm màu chữ cỡ chữ gạch đầu dòng','type','#editor [data-r=b],#rtbar [data-r=b],#rtbar [data-r=st]'],
  ['otick','Ô tick thành việc','Bấm hình ô tick để tạo danh sách, rồi chạm hình lịch ở cuối dòng để đưa dòng đó vào lịch.','Thanh chữ khi đang Gõ.','checkbox checklist đánh dấu xong','type','[data-r=lc]'],
  ['gap','Gập theo tiêu đề','Bấm mũi tên cạnh tiêu đề để giấu hoặc mở phần bên dưới.','Mũi tên sau mỗi tiêu đề (đặt tiêu đề ở thanh chữ).','thu gọn heading','type','[data-r=st]'],
  ['mucluc','Mục lục ghi chú','Bấm hình danh sách để thấy các tiêu đề, chạm vào là nhảy tới.','Thanh dưới cùng của ghi chú.','nhảy tới heading outline','type','#ntoc'],
  ['bang','Bảng hàng cột','Chọn số hàng, số cột, rồi gõ hoặc viết tay vào ô; cột số tự cộng tổng.','Hình bảng trên thanh công cụ.','table excel cộng tổng','type','[data-r=table]'],
  ['bieudo','Số thành biểu đồ','Gõ hoặc dán vài con số, xem lại rồi bấm vẽ.','Hình cột trên thanh công cụ.','chart đồ thị cột tròn','type','[data-r=chart]'],
  ['tinhngay','Tính ngay trên dòng','Gõ phép tính có dấu bằng, ví dụ "12 x 350000 =", kết quả tự hiện.','Gõ ngay trong ghi chú.','cộng trừ nhân chia phép tính','type',''],
  ['maytinh','Máy tính cạnh ghi chú','Bấm Mở kế bên rồi chọn Máy tính; bấm Ghi sang ghi chú để chép phép tính.','Nút Mở kế bên trên đầu ghi chú.','calculator tính toán','type','#opensrc'],
  ['haighichu','Hai ghi chú cạnh nhau','Bấm Mở kế bên rồi chọn một ghi chú khác để vừa xem vừa viết.','Nút Mở kế bên trên đầu ghi chú.','chia đôi màn hình split','type','#opensrc'],
  ['giaylat','Giấy lật để ôn bài','Dán tờ giấy lên trang, viết câu hỏi ở trên, câu trả lời ở dưới, chạm góc để lật.','Hình tờ giấy ở thanh dưới.','flashcard flap dán','type','#flapb'],
  ['sticker','Dán sticker','Bấm hình sticker, chọn một cái; kéo chấm ở góc để phóng to thu nhỏ.','Hình sticker trên thanh công cụ.','nhãn dán thỏ trang trí','type','[data-r=stk]'],
  ['ghiam','Ghi âm theo nét chữ','Bấm micro rồi viết như thường; sau đó chạm vào nét chữ để nghe lại đúng lúc đó.','Hình micro trên đầu ghi chú.','thu âm record nghe lại','draw','#gabtn'],
  ['nhan','Nhãn cho ghi chú','Bấm vào chỗ nhãn dưới tên để gắn #khách, #họp; chạm nhãn ở cột bên để lọc.','Dưới tên ghi chú.','tag hashtag từ khoá phân loại','type','#tgadd'],
  ['saptrang','Sắp lại trang','Nhấn giữ một trang rồi kéo để đổi thứ tự; nút ba chấm để chuyển sang ghi chú khác.','Hình bốn ô ở thanh dưới.','thứ tự di chuyển nhân đôi trang xoá trang','type','#grid2'],
  ['khoa','Khoá ghi chú','Bấm ổ khoá và đặt mã số; nhớ cất mã dự phòng phòng khi quên.','Ổ khoá trên đầu ghi chú.','mật khẩu riêng tư bảo mật pin','type','#khbtn'],
  ['gui','Gửi ghi chú cho người khác','Bấm nút gửi, chọn ảnh hoặc PDF, rồi chia sẻ hoặc lưu về máy.','Hình mũi tên lên trên đầu ghi chú.','zalo email xuất pdf export chia sẻ in','type','#nsend'],
  ['keso','Kệ sổ','Bấm Kệ sổ để thấy mọi cuốn; nhấn giữ một cuốn rồi kéo để đổi chỗ.','Ghi chú, tab Sổ.','notebook quyển','side:notes','#shelfbtn'],
  ['biaso','Đổi bìa sổ','Chọn mẫu và màu bìa, vẽ thẳng lên bìa hoặc dùng ảnh của bạn.','Kệ sổ, chạm mở cuốn sổ, rồi Đổi bìa.','trang trí cover','side:notes','#shelfbtn']]],
 ['pen','Viết tay','pen',[
  ['viettay','Viết tay','Bấm Viết tay rồi chọn bút; chạm lại vào bút đang dùng để đổi loại bút, nét, màu.','Nút Gõ và Viết tay trên đầu ghi chú.','bút s pen vẽ mực cọ','draw','[data-tool=pen]'],
  ['thanhbut','Dời thanh bút','Kéo sáu chấm ở đầu thanh để đặt nó chỗ khác, khỏi che chữ.','Sáu chấm ở đầu thanh bút.','di chuyển toolbar thu nhỏ','draw','#inkgrip'],
  ['yeuthich','Bút yêu thích','Chỉnh bút vừa ý rồi bấm ngôi sao để cất, lần sau chạm một cái là dùng.','Ngôi sao trong bảng chỉnh bút.','lưu bút favorite ngôi sao','draw','[data-tool=pen]'],
  ['dochu','Đọc chữ viết tay','Bấm Đọc chữ để app nhận ra chữ trên trang, sau đó tìm được như chữ gõ.','Nút Đọc chữ trên đầu ghi chú, hiện khi trang có nét viết.','ocr nhận dạng chữ viết tay','draw','#hwbtn','n'],
  ['khoanh','Khoanh để sửa, dời','Khoanh nét chữ rồi kéo đi, đổi màu, nhân đôi, làm tiêu đề hoặc xoá.','Hình dây khoanh trên thanh bút.','lasso chọn chép cắt','draw','[data-tool=lasso]'],
  ['bangche','Băng che để học thuộc','Kéo băng che lên đáp án, chạm vào băng để xem rồi che lại.','Hình cuộn băng trên thanh bút.','tape giấu từ học thuộc','draw','[data-tool=tape]'],
  ['hinh','Vẽ hình thẳng đẹp','Chọn đường thẳng, mũi tên, hình vuông, hình tròn; để tự động thì app tự nắn nét.','Hình khối trên thanh bút.','shape mũi tên vuông tròn','draw','[data-tool=shape]'],
  ['anh','Chèn ảnh','Bấm hình ảnh, chọn ảnh trong máy, rồi kéo góc để đổi cỡ.','Hình ảnh trên thanh bút.','hình photo','draw','#addimg'],
  ['butthan','Bút thần','Khoanh chỗ chưa hiểu, câu trả lời hiện ngay bên dưới.','Hình đũa thần trên thanh bút, có ở cả sách.','hỏi ai khoanh giải thích','draw','[data-tool=wand]','n']]],
 ['mind','Mindmap và hình','mind',[
  ['mindmap','Vẽ mindmap','Chạm một ý rồi bấm Thêm nhánh; kéo ý để đổi chỗ, chạm nút nhỏ để gập.','Ghi chú mới, chọn mẫu Mindmap.','sơ đồ tư duy nhánh','mind','#mindbar button,#mbar button'],
  ['aimind','Ghi chú thành mindmap','Bấm nút mindmap, AI vẽ sơ đồ từ chữ của ghi chú đang mở.','Hình mindmap trên đầu ghi chú.','sơ đồ tư duy tự vẽ','type','#mkmind','n'],
  ['sosanh','Bốn kiểu hình khác','Sơ đồ các bước, bốn ô so sánh, xương cá, vòng tròn giao nhau: bấm dấu cộng để thêm ý.','Ghi chú mới, chọn mẫu muốn dùng.','flowchart venn quy trình so sánh nguyên nhân','side:notes','#newnote'],
  ['doikieu','Đổi kiểu hình','Bấm Đổi kiểu để chuyển mindmap sang sơ đồ khác, nội dung giữ nguyên.','Trên đầu ghi chú mindmap.','chuyển sơ đồ','mind','#mturn'],
  ['bangghim','Bảng ghim','Thả giấy ghi, ảnh, ghi chú, đoạn sách, link lên một mặt bàn rồi kéo sắp tuỳ ý.','Trang Bảng ghim.','pinboard moodboard mặt bàn','pin',''],
  ['bautroi','Bầu trời','Mỗi ngôi sao là một ghi chú, sách hoặc từ; chạm vào để mở và thấy thứ liên quan.','Trang Bầu trời.','ngôi sao kết nối liên quan','sky','']]],
 ['book','Sách và clip','book',[
  ['themsach','Thêm sách PDF, EPUB','Bấm PDF, EPUB, chọn Từ máy này rồi chọn file; app giữ một bản để mất mạng vẫn đọc được.','Ghi chú, tab Sách.','tải sách ebook','side:books','#addbook'],
  ['onedrive','Đọc sách từ OneDrive','Bấm PDF, EPUB, chọn Từ OneDrive rồi chạm vào sách. Sách vẫn nằm trong OneDrive, app chỉ nhớ chỗ đọc và phần đã tô.','Ghi chú, tab Sách. Lần đầu có hướng dẫn nối tài khoản.','microsoft đám mây cloud dung lượng không tải về hết chỗ','side:books','#addbook','wn'],
  ['khongluu','Mở sách mà không lưu','Bấm PDF, EPUB, chọn Mở mà không lưu rồi chọn file, kể cả file trong OneDrive của máy. App chỉ giữ tạm cuốn đang đọc để vào lại là đọc tiếp; mở cuốn khác hoặc 7 ngày không đọc thì bản tạm tự xoá.','Ghi chú, tab Sách.','dung lượng tạm onedrive drive hết chỗ nhẹ máy','side:books','#addbook'],
  ['danbai','Dán bài viết để đọc','Chép bài trên web rồi bấm Dán bài, bài hiện như một cuốn sách.','Ghi chú, tab Sách.','báo web article','side:books','#addart'],
  ['docsach','Vừa đọc vừa ghi','Bấm Kèm ghi chú để mở giấy bên cạnh sách.','Trên đầu sách.','chia đôi hai bên split','rd','#addnote'],
  ['todich','Tô màu và dịch','Nhấn giữ một từ, kéo để lấy cả câu, rồi chọn màu để tô hoặc bấm Dịch.','Khi đọc sách, lướt thẻ, và ở mẩu sách trong Bảng tin, Đọc 1 phút, Mình có 3 phút.','highlight dạ quang nghĩa','rd',''],
  ['ghichungan','Ghi chú ngắn trong sách','Bôi chữ rồi bấm Ghi chú ngắn để viết vài lời ngay chỗ đó.','Bảng nhỏ hiện ra khi bôi chữ.','comment lề','rd',''],
  ['mucluc2','Mục lục sách','Bấm hình danh sách để nhảy tới chương; cũng ở đây có tóm tắt, dấu trang, ghi chú, từ đã tra.','Trên đầu sách.','chương tóm tắt chapter','rd','#rtoc'],
  ['danhdau','Đánh dấu trang','Bấm hình dải ruy băng để nhớ trang này, xem lại trong mục Dấu trang.','Trên đầu sách.','bookmark dấu trang','rd','#rmark'],
  ['dangchu','Đọc dạng chữ','Bấm Dạng chữ để chữ PDF xếp lại vừa màn hình, bấm Trang gốc để xem lại đúng trang sách. Nút tô màu là dạng đang xem.','Trên đầu sách PDF.','reflow chữ to','rd','#rtext'],
  ['chukich','Phóng to, thu nhỏ','Bấm Aa rồi chọn Phóng to, Thu nhỏ hoặc Vừa khung.','Trên đầu sách.','cỡ chữ zoom gạch chân từ','rd','#raa'],
  ['diumat','Đọc buổi tối cho dịu mắt','Bấm Aa rồi chọn Nền tối, các thanh và menu tối theo trang sách. Trên điện thoại, kéo đọc thì các thanh tự cất; chạm vào trang để hiện lại.','Nút Aa trên đầu sách. Sách PDF thì bấm Dạng chữ trước.','dark mode nền tối chói nhức mắt ẩn thanh toàn màn hình ban đêm','rd','#raa'],
  ['damchu','Đậm đầu chữ cho dễ tập trung','Bấm Aa rồi chọn Đậm đầu chữ, mấy chữ cái đầu mỗi từ đậm lên cho mắt có chỗ bám; không hợp thì bấm lần nữa để tắt.','Nút Aa trên đầu sách. Sách PDF thì app mở Dạng chữ.','bionic reading phân tâm tô đậm in đậm tập trung mắt','rd','#raa'],
  ['vietsach','Viết lên trang sách','Chuyển sang Viết rồi dùng bút viết thẳng lên PDF.','Nút Đọc và Viết trên đầu sách PDF.','bút ghi annotate','rd','#rmode'],
  ['chupkhung','Cắt hình từ sách','Bấm hình khung, kéo quanh chỗ muốn lấy, rồi bấm Sang ghi chú.','Trên đầu sách PDF.','chụp crop cắt ảnh','rd','#rcam'],
  ['luotthe','Đọc kiểu lướt thẻ','Bấm hình chồng thẻ, mỗi thẻ vài câu, vuốt lên là qua thẻ mới; chạm một từ để tra, app tự nhớ chỗ.','Trên đầu sách; hoặc nút ba chấm cạnh tên sách.','tiktok vuốt swipe thẻ từng đoạn phân tâm lười đọc thói quen','rd','#rcard'],
  ['motphut','Đọc 1 phút mỗi ngày','Mở khung này là có một mẩu ngắn của cuốn đang đọc, lấy tiếp từ chỗ bạn dừng. Bấm tên sách để đổi cuốn.','Trang Hôm nay, khung Đọc 1 phút.','mẩu sách thói quen đọc sách mỗi ngày đoạn ngắn','day','#dread'],
  ['hensach','Hẹn ngày đọc xong','Bấm lá cờ rồi chọn ngày, app chia ra mỗi ngày mấy trang và cho biết bạn đang nhanh hay chậm.','Cuối thanh dưới của sách; trang Hôm nay có khung Sách đang đọc.','deadline kế hoạch đọc sách theo dõi tiến độ mỗi ngày mấy trang','rd','#rgoal'],
  ['doanto','Xem lại đoạn đã tô','Chọn một màu để thấy mọi đoạn tô màu đó, từ mọi sách và ghi chú.','Trang Đoạn tô.','highlight ý chính chưa hiểu từ mới','tint',''],
  ['clip','Xem clip cạnh ghi chú','Dán địa chỉ YouTube; lúc dừng clip, app tự ghi tên và thời gian vào ghi chú.','Ghi chú, tab Clip, rồi Thêm clip.','youtube video thời gian','side:clips','#addclip','n'],
  ['nguon','Ẩn hiện nguồn','Chạm dấu đầu dòng để xem ý đó từ trang sách hay phút nào của clip.','Hình danh sách ở thanh dưới, khi ghi chú có nguồn.','số trang thời gian trích dẫn','type','#srcb']]],
 ['know','Kiến thức','abc',[
  ['bangtin','Lướt bảng tin của mình','Mỗi ngày app trộn vài mẩu sách đang đọc, từ đang học, đoạn đã tô và ghi chú cũ thành chừng mười thẻ để lướt; hết thì dừng, còn thích thì bấm Xem tiếp.','Trang Bảng tin. Ghi chú có khoá không hiện ở đây.','feed lướt facebook tiktok ôn lại đọc lại thẻ mỗi ngày newsfeed','feed',''],
  ['tuvung','Sổ từ vựng','Từ đã tra được gom lại; gõ từ mới để app soạn nghĩa, ví dụ, cách nhớ.','Trang Knowledge, mục Từ vựng.','từ mới vocabulary học từ','kn:voc',''],
  ['ontu','Ôn từ mỗi ngày','Bấm Ôn ngay, gõ lại từ theo nghĩa; từ nào quên sẽ quay lại sớm hơn.','Trang Knowledge, mục Từ vựng.','flashcard nhớ kiểm tra','kn:voc',''],
  ['nguphap','Học ngữ pháp','Chọn cấp độ rồi chọn bài, học xong làm bài tập ngắn.','Trang Knowledge, mục Ngữ pháp.','grammar thì','kn:gram',''],
  ['troichoi','Trò chơi từ vựng','Chọn một trò để ôn những từ bạn đã lưu.','Trang Knowledge, mục Trò chơi.','game chơi','kn:game',''],
  ['baidoc','Bài đọc từ của bạn','Chọn tối đa tám từ rồi bấm Tạo bài đọc, AI viết một bài có chừa chỗ trống.','Trang Knowledge, mục Bài đọc.','reading đọc hiểu','kn:read','','n'],
  ['phantich','Phân tích câu','Dán câu tiếng Anh khó, AI dịch và chỉ ra chủ ngữ, động từ.','Trang Knowledge, mục Phân tích câu.','ngữ pháp câu dài dịch câu','kn:ana','','n'],
  ['caikhac','Cất kiến thức khác','Bấm Thêm mục để lưu điều bạn muốn nhớ, chia theo nhóm.','Trang Knowledge, tab Cái khác.','mẹo công thức','kn:other',''],
  ['hoilai','Hỏi lại điều đã lưu','Gõ câu hỏi như nói chuyện, app tìm trong ghi chú, sách, cuộc họp và chỉ chỗ lấy.','Trang Hỏi lại.','ai hỏi đáp tìm câu trả lời','ask','#hqgo','n']]]];
const gdW=s=>' '+foldS(s).replace(/[^a-z0-9]+/g,' ').trim(); // từ gõ vào phải trùng đầu một từ, để "in" không khớp "tính"
const GDA=GDL.flatMap(([g,name,ic,l])=>l.filter(x=>!(ART&&/w/.test(x[7]||''))).map(([id,t,how,at,kw,go,sel,f=''])=>({g,gn:name,id,t,how:how.replace(/\bAI\b/g,netAI),at,kw,go,sel,net:/n/.test(f),s1:gdW(t),s2:gdW([t,how,at,kw,name,/AI|n/.test(f)?'ai '+netAI:''].join(' '))})));
/* Mọi từ phải có mặt, không cần dấu; từ nằm ở tên thì đứng trước */
function gdFind(q){
  const k=gdW(q).split(' ').filter(Boolean).map(w=>' '+w);if(!k.length)return q.trim()?[]:GDA;
  return GDA.map((x,i)=>({x,i,n:k.every(w=>x.s2.includes(w))?k.filter(w=>x.s1.includes(w)).length+(x.s1.includes(k.join(''))?2:0):-1})).filter(r=>r.n>=0).sort((a,b)=>b.n-a.n||a.i-b.i).map(r=>r.x);
}
const gdImg=x=>`<img src="hd/${x.id}.webp" width="800" height="520" loading="lazy" decoding="async" alt="Hình chỉ chỗ: ${esc(x.at)}">`;
function gdCard(x){return `<li><button type="button" class="gdi" data-gz="${x.id}" aria-label="Xem hình lớn: ${esc(x.t)}">${gdImg(x)}</button><div><h3>${esc(x.t)}${x.net?`<i title="Cần mạng" role="img" aria-label="Cần mạng">${icn('wifi')}</i>`:''}</h3><p>${esc(x.how)}</p><small>${esc(x.at)}</small><button type="button" class="btn" data-gg="${x.id}">${icn('go')}Chỉ chỗ cho mình</button></div></li>`}
function gdList(){
  const q=GD.q.trim(),l=q?gdFind(q):GDA.filter(x=>!GD.g||x.g===GD.g),e=$('#gdlist');
  $('#gdtabs').hidden=!!q;document.querySelectorAll('#gdtabs button').forEach(b=>{const on=b.dataset.gt===GD.g;b.setAttribute('aria-pressed',on);b.classList.toggle('on',on)});
  $('#gdn').textContent=q?(l.length?`${l.length} chức năng`:''):'';
  e.innerHTML=!l.length?`<p class="empty">Không có chức năng nào khớp "${esc(q)}". Thử một từ ngắn hơn, ví dụ "lịch", "bút", "sách".</p>`:q?`<ul>${l.map(gdCard).join('')}</ul>`:GDL.filter(([g])=>!GD.g||g===GD.g).map(([g,name])=>`<section><h2>${esc(name)}</h2><ul>${l.filter(x=>x.g===g).map(gdCard).join('')}</ul></section>`).join('');
}
function renderGuide(){
  const p=$('#helppage');if(p.hidden)return;
  if(!p.firstChild){
    p.innerHTML=`<div id="gdwrap"><h1>Hướng dẫn</h1><label class="find">${icn('search')}<input id="gdq" type="search" placeholder="Bạn muốn làm gì? Ví dụ: dời việc, khoá" aria-label="Tìm trong hướng dẫn" autocomplete="off" enterkeyhint="search"></label><div id="gdtabs" role="group" aria-label="Nhóm chức năng">${[['','Tất cả','grid'],...GDL].map(([g,n,i])=>`<button type="button" class="pill" data-gt="${g}">${icn(i)}${esc(n)}</button>`).join('')}</div><p id="gdn" role="status"></p><div id="gdlist"></div></div>`;
    $('#gdq').oninput=e=>{GD.q=e.target.value;gdList()};
    p.addEventListener('click',e=>{const q=s=>e.target.closest(s);let b;if(b=q('[data-gt]')){GD.g=b.dataset.gt;gdList();p.scrollTop=0;return}if(b=q('[data-gz]'))return gdZoom(b.dataset.gz);if(b=q('[data-gg]'))return gdShow(b.dataset.gg)});
    gdList();
  }
  gdPre();
}
/* Hình nào không tải được (mất mạng mà chưa từng mở) thì nói rõ, chữ vẫn đọc được */
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.closest('.gdi,#gddlg')&&!i.hidden){i.hidden=true;i.insertAdjacentHTML('afterend','<em>Hình này chưa tải về máy. Có mạng thì mở lại là thấy.</em>')}},true);
/* Mở trang này lúc có mạng thì lặng lẽ tải nốt hình, để lần sau mất mạng vẫn xem được (sw.js giữ bản tải) */
async function gdPre(){
  if(ART||GD.pre||!navigator.onLine||navigator.connection?.saveData||!navigator.serviceWorker?.controller)return;GD.pre=true;
  await new Promise(r=>setTimeout(r,2500));
  for(const x of GDA){const u=`hd/${x.id}.webp`;try{if(await caches.match(u))continue;await (await fetch(u)).blob()}catch{GD.pre=false;return}}
}
function gdOpen(id){const x=GDA.find(x=>x.id===id);if(!x)return;GD.g='';GD.q=x.t;show('help');$('#gdq').value=GD.q;gdList();$('#helppage').scrollTop=0}
function gdZoom(id){
  const x=GDA.find(x=>x.id===id);let d=$('#gddlg');if(!d){document.body.insertAdjacentHTML('beforeend','<dialog id="gddlg" aria-labelledby="gdh"></dialog>');d=$('#gddlg');d.onclick=e=>{const b=e.target.closest('[data-gg]');if(b){d.close();gdShow(b.dataset.gg)}else if(e.target===d)d.close();else if(e.target.tagName==='IMG'){const z=e.target.parentElement,r=e.target.getBoundingClientRect(),fx=(e.clientX-r.x)/r.width,fy=(e.clientY-r.y)/r.height;if(z.classList.toggle('big')){z.scrollLeft=fx*z.scrollWidth-z.clientWidth/2;z.scrollTop=fy*z.scrollHeight-z.clientHeight/2}}}}
  d.innerHTML=`<h2 id="gdh">${esc(x.t)}</h2><div class="gdz" title="Chạm để phóng to">${gdImg(x)}</div><p>${esc(x.how)}</p><small>${esc(x.at)}</small><div class="acts"><button type="button" class="btn pri" data-gg="${x.id}">${icn('go')}Chỉ chỗ cho mình</button></div>`;d.showModal();d.scrollTop=0;
}
/* Mở đúng chỗ rồi khoanh nút. Chỗ nào cần ghi chú hay sách đang mở thì mở cái gần nhất; không có thì nhắc bằng chữ */
const gdVis=s=>s?[...document.querySelectorAll(s)].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'}):null;
function gdNote(mind){const ok=n=>n&&!n.del&&!!isMind(n)===mind,n=ok(N.note)?N.note:live('notes').filter(ok).sort((a,b)=>(b.u||b.c||0)-(a.u||a.c||0))[0];if(!n)return false;openNote(n.id);return true}
async function gdShow(id){
  const x=GDA.find(x=>x.id===id),[k,v]=typeof x.go==='string'?x.go.split(':'):[],run=++GD.run;let miss='';
  if(!k)return x.go();
  if(k==='set')$('#bopen').click();
  else if(k==='side'){RD.tab=v;SH.on=false;show('note');$('#notepage').classList.remove('focus');renderSide()}
  else if(k==='type'||k==='draw'||k==='mind'){if(RD.tab==='meet')RD.tab='notes';show('note');if(!gdNote(k==='mind'))miss=k==='mind'?'Bạn chưa có mindmap nào. ':'Bạn chưa có ghi chú nào. ';else if(k!=='mind')document.querySelector(`#editor [data-mode=${k}]`)?.click()}
  else if(k==='rd'){const d=RD.open&&RD.open.type!=='clip'?RD.open:live('docs').filter(d=>d.type!=='clip').sort((a,b)=>(b.t2||b.c||0)-(a.t2||a.c||0))[0];if(RD.tab==='meet')RD.tab='books';show('note');if(!d)miss='Bạn chưa có cuốn sách nào. ';else if(RD.open!==d)openDoc(d.id,false,true)}
  else if(k==='kn'){show('voc');if(v==='other'){KN.sec='other';renderVoc()}else knGo(v)}
  else{show(k);const b=k==='day'&&x.sel&&bxReach(x.sel);if(b){bxOpen(b);return toast('Khung này đang ẩn. Chọn lại ở đây là nó hiện ra.')}}
  for(let i=0;!miss&&x.sel&&i<20;i++){await new Promise(r=>setTimeout(r,i?150:350));if(run!==GD.run)return;const e=gdVis(x.sel);if(!e)continue;
    e.scrollIntoView({block:'center',inline:'center'});$('#toast').hidden=true;e.classList.remove('gdhit');void e.offsetWidth;e.classList.add('gdhit');setTimeout(()=>e.classList.remove('gdhit'),4500);return}
  toast(miss||x.sel?miss+x.at:x.how);
}
