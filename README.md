# Last Effort

Ứng dụng Next.js ôn thi VinAI bằng tiếng Việt. Phase 1 dùng chung. Phase 2 có Track 1, 2, 3 và 4. Track 5 chưa mở. Ứng dụng chạy cục bộ, không cần tài khoản LMS, token, API hay dịch vụ chấm điểm.

## Triển khai VPS

Dùng Node.js 24 LTS hoặc Node.js 22.23.5 có node:sqlite, chạy từ thư mục dự án với tài khoản dịch vụ. Thay tên miền ví dụ bằng địa chỉ HTTPS thực, không thêm dấu / cuối. Lệnh setup chỉ chạy lần đầu và từ chối ghi đè .env.local.

```sh
npm ci
node setup.mjs https://onthi.example.com
npm test
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```

- Mở riêng .env.local để lấy ADMIN_PASSWORD ngẫu nhiên hoặc thay bằng mật khẩu mạnh ít nhất 16 ký tự. Đặt APP_ORIGIN đúng tên miền HTTPS. Khởi động lại sau khi đổi. Không dùng tiền tố NEXT_PUBLIC_ cho bí mật.
- Chạy Next.js qua trình quản lý tiến trình. Đặt reverse proxy HTTPS trước cổng 3000, không cache HTML hay /api. Phục vụ nội dung qua Next.js, không trỏ web root vào thư mục mã nguồn. Chỉ cho phép truy cập cổng Node từ localhost.
- Nếu Nginx trực tiếp nhận kết nối từ Internet, đặt các dòng sau trong location / của server HTTPS rồi thêm TRUST_PROXY=1 vào .env.local để giới hạn lượt đăng nhập theo IP. Chỉ bật khi proxy ghi đè X-Real-IP với IP đáng tin cậy. Mặc định các máy dùng chung hạn mức 5 lượt admin và 15 lượt nhập key mỗi phút.

```nginx
proxy_pass http://127.0.0.1:3000;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_cache off;
```

- Đặt ACCESS_DIR thành đường dẫn tuyệt đối tới thư mục bền vững ngoài thư mục release, chỉ tài khoản chạy app được đọc và ghi. Nếu không đặt, SQLite lưu ở .access/ trong thư mục chạy. Giữ thư mục này khi cập nhật. Không đưa .env.local, .access hoặc bản sao DB vào Git.
- Vào /admin, đăng nhập và tạo key, sao chép ngay để gửi riêng cho người học. Key chỉ hiện đầy đủ khi vừa tạo. Phiên admin dài một giờ. Khi tạo hoặc đặt lại, chọn Vĩnh viễn (mặc định), 12 giờ hoặc 24 giờ. Thời hạn tính từ lúc thao tác. Key cũ giữ nguyên hạn cho tới khi quản trị viên đặt lại. Giá trị expires bằng 0 biểu thị không hết hạn. Cookie học viên vẫn có thời hạn 30 ngày và có thể đăng nhập lại bằng key còn hiệu lực. Xóa key thu hồi quyền ngay trên máy chủ. Trang đang mở kiểm tra lại mỗi 30 giây khi có mạng. Đăng nhập ở trình duyệt khác thay thế phiên trước.
- /verify dành cho học viên. Đăng xuất trong menu Track. Dữ liệu luyện tập trên trình duyệt không bị xóa khi đăng xuất. Dùng hồ sơ trình duyệt riêng trên máy dùng chung.
- Đây là ứng dụng tự ôn. Ngân hàng và đáp án được tải về trình duyệt sau khi xác minh, điểm và đồng hồ lưu cục bộ. Không dùng kết quả làm chứng nhận thi có giám sát. Repo công khai cho phép đọc đề và đáp án.

## Chạy trên Windows

Đã thử với Node.js 22.23.5. Dùng PowerShell trong thư mục dự án.

```powershell
npm.cmd ci
node setup.mjs
npm.cmd test
npm.cmd run build
npm.cmd run start -- -p 3143 -H 127.0.0.1
```

