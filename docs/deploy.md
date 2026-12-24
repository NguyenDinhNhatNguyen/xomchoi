# Đưa "Xóm Chơi" lên mạng

Cần 2 thứ, đều miễn phí:
- **Firebase** (của Google): để các điện thoại nối với nhau trong một phòng.
- **GitHub Pages**: để có một link cho mọi người mở trang.

Bạn tự đăng nhập tài khoản. Các bước dưới đây đã đối chiếu với tài liệu chính thức của Firebase và GitHub ngày 24/12/2026. Giao diện trang web có thể đổi chữ một chút theo thời gian.

## Bước 1. Tạo dự án Firebase

1. Vào https://console.firebase.google.com, bấm tạo dự án mới. Đặt tên tùy ý, ví dụ `xomchoi`. Không cần bật Google Analytics. Giữ gói miễn phí Spark, không cần thêm thẻ thanh toán.
2. **Bật đăng nhập ẩn danh:** vào Security, chọn Authentication. Mở thẻ Sign-in method, bật **Anonymous** rồi lưu. Người chơi không cần tài khoản, máy tự cấp một mã ẩn danh.
3. **Tạo cơ sở dữ liệu:** vào Realtime Database, bấm Create database. Chọn vùng gần Việt Nam nhất có trong danh sách. Chọn chế độ khóa (locked mode).
4. **Dán luật bảo mật:** trong Realtime Database, mở thẻ Rules. Xóa hết nội dung cũ, dán toàn bộ file `database.rules.json` vào, bấm Publish. Mỗi lần file này được sửa, bạn dán lại một lần.
5. **Lấy cấu hình web:** vào Project settings, kéo xuống phần Your apps, bấm biểu tượng web `</>` để thêm ứng dụng web. Đặt tên tùy ý. Không cần bật Firebase Hosting. Firebase hiện một khối `firebaseConfig = { apiKey: ..., authDomain: ..., databaseURL: ..., projectId: ..., appId: ... }`.
6. **Dán cấu hình:** mở `js/config.js`, thay `export const firebaseConfig = null;` bằng khối đó, dạng:
   ```js
   export const firebaseConfig = { apiKey: '...', authDomain: '...', databaseURL: '...', projectId: '...', appId: '...' };
   ```
   Phải có `databaseURL`. Nếu khối Firebase đưa không có dòng này, lấy link ở đầu trang Realtime Database, dạng `https://ten-du-an-default-rtdb.<vùng>.firebasedatabase.app`.

Khóa `apiKey` được phép nằm công khai trong trang web. Tài liệu Firebase ghi rõ khóa này để trong mã là được. Thứ bảo vệ dữ liệu là luật ở bước 4.

## Bước 2. Đưa lên GitHub Pages

**Đã làm sẵn bằng git:** kho `xomchoi` đã có trên GitHub và đã bật Pages. Mỗi lần sửa chỉ cần commit rồi `git push`, web tự cập nhật sau vài phút. Các bước dưới đây chỉ dùng khi muốn tự tải lên bằng tay.

1. Tạo tài khoản ở https://github.com nếu chưa có.
2. Bấm New repository. Chọn **Public**, vì tài khoản miễn phí chỉ đăng trang được từ kho công khai. Đặt tên, ví dụ `xomchoi`.
3. Trong thư mục dự án, chạy `npm run pack`. Lệnh này gom các file cần đăng vào `dang-web/lan-1` và `dang-web/lan-2`, vì GitHub chỉ nhận tối đa 100 file mỗi lần tải.
   - Ở trang kho vừa tạo, bấm "uploading an existing file". Mở `dang-web/lan-1`, kéo **mọi thứ bên trong** vào, bấm Commit changes.
   - Bấm Add file, Upload files. Kéo mọi thứ bên trong `dang-web/lan-2` vào, bấm Commit changes. GitHub tự gộp vào thư mục `js` đã có.

