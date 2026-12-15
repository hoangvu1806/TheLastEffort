# Last Effort

Ứng dụng Next.js ôn thi VinAI bằng tiếng Việt. Phase 1 dùng chung. Phase 2 có Track 1, 2, 3 và 4. Track 5 chưa mở. Ứng dụng chạy cục bộ, không cần tài khoản LMS, token, API hay dịch vụ chấm điểm.

## Chạy trên Windows

Đã thử với Node.js 22.23.5. Dùng PowerShell trong thư mục dự án.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run start -- -p 3143 -H 127.0.0.1
```

Mở http://127.0.0.1:3143. Khi phát triển dùng `npm.cmd run dev`. Dữ liệu lưu riêng cho từng địa chỉ, cổng và hồ sơ trình duyệt. Dùng cùng địa chỉ để tiếp tục bài. Tránh mở đồng thời hai tab làm bài vì cả hai cùng ghi vào localStorage.

## Nội dung

Có 1.035 câu khác nhau trên bốn track, gồm 376 câu Phase 1 dùng chung, 156 câu riêng Track 1, 156 câu riêng Track 2, 191 câu riêng Track 3 và 156 câu riêng Track 4.

| Đường dẫn | Nội dung | Trắc nghiệm | Tự luận |
|---|---|---:|---:|
| /track1 | Quản lý sản phẩm AI | 460 | 72 |
| /track2 | Hạ tầng và vận hành AI | 460 | 72 |
| / | AI Agent nâng cao | 502 | 65 |
| /track4 | AI cho robot và hệ tự hành | 460 | 72 |

Chuyển bằng menu Track khi không làm bài. Tiến độ, lịch sử và bài đang làm lưu riêng theo track để bảo toàn lịch sử cũ. Track 1, 2 và 4 mở sẵn Phase 2. Mỗi bài chuyên ngành có 8 câu trắc nghiệm đơn, 2 tình huống liên bài và 2 tự luận.

Tab Mẹo thi dùng data/tips.json, gồm 20 mẹo Phase 1 và 13 mẹo cho mỗi track. Chọn phase rồi tìm theo từ khóa, mở lời giải hoặc luyện câu cùng bài.

## Cập nhật nội dung

data/foundation.json bổ sung 147 câu Phase 1 sau các ngân hàng hiện có để giữ nguyên mã câu cũ. Mỗi bài có thêm 6 trắc nghiệm đơn, 2 tình huống liên bài và 1 tự luận. Nhóm Toán & Python có thêm 12 câu riêng.

Nguồn Track 1, 2 và 4 nằm trong data/t1, data/t2 và data/t4. Sửa wiki.json và bank.json rồi chạy `npm.cmd run wiki` trước khi kiểm thử và build. Script tạo lại các bài trong public/t1, public/t2 và public/t4, ba trang wiki toàn văn và bản ngoại tuyến kèm liên kết PDF trong ../download_slides/downloads khi có thư mục nguồn tương ứng. Giữ cấu trúc thư mục chứa PDF để liên kết ngoại tuyến hoạt động. Không phục vụ các PDF hay tệp đăng nhập qua Next.js.

Nội dung nền và Track 3 dựa trên Phase-1-Wiki.html và Track-3-Wiki.html. Có thêm 24 câu Toán & Python thuộc Phase 1 gồm 14 trắc nghiệm và 10 tự luận. Đây là đề luyện tự soạn.

- data/day1.json đến day28.json chứa 196 câu đầu. data/cases.json chứa 32 tình huống liên bài. data/extension.json chứa 140 trắc nghiệm, 28 tự luận và 12 câu bổ sung. data/short.json chứa 12 tự luận ngắn. Mã câu theo thứ tự nối các tệp tại catalog.mjs. Để giữ lịch sử cũ hãy thêm dữ liệu ở cuối.
- q là đề, d là độ khó 1–3, ex là giải thích. Trắc nghiệm dùng o cho 4 lựa chọn và a cho chỉ số đúng từ 0. Tự luận có hint, criteria và có thể có code. Mã mẫu chỉ hiển thị để đối chiếu, ứng dụng không chạy mã của học viên.
- Tham khảo [VinAI_onthi tại 5d92da5](https://github.com/Nguyenthanhduy16/VinAI_onthi/tree/5d92da5) về định dạng và tỷ lệ độ khó. Đề gốc dùng trắc nghiệm. Last Effort bổ sung phần tự luận theo yêu cầu riêng.

## Sinh đề và chấm bài

- 60 phút, 80 trắc nghiệm chia đều hai phase và 5 tự luận cuối đề chia 3/2 hoặc 2/3 luân phiên. Tổng 21 dễ, 38 vừa, 26 khó. Có 22 tình huống liên bài và đúng một câu Toán & Python mỗi đề, luân phiên trắc nghiệm và tự luận. Mỗi đề có hai tự luận mức vừa và ba tự luận vận dụng.
- Ưu tiên câu chưa gặp hoặc lâu chưa gặp trong lịch sử thi khi rút theo từng nhóm. Đề không trùng câu trong cùng lượt. Các đề khác nhau vẫn có thể trùng một số câu, đặc biệt là nhóm tình huống chuyên ngành.
- Ôn tập cho phép xem gợi ý và đáp án khi viết. Thi thử chỉ hiện sau nộp. Bài viết lưu tối đa 3.000 ký tự mỗi câu. Sửa bài khi luyện sẽ bỏ đánh giá cũ của câu đó. Tự chấm riêng bằng Đạt đủ ý hoặc Cần ôn lại. Chỉ trắc nghiệm được tính điểm tự động.
- Hết giờ tự nộp, hoặc nộp khi mở lại nếu quá hạn. Đồng hồ theo giờ máy. Lưu tối đa 50 lượt gần nhất trên trình duyệt. Đề đã bắt đầu trước nâng cấp giữ nguyên cấu trúc.
- Wiki nền và Track 3 ở public/1.html đến public/28.html. Để đồng bộ lại từ hai tệp trong ../download_slides/downloads, cài beautifulsoup4 rồi chạy python wiki.py và build lại.
- npm test kiểm tra cấu trúc ngân hàng và 500 lượt sinh đề cho từng track.
