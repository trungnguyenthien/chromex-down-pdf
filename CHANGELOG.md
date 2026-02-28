# Changelog

Tất cả những thay đổi quan trọng của dự án sẽ được ghi lại trong file này.

## [1.0.0] - 2026-03-01

### ✨ Tính năng mới
- 📱 Chuyển đổi trang web sang giao diện mobile (375×812px - iPhone X)
- 📄 Xuất PDF chất lượng cao với định dạng A4
- 🔄 Auto-scroll để kích hoạt lazy loading
- 🎯 Tự động ẩn phần tử gây phiền nhiễu (fixed header, chat, ads)
- 💾 Tải xuống PDF với tên file tự động từ tiêu đề trang
- 🛡️ Xử lý lỗi toàn diện

### 🛠️ Kỹ thuật
- Sử dụng Manifest V3
- Chrome Debugger API để emulation
- Chrome DevTools Protocol cho PDF export
- Service Worker architecture
- User-Agent override cho mobile

### 📝 Tài liệu
- README.md đầy đủ bằng tiếng Việt
- Hướng dẫn cài đặt chi tiết
- Hướng dẫn xử lý lỗi
- Code comments bằng tiếng Việt

---

## Định dạng

Format dựa trên [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)

### Các loại thay đổi:
- `Added` - Tính năng mới
- `Changed` - Thay đổi trong tính năng hiện có  
- `Deprecated` - Tính năng sắp bị loại bỏ
- `Removed` - Tính năng đã bị loại bỏ
- `Fixed` - Sửa lỗi
- `Security` - Bảo mật
