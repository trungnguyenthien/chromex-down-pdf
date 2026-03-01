# 📱 PDF Mobile Saver - Chrome Extension

Chrome Extension chuyên dụng để lưu trang web dưới dạng PDF với giao diện mobile (Responsive).

## ✨ Tính năng

- 📱 **Chuyển đổi Mobile View**: Tự động chuyển trang web sang giao diện smartphone (375×812px - iPhone X)
- 📄 **Xuất PDF 1 trang dài liên tục**: In toàn bộ nội dung trong 1 trang PDF không bị chia trang
- 🖼️ **Filter Images theo Path**: Tìm và **tự động download** images có src chứa keyword cụ thể, resize về max 700px width, compress JPEG 85% quality, sau đó tạo PDF (lưu filter để dùng lại)
- ✨ **Hỗ trợ Text Selection**: Tự động phát hiện text đang được chọn và tạo PDF chỉ cho phần đó (giữ nguyên viewport hiện tại, không chuyển mobile view)
- 🔄 **Lazy Loading**: Tự động cuộn trang để tải toàn bộ nội dung (ảnh, video) - chỉ áp dụng khi không có selection và không filter images
- 🎯 **Tối ưu hóa**: Ẩn các phần tử gây phiền nhiễu (fixed header, chat widget, quảng cáo)
- 💾 **Tải xuống dễ dàng**: Tự động đặt tên file theo tiêu đề trang web

## 🛠️ Công nghệ sử dụng

- **Manifest V3**: Phiên bản mới nhất của Chrome Extension
- **Chrome Debugger API**: Can thiệp sâu để mô phỏng thiết bị mobile
- **Chrome DevTools Protocol**: Điều khiển emulation và export PDF
- **Service Worker**: Background script thế hệ mới

## 📋 Yêu cầu

- Google Chrome hoặc Microsoft Edge (phiên bản mới nhất)
- Hệ điều hành: Windows, macOS, hoặc Linux

## 🚀 Cài đặt

### Bước 1: Tải source code

```bash
git clone https://github.com/your-username/chromex-down-pdf.git
cd chromex-down-pdf
```

### Bước 2: Tạo icon cho extension

Bạn cần tạo thư mục `icons` và thêm 3 file icon với kích thước:
- `icon16.png` (16×16px)
- `icon48.png` (48×48px)  
- `icon128.png` (128×128px)