4. Vào **Settings** của kho. Ở cột bên trái, mục "Code, planning, and automation", bấm **Pages**.
5. Ở "Build and deployment", phần Source, chọn **Deploy from a branch**. Chọn nhánh `main`, thư mục `/ (root)`, bấm **Save**.
6. Chờ tối đa khoảng 10 phút. Trang sẽ có link dạng `https://<tên-tài-khoản>.github.io/xomchoi/`.

File `.nojekyll` báo GitHub không chạy bộ dựng trang Jekyll, để trang được đăng nguyên như đang có. File này rỗng, không có gì bên trong. Trên Windows, file bắt đầu bằng dấu chấm có thể bị ẩn trong cửa sổ chọn file. Nếu không thấy, bạn bật "Hiện mục ẩn" trong File Explorer.

## Bước 3. Cho Firebase biết link mới

Vào Security, Authentication, thẻ Settings, mục **Authorized domains**, thêm `<tên-tài-khoản>.github.io`.

Tài liệu đăng nhập ẩn danh không nói bước này có bắt buộc hay không. Thêm vào cũng không hại gì, nên cứ làm.

## Bước 4. Thử

- Mở link trên 2 điện thoại khác mạng, một máy wifi và một máy 4G. Máy này tạo phòng, máy kia nhập mã hoặc quét QR.
- Thêm bot, chơi thử một ván, bấm Mời ra một người để thử luật mới.
- Nếu trang báo "Không kết nối được", xem lại `databaseURL`, bước bật Anonymous và Authorized domains.

## Giới hạn gói miễn phí (theo trang giá Firebase)

| Thứ | Gói Spark miễn phí |
|---|---|
| Người kết nối cùng lúc | 100 |
| Dữ liệu lưu | 1 GB |
| Dữ liệu tải về | Khoảng 360 MB mỗi ngày, tức khoảng 10 GB mỗi tháng |
| Trang GitHub Pages | Tối đa 1 GB, khoảng 100 GB lượt tải mỗi tháng |

Nhóm gia đình và bạn bè thường dùng không hết. Vẽ đoán tốn dữ liệu nhất.

**Cần biết:**
- Firebase giới hạn số lượt đăng nhập ẩn danh mới từ cùng một địa chỉ IP trong thời gian ngắn. Tài liệu không ghi con số. Cả nhà dùng chung một wifi, hoặc cả quán net, đều chung một IP. Nếu nhiều máy vào cùng lúc mà có máy báo lỗi đăng nhập, bạn chỉnh mức giới hạn ở thẻ Sign-in method trong Authentication.
- Phòng cũ không tự xóa. Nếu sau vài tháng gần chạm 1 GB, bạn vào Realtime Database, xóa nhánh `rooms`.

## Điều khoản

GitHub Pages không cho dùng làm nơi chạy việc kinh doanh hay bán hàng. Trang này là trò chơi cho người quen, chỉ có điểm ảo, nên hợp lệ. Tài liệu không nói gì riêng về link ủng hộ. Một dòng nhỏ ở chân trang không biến trang thành trang bán hàng.

## Tùy chọn: link mời ly cà phê

Trong `js/config.js`, đổi `export const supportUrl = null;` thành link của bạn, ví dụ `export const supportUrl = 'https://...';`. Link có thể là Ko-fi, Momo, hoặc một trang có mã QR của bạn. Link hiện nhỏ ở chân trang chủ, không xuất hiện lúc chơi và không liên quan tới điểm ảo.

## Mỗi lần cập nhật

- **Link chính https://xomchoi.web.app:** chạy `firebase deploy --only hosting`. Đổi luật thì chạy `firebase deploy --only database`. Cần `firebase login` một lần trên máy.
- **Link phụ trên GitHub:** `git push`.

- Sửa file trong `css` hoặc `js`: chạy lại `npm run pack` rồi tải lên như Bước 2, chờ vài phút.
- Sửa `database.rules.json`: dán lại vào thẻ Rules của Firebase.
