// background.js - Service Worker chứa logic chính của extension

// Cấu hình thiết bị mobile (iPhone X)
const MOBILE_CONFIG = {
  width: 375,
  height: 812,
  deviceScaleFactor: 3,
  mobile: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
};

// Cấu hình PDF (chiều cao tự động theo nội dung)
const PDF_CONFIG = {
  landscape: false,
  displayHeaderFooter: false,
  printBackground: true,
  scale: 1,
  paperWidth: 8.27, // A4 width in inches
  // Không đặt paperHeight để tự động theo chiều cao nội dung
  marginTop: 0,
  marginBottom: 0,
  marginLeft: 0,
  marginRight: 0,
  preferCSSPageSize: true // Cho phép CSS điều chỉnh kích thước trang
};

// Lắng nghe message từ popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveMobilePDF') {
    // Xử lý bất đồng bộ
    handleSaveMobilePDF(request.tabId, request.tabTitle)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('Lỗi khi lưu PDF:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    // Trả về true để giữ kênh message mở cho sendResponse bất đồng bộ
    return true;
  }
});

/**
 * Hàm chính xử lý quá trình lưu PDF
 * @param {number} tabId - ID của tab hiện tại
 * @param {string} tabTitle - Tiêu đề của trang web
 */
async function handleSaveMobilePDF(tabId, tabTitle) {
  const debuggeeId = { tabId: tabId };
  
  try {
    console.log('Bắt đầu quá trình lưu PDF cho tab:', tabId);
    
    // Bước 1: Kết nối debugger
    await attachDebugger(debuggeeId);
    console.log('✓ Đã kết nối debugger');
    
    // Bước 2: Bật các domain cần thiết (Emulation không cần enable)
    await sendDebuggerCommand(debuggeeId, 'Page.enable');
    await sendDebuggerCommand(debuggeeId, 'Network.enable');
    console.log('✓ Đã bật các domain');
    
    // Bước 3: Thiết lập mobile emulation
    await setupMobileEmulation(debuggeeId);
    console.log('✓ Đã thiết lập mobile view');
    
    // Bước 4: Đợi trang tải lại với user-agent mới
    await delay(2000);
    
    // Bước 5: Cuộn trang để kích hoạt lazy loading (tự động đợi đến khi ổn định)
    await autoScroll(debuggeeId, tabId);
    console.log('✓ Đã cuộn trang');
    
    // Bước 6: Đợi tất cả images load xong
    await waitForImages(tabId);
    console.log('✓ Đã tải images');
    
    // Bước 7: Đợi layout ổn định (1 giây là đủ vì đã scroll xong)
    await delay(1000);
    
    // Bước 8: Ẩn các phần tử gây phiền nhiễu (tùy chọn)
    await hideAnnoyingElements(debuggeeId, tabId);
    console.log('✓ Đã ẩn phần tử phiền nhiễu');
    
    // Bước 9: Inject CSS để ngăn phân trang
    await injectNoPrintBreakCSS(tabId);
    console.log('✓ Đã inject CSS ngăn phân trang');
    
    // Bước 10: Tạo PDF (1 trang dài liên tục)
    const pdfData = await generatePDF(debuggeeId, tabId);
    console.log('✓ Đã tạo PDF');
    
    // Bước 11: Tải file PDF về
    await downloadPDF(pdfData, tabTitle);
    console.log('✓ Đã tải PDF');
    
  } catch (error) {
    console.error('Lỗi trong quá trình xử lý:', error);
    throw error;
  } finally {
    // Luôn luôn detach debugger để trả lại trạng thái bình thường
    try {
      await detachDebugger(debuggeeId);
      console.log('✓ Đã ngắt kết nối debugger');
    } catch (e) {
      console.warn('Không thể detach debugger:', e);
    }
  }
}

/**
 * Kết nối debugger với tab
 * @param {Object} debuggeeId - Target debuggee
 */
