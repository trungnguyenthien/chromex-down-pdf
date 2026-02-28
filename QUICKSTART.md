# 🚀 Hướng dẫn Cài đặt Nhanh

## Bước 1: Clone hoặc tải project

```bash
git clone https://github.com/your-username/chromex-down-pdf.git
cd chromex-down-pdf
```

Hoặc tải file ZIP và giải nén.

## Bước 2: Tạo icon (QUAN TRỌNG!)

Extension cần 3 file icon. Cách nhanh nhất:

1. Vào https://favicon.io/emoji-favicons/
2. Chọn emoji 📱 hoặc 📄
3. Click **Download**
4. Giải nén file tải về
5. Copy 3 file vào thư mục `icons/`:
   - Đổi tên `android-chrome-512x512.png` → `icon128.png`
   - Đổi tên `favicon-32x32.png` → `icon48.png`
   - Đổi tên `favicon-16x16.png` → `icon16.png`

**Hoặc tạo bằng AI:**
- Vào https://www.canva.com/
- Tạo design 128×128px với text "PDF"
- Export 3 size: 128px, 48px, 16px

## Bước 3: Load vào Chrome

1. Mở Chrome → Gõ `chrome://extensions/` trên thanh địa chỉ
2. Bật **Developer mode** (góc trên phải)
3. Click **Load unpacked**
4. Chọn thư mục `chromex-down-pdf`
5. Xong! Icon extension xuất hiện trên thanh công cụ

## Bước 4: Sử dụng

1. Mở bất kỳ trang web nào
2. Click icon extension
3. Click nút **"Lưu PDF Mobile"**
4. Đợi 5-10 giây
5. Chọn nơi lưu file → Done!

## ⚠️ Lưu ý

- **KHÔNG dùng** trên trang `chrome://` hoặc `edge://`
- **CÓ THỂ** thấy banner cảnh báo debugger (bình thường)
- **NÊN** đợi trang web load xong trước khi export

## 🐛 Gặp lỗi?

**"Cannot attach debugger"**
→ Tải lại trang web và thử lại

**PDF bị trống**  
→ Đợi trang load lâu hơn trước khi click

**Icon không hiển thị**
→ Kiểm tra xem đã tạo đủ 3 file icon chưa

---

**Cần trợ giúp?** Đọc [README.md](README.md) đầy đủ hoặc tạo Issue.

🎉 **Chúc bạn sử dụng vui vẻ!**
