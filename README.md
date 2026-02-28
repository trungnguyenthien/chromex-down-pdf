# 📱 PDF Mobile Saver - Chrome Extension

Chrome Extension chuyên dụng để lưu trang web dưới dạng PDF với giao diện mobile (Responsive).

## ✨ Tính năng

- 📱 **Chuyển đổi Mobile View**: Tự động chuyển trang web sang giao diện smartphone (375×812px - iPhone X)
- 📄 **Xuất PDF chất lượng cao**: In PDF với định dạng A4, có nền và hình ảnh đầy đủ
- 🔄 **Lazy Loading**: Tự động cuộn trang để tải toàn bộ nội dung (ảnh, video)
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

1. **Mở trang web** bạn muốn lưu PDF
2. **Click vào icon extension** trên thanh công cụ Chrome
3. **Click nút "Lưu PDF Mobile"**
4. **Đợi quá trình xử lý**:
   - Chuyển sang chế độ mobile
   - Tự động cuộn trang
   - Tạo PDF
5. **Chọn nơi lưu file** khi hộp thoại Save As xuất hiện
6. **Hoàn tất!** File PDF đã được lưu với tên `[tên-trang]-mobile.pdf`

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

⚠️ **Lưu ý**: Khi extension sử dụng Debugger API, Chrome sẽ hiển thị banner cảnh báo ở đầu trang. Đây là tính năng bảo mật mặc định và hoàn toàn bình thường.

**Extension KHÔNG**:
- Thu thập dữ liệu cá nhân
- Gửi thông tin ra bên ngoài
- Lưu trữ lịch sử duyệt web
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