Mở http://127.0.0.1:3143. Khi phát triển dùng `npm.cmd run dev`. Dữ liệu lưu riêng cho từng địa chỉ, cổng và hồ sơ trình duyệt. Dùng cùng địa chỉ để tiếp tục bài. Tránh mở đồng thời hai tab làm bài vì cả hai cùng ghi vào localStorage.

## Nội dung

Riêng chương trình ban đầu có 1.155 câu khác nhau trên bốn track, gồm 400 câu Phase 1 dùng chung, 180 câu riêng mỗi Track 1, 2, 4 và 215 câu riêng Track 3.

| Đường dẫn | Nội dung | Chấm tự động | Tự luận |
|---|---|---:|---:|
| /track1 | Quản lý sản phẩm AI | 500 | 136 |
| /track2 | Hạ tầng và vận hành AI | 500 | 136 |
| / | AI Agent nâng cao | 542 | 129 |
| /track4 | AI cho robot và hệ tự hành | 500 | 136 |

Chuyển bằng menu Track khi không làm bài. Tiến độ, lịch sử và bài đang làm lưu riêng theo track để bảo toàn lịch sử cũ. Track 1, 2 và 4 mở sẵn Phase 2. Các nhóm câu nâng cao bổ sung được gắn theo bài tương ứng.

Tab Mẹo thi dùng data/tips.json, gồm 20 mẹo Phase 1 và 13 mẹo cho mỗi track. Chọn phase rồi tìm theo từ khóa, mở lời giải hoặc luyện câu cùng bài.

## Level 2 · Track Data

Chọn Level 2 trong menu Track hoặc vào /level2. Cả hai phase dùng riêng data/level2.json và không trộn ngân hàng của bốn track cũ. Có 392 câu gồm 280 câu chấm tự động (48 tình huống liên bài) và 112 tự luận có gợi ý, lời giải, tiêu chí. Mỗi bài có một mẹo và ví dụ thử nhanh. Tổng hai chương trình có 1.687 câu.

- Phase 1 dùng Day 01–15, hiện có Day 01–14. Phase 2 từ Day 16 có các bài 16–19, 21–24, 27 và 28. Chưa có PDF Day 15, 20, 25, 26 trong Slide-TrackData. Day 19 ưu tiên bản v2, Day 27 có hai bản cùng nội dung.
- Chạy npm run wiki để tạo các chương trong data/wiki/level2, hai trang toàn văn và bản ngoại tuyến Level-2-Phase-1-Wiki.html, Level-2-Phase-2-Wiki.html bên cạnh Slide-TrackData nếu có thư mục nguồn. Web yêu cầu xác minh và không phục vụ PDF gốc.
- Số Day được giữ nguyên. Để bảo toàn mã câu đã lưu, nối bài bổ sung cuối mảng, không đổi thứ tự câu hiện có. Thi thử 90 phút, 85 câu với tỷ lệ tùy chỉnh như chương trình ban đầu. Level 2 không rút câu Toán và Python từ chương trình khác.

## Cập nhật nội dung

data/foundation.json bổ sung 147 câu Phase 1 sau các ngân hàng hiện có để giữ nguyên mã câu cũ. Mỗi bài có thêm 6 trắc nghiệm đơn, 2 tình huống liên bài và 1 tự luận. Nhóm Toán & Python có thêm 12 câu riêng.

Nguồn Track 1, 2 và 4 nằm trong data/t1, data/t2 và data/t4. Sửa wiki.json và bank.json rồi chạy `npm.cmd run wiki` trước khi kiểm thử và build. Script tạo lại các bài trong data/wiki/t1, data/wiki/t2 và data/wiki/t4, ba trang wiki toàn văn và bản ngoại tuyến kèm liên kết PDF trong ../download_slides/downloads khi có thư mục nguồn tương ứng. Giữ cấu trúc thư mục chứa PDF để liên kết ngoại tuyến hoạt động. Không phục vụ các PDF hay tệp đăng nhập qua Next.js.

Nội dung nền và Track 3 dựa trên Phase-1-Wiki.html và Track-3-Wiki.html. Có thêm 24 câu Toán & Python thuộc Phase 1 gồm 14 trắc nghiệm và 10 tự luận. Đây là đề luyện tự soạn.