function attachDebugger(debuggeeId) {
  return new Promise((resolve, reject) => {
    chrome.debugger.attach(debuggeeId, '1.3', () => {
      if (chrome.runtime.lastError) {
        reject(new Error('Không thể kết nối debugger: ' + chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

/**
 * Ngắt kết nối debugger
 * @param {Object} debuggeeId - Target debuggee
 */
function detachDebugger(debuggeeId) {
  return new Promise((resolve, reject) => {
    chrome.debugger.detach(debuggeeId, () => {
      if (chrome.runtime.lastError) {
        // Bỏ qua lỗi nếu debugger đã bị detach
        console.warn('Detach warning:', chrome.runtime.lastError.message);
      }
      resolve();
    });
  });
}

/**
 * Gửi lệnh đến debugger
 * @param {Object} debuggeeId - Target debuggee
 * @param {string} method - Tên method của Chrome DevTools Protocol
 * @param {Object} params - Tham số của method
 */
function sendDebuggerCommand(debuggeeId, method, params = {}) {
  return new Promise((resolve, reject) => {
    chrome.debugger.sendCommand(debuggeeId, method, params, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(`Lỗi khi gọi ${method}: ` + chrome.runtime.lastError.message));
      } else {
        resolve(result);
      }
    });
  });
}

/**
 * Thiết lập mobile emulation
 * @param {Object} debuggeeId - Target debuggee
 */
async function setupMobileEmulation(debuggeeId) {
  // Thiết lập Device Metrics
  await sendDebuggerCommand(debuggeeId, 'Emulation.setDeviceMetricsOverride', {
    width: MOBILE_CONFIG.width,
    height: MOBILE_CONFIG.height,
    deviceScaleFactor: MOBILE_CONFIG.deviceScaleFactor,
    mobile: MOBILE_CONFIG.mobile
  });
  
  // Thiết lập User Agent
  await sendDebuggerCommand(debuggeeId, 'Network.setUserAgentOverride', {
    userAgent: MOBILE_CONFIG.userAgent
  });
  
  // Thiết lập Touch Emulation
  await sendDebuggerCommand(debuggeeId, 'Emulation.setTouchEmulationEnabled', {
    enabled: true
  });
}

/**
 * Tự động cuộn trang từ đầu đến cuối để kích hoạt lazy loading
 * Logic: Mỗi 100ms scroll 500px, nếu trong 4s chiều cao không đổi thì dừng
 * @param {Object} debuggeeId - Target debuggee
 * @param {number} tabId - ID của tab
 */
async function autoScroll(debuggeeId, tabId) {
  // Inject script để cuộn trang với logic thông minh
  const scrollScript = `
    (function() {
      return new Promise((resolve) => {
        let lastScrollHeight = document.body.scrollHeight;
        let lastChangeTime = Date.now();
        const scrollDistance = 500; // Cuộn 500px mỗi lần
        const scrollInterval = 100; // Cuộn mỗi 100ms
        const noChangeTimeout = 4000; // Nếu 4s không đổi chiều cao thì dừng
        
        const timer = setInterval(() => {
          // Scroll thêm 500px
          window.scrollBy(0, scrollDistance);
          
          // Kiểm tra chiều cao hiện tại
          const currentScrollHeight = document.body.scrollHeight;
          
          // Nếu chiều cao thay đổi, cập nhật thời gian
          if (currentScrollHeight > lastScrollHeight) {
            lastScrollHeight = currentScrollHeight;
            lastChangeTime = Date.now();
          }
          
          // Kiểm tra xem đã 4s không đổi chiều cao chưa
          const timeSinceLastChange = Date.now() - lastChangeTime;
          if (timeSinceLastChange >= noChangeTimeout) {
            clearInterval(timer);
            // Cuộn về đầu trang
            window.scrollTo(0, 0);
            console.log('Auto-scroll hoàn tất: Chiều cao không đổi trong 4s');
            resolve();
          }
          
          // Kiểm tra xem đã scroll đến cuối chưa (backup check)
          const scrolledToBottom = (window.innerHeight + window.scrollY) >= document.body.scrollHeight;
          if (scrolledToBottom && timeSinceLastChange >= 1000) {
            clearInterval(timer);
            // Cuộn về đầu trang
            window.scrollTo(0, 0);
            console.log('Auto-scroll hoàn tất: Đã đến cuối trang');
            resolve();
          }
        }, scrollInterval);
        
        // Timeout tối đa 60 giây để tránh infinite loop
        setTimeout(() => {
          clearInterval(timer);
          window.scrollTo(0, 0);
          console.log('Auto-scroll timeout sau 60s');
          resolve();
        }, 60000);
      });
    })();
  `;

  try {
    // Thực thi script cuộn
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: new Function('return ' + scrollScript)
    });
    
    // Không cần delay riêng vì script đã tự động đợi
    console.log('Script auto-scroll đã hoàn thành');
  } catch (error) {
    console.warn('Không thể cuộn trang:', error);
    // Tiếp tục ngay cả khi cuộn thất bại
  }
}

/**
 * Đợi tất cả hình ảnh được tải hoàn toàn
 * @param {number} tabId - ID của tab
 */
async function waitForImages(tabId) {
  const waitScript = `
    (function() {
      return new Promise((resolve) => {
        // Lấy tất cả các thẻ img
        const images = Array.from(document.querySelectorAll('img'));
        
        if (images.length === 0) {
          resolve();
          return;
        }
        
        let loadedCount = 0;
        const totalImages = images.length;
        
        // Hàm kiểm tra khi image load xong
        const checkComplete = () => {
          loadedCount++;
          if (loadedCount >= totalImages) {
            resolve();
          }
        };
        
        // Đợi từng image
        images.forEach(img => {
          if (img.complete && img.naturalHeight !== 0) {
            // Image đã load rồi
            checkComplete();
          } else {
            // Đợi image load
            img.onload = checkComplete;
            img.onerror = checkComplete; // Kể cả khi lỗi cũng tiếp tục
            
            // Force reload nếu chưa có src
            if (!img.src && img.dataset.src) {
              img.src = img.dataset.src;
            }
            if (!img.src && img.dataset.lazySrc) {
              img.src = img.dataset.lazySrc;
            }
          }
        });
        
        // Timeout sau 10 giây để không chờ mãi
        setTimeout(() => {
          resolve();
        }, 10000);
      });
    })();
  `;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: new Function('return ' + waitScript)
    });
  } catch (error) {
    console.warn('Không thể đợi images:', error);
    // Tiếp tục ngay cả khi có lỗi
  }
}

