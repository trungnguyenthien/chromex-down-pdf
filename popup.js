// popup.js - Xử lý giao diện popup và giao tiếp với background script

// Lấy các phần tử DOM
const savePdfBtn = document.getElementById('savePdfBtn');
const statusDiv = document.getElementById('status');
const imageFilterInput = document.getElementById('imageFilter');

// Load image filter từ storage khi mở popup
(async function loadImageFilter() {
  try {
    const result = await chrome.storage.sync.get(['imagePathFilter']);
    if (result.imagePathFilter) {
      imageFilterInput.value = result.imagePathFilter;
    }
  } catch (error) {
    console.log('Không thể load image filter:', error);
  }
})();

// Lưu image filter vào storage khi thay đổi
imageFilterInput.addEventListener('input', async () => {
  try {
    await chrome.storage.sync.set({ imagePathFilter: imageFilterInput.value });
  } catch (error) {
    console.log('Không thể lưu image filter:', error);
  }
});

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
        tabTitle: tab.title,
        imagePathFilter: imageFilterInput.value.trim()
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
        const hasFilter = imageFilterInput.value.trim().length > 0;
        if (hasFilter) {
          showStatus('🖼️ Đang tìm và tải images về...', 'processing');
        } else {
          showStatus('📜 Đang cuộn trang và tải nội dung...', 'processing');
        }
      }
    }, 2000);

    setTimeout(() => {
      if (savePdfBtn.disabled) {
        showStatus('📄 Đang tạo file PDF...', 'processing');
      }
    }, 5000);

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

// Kiểm tra xem có text selection không khi mở popup
(async function checkForSelection() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) {
          return false;
        }
        
        // Kiểm tra có text selection
        const hasText = selection.toString().trim().length > 0;
        if (hasText) {
          return true;
        }
        
        // Kiểm tra có selection elements (như images, divs, etc.)
        try {
          const range = selection.getRangeAt(0);
          const fragment = range.cloneContents();
          
          // Kiểm tra fragment có chứa elements không
          const hasElements = fragment.children && fragment.children.length > 0;
          const hasChildNodes = fragment.childNodes && fragment.childNodes.length > 0;
          
          return hasElements || hasChildNodes;
        } catch (e) {
          return false;
        }
      }
    });
    
    if (results && results[0] && results[0].result) {
      // Có selection - cập nhật text của button
      const btnSpan = savePdfBtn.querySelector('span');
      if (btnSpan) {
        btnSpan.textContent = 'Lưu PDF (Selection)';
      }
      
      // Hiển thị thông báo
      showStatus('✨ Phát hiện selection - sẽ tạo PDF cho phần đã chọn (không chuyển mobile view)', 'success');
      setTimeout(() => hideStatus(), 3000);
    }
  } catch (error) {
    console.log('Không thể kiểm tra selection:', error);
  }
})();