- data/day1.json đến day28.json chứa 196 câu đầu. data/cases.json chứa 32 tình huống liên bài. data/extension.json chứa 140 trắc nghiệm, 28 tự luận và 12 câu bổ sung. data/short.json chứa 12 tự luận ngắn. Mã câu theo thứ tự nối các tệp tại catalog.mjs. Để giữ lịch sử cũ hãy thêm dữ liệu ở cuối.
- q là đề, d là độ khó 1–3, ex là giải thích. Trắc nghiệm dùng o cho 4 lựa chọn và a cho chỉ số đúng từ 0. Tự luận có hint, criteria và có thể có code. Mã mẫu chỉ hiển thị để đối chiếu, ứng dụng không chạy mã của học viên.
- Tham khảo [VinAI_onthi tại 5d92da5](https://github.com/Nguyenthanhduy16/VinAI_onthi/tree/5d92da5) về định dạng và tỷ lệ độ khó. Đề gốc dùng trắc nghiệm. Last Effort bổ sung phần tự luận theo yêu cầu riêng.

## Sinh đề và chấm bài

- Tùy chỉnh tỷ lệ Phase 1 từ 0% tới 100% theo bước 5%, Phase 2 nhận phần còn lại. Số câu làm tròn trên 85, tỷ lệ lưu theo track. Khi đổi tỷ lệ, số tình huống phụ thuộc nguồn câu từng track.
- Mỗi đề 90 phút, 53 câu chọn một, 7 chọn nhiều, 7 điền khuyết và 18 tự luận trộn ngẫu nhiên trong 85 câu. Tỷ lệ được chọn theo phản hồi sau thi, không phải thông số chính thức. Mặc định 50:50, 22 tình huống liên bài và mỗi đề Track 1–4 có một câu Toán & Python. Giữ 21 dễ, 38 vừa và 26 khó.
- data/written gồm 56 tình huống, mỗi tình huống có 3 câu với đáp án, gợi ý và tiêu chí riêng. Mỗi phase có 8 bộ. Thi thử rút từng câu độc lập, ưu tiên nhiều bối cảnh. Mặc định mỗi phase đóng góp 9 câu tự luận. Bài tự luận lẻ được giữ để luyện riêng và xem lại lịch sử.
- data/multi bổ sung 28 câu có 5–6 phương án. Mỗi đề có 3 câu chọn nhiều với 4 phương án, 2 câu với 5 và 2 câu với 6.
- data/exam chứa 168 câu nâng cao nối sau ngân hàng cũ. Mỗi nhóm có 8 câu multi, 8 blank và 8 extended. Chọn nhiều tính điểm khi khớp cả tập đáp án, thứ tự tùy ý. Điền khuyết so với danh sách accept, bỏ khoảng trắng thừa, không phân biệt hoa thường, nhận dấu phẩy hoặc chấm thập phân. Tự luận dài có gợi ý, lời giải mẫu và ba tiêu chí tự chấm.
- Ưu tiên câu chưa gặp hoặc lâu chưa gặp trong lịch sử thi khi rút theo từng nhóm. Đề không trùng câu trong cùng lượt. Các đề khác nhau vẫn có thể trùng một số câu, đặc biệt là nhóm tình huống chuyên ngành.
- Ôn tập cho phép xem gợi ý và đáp án khi viết. Thi thử chỉ hiện sau nộp. Bài viết lưu tối đa 3.000 ký tự mỗi câu. Sửa bài khi luyện sẽ bỏ đánh giá cũ của câu đó. Tự chấm riêng bằng Đạt đủ ý hoặc Cần ôn lại. Điểm tự động tách riêng khỏi tự luận.
- Hết giờ tự nộp, hoặc nộp khi mở lại nếu quá hạn. Đồng hồ theo giờ máy. Lưu tối đa 50 lượt gần nhất trên trình duyệt. Đề đã bắt đầu trước nâng cấp giữ nguyên cấu trúc.
- Wiki nền và Track 3 ở data/wiki/1.html đến data/wiki/28.html. Để đồng bộ lại từ hai tệp trong ../download_slides/downloads, cài beautifulsoup4 rồi chạy python wiki.py và build lại.
- npm test kiểm tra cấu trúc ngân hàng và 500 lượt sinh đề cho từng track.