**Cách nhanh**: Bạn có thể tạo icon đơn giản bằng các công cụ online như:
- [Favicon Generator](https://favicon.io/)
- [Icon Generator](https://www.iconsgenerator.com/)
- Hoặc sử dụng bất kỳ ảnh PNG nào có kích thước phù hợp

### Bước 3: Load extension vào Chrome

1. Mở Chrome và truy cập `chrome://extensions/`
2. Bật **Developer mode** (góc trên bên phải)
3. Click nút **Load unpacked**
4. Chọn thư mục `chromex-down-pdf`
5. Extension sẽ xuất hiện trong danh sách

## 📖 Hướng dẫn sử dụng

### Lưu toàn bộ trang web

1. **Mở trang web** bạn muốn lưu PDF
2. **Click vào icon extension** trên thanh công cụ Chrome
3. **Click nút "Lưu PDF Mobile"**
4. **Đợi quá trình xử lý**:
   - Chuyển sang chế độ mobile
   - Tự động cuộn trang
   - Tạo PDF
5. **Chọn nơi lưu file** khi hộp thoại Save As xuất hiện
6. **Hoàn tất!** File PDF đã được lưu với tên `[tên-trang]-mobile.pdf`

### Lưu phần text đã chọn (Selection)

1. **Bôi đen/chọn** đoạn text hoặc nội dung bạn muốn lưu
2. **Click vào icon extension** (popup sẽ hiển thị "Lưu PDF (Selection)")
3. **Click nút** để tạo PDF
4. **PDF sẽ chỉ chứa** phần nội dung bạn đã chọn
5. **Lưu ý**: Khi có selection, extension sẽ:
   - ✅ Giữ nguyên viewport hiện tại (không chuyển mobile view)
   - ✅ Bỏ qua auto-scroll (không cần thiết)
   - ✅ Tạo PDF với kích thước tự động theo nội dung selection
6. File sẽ được lưu với tên `[tên-trang]-selection.pdf`

### Lưu PDF từ filtered images

1. **Mở extension popup**
2. **Nhập keyword** vào field "Image Path Filter"
   - Ví dụ: `cdn.example.com`, `product`, `images/large`
   - Keyword sẽ được tìm trong `src` của tất cả images
3. **Click nút "Lưu PDF Mobile"**
4. Extension sẽ:
   - ✅ Tìm tất cả images có src chứa keyword
   - ✅ **Tự động download từng image về** (dưới dạng data URL)
   - ✅ **Resize images**: Width tối đa 700px (giữ đúng tỉ lệ)
   - ✅ **Compress images**: Sử dụng JPEG với quality 0.85 để giảm kích thước
   - ✅ Tạo PDF từ các images đã optimize
   - ✅ Giữ nguyên viewport hiện tại (không chuyển mobile view)
   - ✅ Bỏ qua auto-scroll
5. **Lưu ý**: 
   - Keyword sẽ được **lưu tự động** và sử dụng lại cho tất cả trang web khác
   - Extension sẽ hiển thị progress khi đang download images
   - Nếu image bị CORS block, sẽ skip qua image đó
   - PNG với transparency sẽ được giữ nguyên format, các ảnh khác convert sang JPEG
6. File sẽ được lưu với tên `[tên-trang]-filtered-images.pdf`
7. Mỗi image sẽ có caption hiển thị kích thước và URL gốc (vd: `500x300 - https://...`)

**Tip**: Để xóa filter, chỉ cần xóa trống field "Image Path Filter"

## ⚙️ Cấu hình

### Thay đổi kích thước mobile

Mở file [background.js](background.js) và chỉnh sửa `MOBILE_CONFIG`:

```javascript
const MOBILE_CONFIG = {
  width: 375,        // Chiều rộng (px)
  height: 812,       // Chiều cao (px)
  deviceScaleFactor: 3,  // Độ phân giải màn hình
  mobile: true,
  userAgent: '...'   // User-Agent string
};
```

### Thay đổi Image Filter settings

Mở file [background.js](background.js) và tìm function `prepareFilteredImagesContent`, chỉnh sửa các constants:

```javascript
const MAX_WIDTH = 700;  // Width tối đa cho images (px)
const IMAGE_QUALITY = 0.85;  // JPEG quality (0-1)
// 0.85 = high quality với compression tốt
// 0.6-0.7 = medium quality, file size nhỏ hơn
// 0.9-1.0 = very high quality, file size lớn hơn
```

**Lưu ý**: 
- Giảm `MAX_WIDTH` → file PDF nhỏ hơn nhưng ảnh blur hơn
- Giảm `IMAGE_QUALITY` → file PDF nhỏ hơn nhưng ảnh có artifacts
- Tăng cả 2 → file PDF lớn hơn nhưng ảnh sắc nét hơn

**Các kích thước phổ biến:**
- iPhone X/11/12: 375×812px
- iPhone 8: 375×667px
- iPhone 14 Pro Max: 430×932px
- Samsung Galaxy S21: 360×800px

### Tùy chỉnh PDF

Mở file [background.js](background.js) và chỉnh sửa `PDF_CONFIG`:

```javascript
const PDF_CONFIG = {
  landscape: false,      // true = ngang, false = dọc
  printBackground: true, // In màu nền
  scale: 1,             // Tỷ lệ zoom (0.1 - 2)
  paperWidth: 8.27,     // Chiều rộng giấy (inch)
  paperHeight: 11.69,   // Chiều cao giấy (inch)
  // ... các tham số khác
};
```

## 🔒 Quyền riêng tư & Bảo mật

Extension này yêu cầu các quyền sau:

- **activeTab**: Truy cập tab đang mở để đọc nội dung
- **scripting**: Inject script để cuộn trang và ẩn phần tử
- **debugger**: Can thiệp sâu để mô phỏng thiết bị mobile
- **downloads**: Tải file PDF về máy
- **storage**: Lưu Image Path Filter để tái sử dụng

⚠️ **Lưu ý**: Khi extension sử dụng Debugger API, Chrome sẽ hiển thị banner cảnh báo ở đầu trang. Đây là tính năng bảo mật mặc định và hoàn toàn bình thường.

**Extension KHÔNG**:
- Thu thập dữ liệu cá nhân
- Gửi thông tin ra bên ngoài
- Lưu trữ lịch sử duyệt web (chỉ lưu Image Filter preference)
- Chứa mã độc hay quảng cáo

## 🐛 Xử lý lỗi

### Lỗi: "Không thể kết nối debugger"

**Nguyên nhân**: Tab đang mở một trang hệ thống hoặc đã có debugger khác kết nối.

**Giải pháp**:
- Đóng DevTools nếu đang mở
- Không sử dụng trên trang `chrome://`, `edge://`
- Tải lại trang web và thử lại

### Lỗi: "Không thể tạo PDF"

**Nguyên nhân**: Trang web có cơ chế bảo vệ hoặc tải quá chậm.

**Giải pháp**:
- Đợi trang web tải hoàn toàn
- Tắt các extension chặn quảng cáo có thể gây xung đột
- Thử lại với một trang web khác

### PDF bị thiếu nội dung

**Nguyên nhân**: Lazy loading chưa tải hết nội dung.

**Giải pháp**:
- Tăng thời gian delay trong hàm `autoScroll()` (file [background.js](background.js#L266))
- Cuộn thủ công trước khi nhấn nút lưu PDF

### Lỗi: "Không download được image nào" khi dùng Image Filter

**Nguyên nhân**: Images bị chặn bởi CORS (Cross-Origin Resource Sharing).

**Giải pháp**:
- Một số images từ CDN/domain khác có thể bị CORS block
- Extension sẽ tự động skip những images bị block và tiếp tục với các images khác
- Nếu tất cả images đều bị block:
  - Kiểm tra xem images có thực sự tồn tại không (inspect element)
  - Thử với keyword khác để filter images từ cùng domain
  - Mở DevTools Console để xem error details
- **Workaround**: Disable web security trong Chrome (chỉ dùng cho testing):
  - Đóng tất cả Chrome windows
  - Mở Terminal/CMD và chạy Chrome với flag: `--disable-web-security --user-data-dir=/tmp/chrome`
  - **Cảnh báo**: Chỉ dùng cho testing, không dùng để browse web bình thường

## 📝 Cấu trúc thư mục

```
chromex-down-pdf/
├── manifest.json       # Cấu hình extension
├── background.js       # Logic chính (Service Worker)
├── popup.html          # Giao diện popup
├── popup.js            # Xử lý sự kiện popup
├── styles.css          # Style cho popup
├── icons/              # Thư mục chứa icon
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md           # File này
```

## 🤝 Đóng góp

Mọi đóng góp đều được hoan nghênh! Hãy tạo Pull Request hoặc Issues nếu bạn:
- Phát hiện lỗi
- Có ý tưởng tính năng mới
- Muốn cải thiện code/tài liệu

## 📄 License

MIT License - Xem file [LICENSE](LICENSE) để biết thêm chi tiết.

## 💡 Gợi ý sử dụng

- **Lưu bài viết blog** để đọc offline trên điện thoại
- **Archive trang web** quan trọng với giao diện mobile
- **Tạo tài liệu** từ trang responsive
- **Chia sẻ nội dung** dưới dạng PDF với định dạng mobile-friendly

## ⚠️ Giới hạn

- Không hoạt động trên trang hệ thống (`chrome://`, `edge://`)
- Một số trang web có bảo vệ CSP có thể không cho phép inject script
- Trang web phức tạp (nhiều JavaScript) có thể mất nhiều thời gian xử lý

## 🙏 Credits

Được phát triển với ❤️ sử dụng:
- [Chrome Extensions Documentation](https://developer.chrome.com/docs/extensions/)
- [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/)

---

**Made with ❤️ in Vietnam** 🇻🇳