/**
 * Ẩn các phần tử gây phiền nhiễu khi in
 * @param {Object} debuggeeId - Target debuggee
 * @param {number} tabId - ID của tab
 */
async function hideAnnoyingElements(debuggeeId, tabId) {
  const hideScript = `
    (function() {
      // Ẩn các phần tử fixed/sticky có thể gây lỗi
      const selectors = [
        'header[style*="fixed"]',
        'div[style*="fixed"]',
        'nav[style*="fixed"]',
        '.fixed-header',
        '.sticky-header',
        '.floating-button',
        '.chat-widget',
        '.cookie-banner',
        '[class*="sticky"]',
        '[class*="fixed"]'
      ];
      
      selectors.forEach(selector => {
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach(el => {
            // Kiểm tra nếu thực sự là position fixed/sticky
            const style = window.getComputedStyle(el);
            if (style.position === 'fixed' || style.position === 'sticky') {
              el.style.display = 'none';
            }
          });
        } catch (e) {
          // Bỏ qua lỗi selector không hợp lệ
        }
      });
    })();
  `;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: new Function(hideScript)
    });
  } catch (error) {
    console.warn('Không thể ẩn phần tử:', error);
    // Tiếp tục ngay cả khi ẩn thất bại
  }
}

/**
 * Inject CSS để ngăn phân trang khi in PDF
 * @param {number} tabId - ID của tab
 */
async function injectNoPrintBreakCSS(tabId) {
  const cssScript = `
    (function() {
      // Tạo style tag với CSS ngăn page break - FORCE 1 TRANG DUY NHẤT
      const style = document.createElement('style');
      style.id = 'no-print-break-css';
      style.textContent = \`
        @media print {
          /* FORCE không phân trang cho MỌI phần tử */
          *,
          *::before,
          *::after {
            page-break-before: avoid !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            break-before: avoid-page !important;
            break-after: avoid-page !important;
            break-inside: avoid !important;
            orphans: 10000 !important;
            widows: 10000 !important;
          }
          
          /* HTML và Body phải được set đúng */
          html {
            height: auto !important;
            overflow: visible !important;
            page-break-before: avoid !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
          }
          
          body {
            height: auto !important;
            overflow: visible !important;
            page-break-before: avoid !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
            display: block !important;
            position: relative !important;
          }
          
          /* Ngăn page break cho các container chính */
          main, article, section, div, header, footer, nav, aside {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          
          /* Loại bỏ mọi @page rules của trang */
          @page {
            size: auto;
            margin: 0mm;
            padding: 0mm;
          }
          
          /* QUAN TRỌNG: Force tất cả content vào 1 block */
          body > * {
            page-break-before: avoid !important;
            page-break-after: avoid !important;
          }
        }
      \`;
      
      // Thêm vào head với priority cao nhất
      if (document.head) {
        document.head.insertBefore(style, document.head.firstChild);
      } else {
        document.documentElement.appendChild(style);
      }
      console.log('✓ CSS Force 1 trang đã được inject với priority cao nhất');
    })();
  `;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: new Function(cssScript)
    });
  } catch (error) {
    console.warn('Không thể inject CSS:', error);
    // Tiếp tục ngay cả khi inject thất bại
  }
}


/**
 * Tạo file PDF từ trang hiện tại (1 trang dài liên tục)
 * @param {Object} debuggeeId - Target debuggee
 * @param {number} tabId - ID của tab
 * @returns {Promise<string>} Base64 PDF data
 */
