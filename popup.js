// popup.js - Xử lý giao diện popup và giao tiếp với background script

// Lấy các phần tử DOM
const savePdfBtn = document.getElementById('savePdfBtn');
const statusDiv = document.getElementById('status');

// Hàm hiển thị trạng thái
function showStatus(message, type = 'processing') {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.classList.remove('hidden');
}

// Hàm ẩn trạng thái
function hideStatus() {
  statusDiv.classList.add('hidden');
}

// Xử lý sự kiện click nút "Lưu PDF Mobile"
savePdfBtn.addEventListener('click', async () => {
  try {
    // Vô hiệu hóa nút để tránh click nhiều lần
    savePdfBtn.disabled = true;
    showStatus('⏳ Đang khởi tạo...', 'processing');

    // Lấy thông tin tab hiện tại
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      throw new Error('Không tìm thấy tab hiện tại');
    }

    // Kiểm tra URL hợp lệ (không phải chrome://, edge://, v.v.)
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
      throw new Error('Không thể chụp PDF từ trang hệ thống của trình duyệt');
    }

    // Gửi message đến background script để bắt đầu quá trình
    chrome.runtime.sendMessage(
      { 
        action: 'saveMobilePDF', 
        tabId: tab.id,
        tabUrl: tab.url,
        tabTitle: tab.title 
      },
      (response) => {
        // Xử lý phản hồi từ background script
        if (chrome.runtime.lastError) {
          showStatus('❌ Lỗi: ' + chrome.runtime.lastError.message, 'error');
          savePdfBtn.disabled = false;
          return;
        }

        if (response && response.success) {
          showStatus('✅ Đã lưu PDF thành công!', 'success');
          // Tự động đóng popup sau 2 giây
          setTimeout(() => {
            window.close();
          }, 2000);
        } else {
          const errorMsg = response?.error || 'Có lỗi xảy ra';
          showStatus('❌ ' + errorMsg, 'error');
          savePdfBtn.disabled = false;
        }
      }
    );

    // Cập nhật trạng thái theo tiến trình
    setTimeout(() => {
      if (savePdfBtn.disabled) {
        showStatus('📱 Đang chuyển sang chế độ mobile...', 'processing');
      }
    }, 500);

    setTimeout(() => {
      if (savePdfBtn.disabled) {
        showStatus('📜 Đang cuộn trang và tải nội dung...', 'processing');
      }
    }, 2000);

    setTimeout(() => {
      if (savePdfBtn.disabled) {
        showStatus('📄 Đang tạo file PDF...', 'processing');
      }
    }, 4000);

  } catch (error) {
    console.error('Lỗi trong popup:', error);
    showStatus('❌ ' + error.message, 'error');
    savePdfBtn.disabled = false;
  }
});

// Lắng nghe message từ background script để cập nhật trạng thái theo thời gian thực
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateStatus') {
    showStatus(message.message, message.type || 'processing');
  }
});