async function generatePDF(debuggeeId, tabId) {
  try {
    // Lấy chiều cao thực tế của trang web
    const pageHeight = await getPageHeight(tabId);
    console.log(`Chiều cao trang: ${pageHeight}px`);
    
    // Chiều rộng: 375px mobile = ~3.9 inches (96 DPI)
    const paperWidthInches = MOBILE_CONFIG.width / 96;
    
    // Chiều cao: Dùng giá trị CỰC LỚN để đảm bảo 1 trang duy nhất
    // Chrome giới hạn khoảng 200 inches, nhưng ta dùng giá trị tính toán thực tế
    // + thêm buffer 20% để chắc chắn không bị cắt
    let paperHeightInches = (pageHeight * 1.2) / 96;
    
    // Đảm bảo chiều cao tối thiểu 11 inches (tránh lỗi nếu trang quá ngắn)
    if (paperHeightInches < 11) {
      paperHeightInches = 11;
    }
    
    // Giới hạn tối đa 200 inches (giới hạn của Chrome)
    if (paperHeightInches > 200) {
      console.warn(`Chiều cao ${paperHeightInches}" vượt giới hạn, giảm về 200"`);
      paperHeightInches = 200;
    }
    
    const pdfConfig = {
      landscape: false,
      displayHeaderFooter: false,
      printBackground: true,
      scale: 1,
      paperWidth: paperWidthInches,
      paperHeight: paperHeightInches,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      preferCSSPageSize: false, // QUAN TRỌNG: Dùng kích thước của mình
      pageRanges: '' // In tất cả - đảm bảo không bị giới hạn
    };
    
    console.log(`Kích thước PDF: ${paperWidthInches.toFixed(2)}" x ${paperHeightInches.toFixed(2)}" (từ ${pageHeight}px)`);
    
    const result = await sendDebuggerCommand(debuggeeId, 'Page.printToPDF', pdfConfig);
    
    if (!result.data) {
      throw new Error('Không nhận được dữ liệu PDF');
    }
    
    return result.data; // Trả về data dạng base64
  } catch (error) {
    throw new Error('Không thể tạo PDF: ' + error.message);
  }
}

/**
 * Lấy chiều cao thực tế của trang web
 * @param {number} tabId - ID của tab
 * @returns {Promise<number>} Chiều cao tính bằng pixel
 */
async function getPageHeight(tabId) {
  const heightScript = `
    (function() {
      // Lấy chiều cao thực tế của document
      const body = document.body;
      const html = document.documentElement;
      
      const height = Math.max(
        body.scrollHeight,
        body.offsetHeight,
        html.clientHeight,
        html.scrollHeight,
        html.offsetHeight
      );
      
      return height;
    })();
  `;
  
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: new Function('return ' + heightScript)
    });
    
    if (results && results[0] && results[0].result) {
      return results[0].result;
    }
    
    // Nếu không lấy được, dùng giá trị mặc định
    return 3000; // Default 3000px
  } catch (error) {
    console.warn('Không thể lấy chiều cao trang:', error);
    return 3000; // Default 3000px
  }
}

/**
 * Tải file PDF về máy
 * @param {string} pdfData - Base64 PDF data
 * @param {string} pageTitle - Tiêu đề trang web
 */
async function downloadPDF(pdfData, pageTitle) {
  // Tạo tên file từ tiêu đề trang (loại bỏ ký tự đặc biệt)
  const sanitizedTitle = pageTitle
    .replace(/[^a-zA-Z0-9\s\-_]/g, '') // Loại bỏ ký tự đặc biệt
    .replace(/\s+/g, '-') // Thay khoảng trắng bằng dấu gạch ngang
    .toLowerCase()
    .substring(0, 50); // Giới hạn độ dài tên file
  
  const filename = `${sanitizedTitle || 'page'}-mobile.pdf`;
  
  // Tạo data URL từ base64 (Service Worker không hỗ trợ Blob/URL.createObjectURL)
  const dataUrl = `data:application/pdf;base64,${pdfData}`;
  
  // Tải file xuống
  return new Promise((resolve, reject) => {
    chrome.downloads.download(
      {
        url: dataUrl,
        filename: filename,
        saveAs: true // Cho phép người dùng chọn nơi lưu
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          reject(new Error('Không thể tải file: ' + chrome.runtime.lastError.message));
        } else {
          console.log('Download ID:', downloadId);
          resolve();
        }
      }
    );
  });
}

/**
 * Hàm delay đơn giản
 * @param {number} ms - Số milliseconds cần đợi
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Xử lý khi debugger bị detach bởi người dùng hoặc hệ thống
chrome.debugger.onDetach.addListener((source, reason) => {
  console.log('Debugger đã bị ngắt kết nối:', reason);
  if (reason === 'canceled_by_user') {
    console.log('Người dùng đã hủy debugger');
  }
});
