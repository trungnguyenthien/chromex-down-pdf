// background.js - Service Worker chứa logic chính của extension

// Cấu hình thiết bị mobile (iPhone X - 375px width)
const MOBILE_CONFIG = {
  width: 375,
  height: 812,
  deviceScaleFactor: 3,
  mobile: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
};

// Lắng nghe message từ popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveMobilePDF') {
    // Xử lý bất đồng bộ
    handleSaveMobilePDF(request.tabId, request.tabTitle, request.imagePathFilter)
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
 * @param {string} imagePathFilter - Keyword để filter images (optional)
 */
async function handleSaveMobilePDF(tabId, tabTitle, imagePathFilter = '') {
  const debuggeeId = { tabId: tabId };
  
  try {
    console.log('Bắt đầu quá trình lưu PDF cho tab:', tabId);
    
    // Bước 1: Kiểm tra xem có image filter không
    const hasImageFilter = imagePathFilter && imagePathFilter.length > 0;
    
    // Bước 2: Kiểm tra xem có selection không (chỉ khi không có image filter)
    const hasSelection = hasImageFilter ? false : await checkSelection(tabId);
    
    console.log('✓ Image filter:', hasImageFilter ? imagePathFilter : 'none');
    console.log('✓ Selection detected:', hasSelection);
    
    // Bước 3: Kết nối debugger
    await attachDebugger(debuggeeId);
    console.log('✓ Đã kết nối debugger');
    
    // Bước 4: Bật các domain cần thiết
    await sendDebuggerCommand(debuggeeId, 'Page.enable');
    await sendDebuggerCommand(debuggeeId, 'Network.enable');
    console.log('✓ Đã bật các domain');
    
    // Nếu có image filter, tạo PDF từ filtered images
    if (hasImageFilter) {
      console.log('✓ Bỏ qua mobile emulation (có image filter)');
      
      // Chuẩn bị filtered images content
      await prepareFilteredImagesContent(tabId, imagePathFilter);
      console.log('✓ Đã chuẩn bị filtered images content');
      
      await delay(1000);
    }
    // Nếu KHÔNG có selection và không có image filter, thực hiện mobile emulation và toàn bộ flow
    else if (!hasSelection) {
      // Bước 4: Thiết lập mobile emulation
      await setupMobileEmulation(debuggeeId);
      console.log('✓ Đã thiết lập mobile view');
      
      // Bước 5: Đợi trang tải lại với user-agent mới
      await delay(2000);
      
      // Bước 6: Cuộn trang để kích hoạt lazy loading
      await autoScroll(tabId);
      console.log('✓ Đã cuộn trang');
      
      // Bước 7: Đợi tất cả images load xong
      await waitForImages(tabId);
      console.log('✓ Đã tải images');
      
      // Bước 8: Đợi layout ổn định
      await delay(2000);
      
      // Bước 9: Ẩn các phần tử gây phiền nhiễu
      await hideAnnoyingElements(tabId);
      console.log('✓ Đã ẩn phần tử phiền nhiễu');
      
      // Bước 10: Delay thêm để DOM ổn định
      await delay(1000);
    } else {
      // Có selection - bỏ qua mobile view, chỉ chuẩn bị selection content
      console.log('✓ Bỏ qua mobile emulation (có selection)');
      
      // Chuẩn bị selection content
      await prepareSelectionContent(tabId);
      console.log('✓ Đã chuẩn bị selection content');
      
      await delay(1000);
    }
    
    // Bước 11: Tạo PDF (filtered images, selection hoặc toàn trang)
    const pdfData = await generatePDFWithChrome(debuggeeId, tabId, hasSelection || hasImageFilter);
    console.log('✓ Đã tạo PDF');
    
    // Bước 12: Tải file PDF về
    await downloadPDF(pdfData, tabTitle, hasSelection, hasImageFilter);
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
  return new Promise((resolve) => {
    chrome.debugger.detach(debuggeeId, () => {
      if (chrome.runtime.lastError) {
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
 * Tự động cuộn trang - Mỗi 100ms scroll 500px, dừng khi 4s không tăng chiều cao
 * @param {number} tabId - ID của tab
 */
async function autoScroll(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: () => {
        return new Promise((resolve) => {
          let lastScrollHeight = document.body.scrollHeight;
          let lastChangeTime = Date.now();
          const scrollDistance = 500;
          const scrollInterval = 100;
          const noChangeTimeout = 4000;
          
          const timer = setInterval(() => {
            window.scrollBy(0, scrollDistance);
            const currentScrollHeight = document.body.scrollHeight;
            
            if (currentScrollHeight > lastScrollHeight) {
              lastScrollHeight = currentScrollHeight;
              lastChangeTime = Date.now();
            }
            
            const timeSinceLastChange = Date.now() - lastChangeTime;
            if (timeSinceLastChange >= noChangeTimeout) {
              clearInterval(timer);
              window.scrollTo(0, 0);
              console.log('Auto-scroll hoàn tất: Chiều cao không đổi trong 4s');
              resolve();
            }
            
            const scrolledToBottom = (window.innerHeight + window.scrollY) >= document.body.scrollHeight;
            if (scrolledToBottom && timeSinceLastChange >= 1000) {
              clearInterval(timer);
              window.scrollTo(0, 0);
              console.log('Auto-scroll hoàn tất: Đã đến cuối trang');
              resolve();
            }
          }, scrollInterval);
          
          setTimeout(() => {
            clearInterval(timer);
            window.scrollTo(0, 0);
            console.log('Auto-scroll timeout sau 60s');
            resolve();
          }, 60000);
        });
      }
    });
    
    console.log('Script auto-scroll đã hoàn thành');
  } catch (error) {
    console.warn('Không thể cuộn trang:', error);
  }
}

/**
 * Đợi tất cả hình ảnh được tải hoàn toàn
 * @param {number} tabId - ID của tab
 */
async function waitForImages(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: () => {
        return new Promise((resolve) => {
          const images = Array.from(document.querySelectorAll('img'));
          if (images.length === 0) {
            resolve();
            return;
          }
          
          let loadedCount = 0;
          const totalImages = images.length;
          const checkComplete = () => {
            loadedCount++;
            if (loadedCount >= totalImages) resolve();
          };
          
          images.forEach(img => {
            if (img.complete && img.naturalHeight !== 0) {
              checkComplete();
            } else {
              img.onload = checkComplete;
              img.onerror = checkComplete;
              if (!img.src && img.dataset.src) img.src = img.dataset.src;
              if (!img.src && img.dataset.lazySrc) img.src = img.dataset.lazySrc;
            }
          });
          
          setTimeout(() => resolve(), 10000);
        });
      }
    });
  } catch (error) {
    console.warn('Không thể đợi images:', error);
  }
}

/**
 * Chuẩn bị filtered images content (thay thế body bằng filtered images)
 * @param {number} tabId - ID của tab
 * @param {string} filterKeyword - Keyword để filter images
 */
async function prepareFilteredImagesContent(tabId, filterKeyword) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: async (keyword) => {
        // Tìm tất cả images có src chứa keyword
        const allImages = Array.from(document.querySelectorAll('img'));
        const filteredImageSrcs = [];
        
        allImages.forEach(img => {
          const src = img.src || img.getAttribute('src') || img.dataset.src || img.dataset.lazySrc || '';
          if (src && src.toLowerCase().includes(keyword.toLowerCase())) {
            // Chuyển về absolute URL
            try {
              const absoluteUrl = new URL(src, window.location.href).href;
              if (!filteredImageSrcs.includes(absoluteUrl)) {
                filteredImageSrcs.push(absoluteUrl);
              }
            } catch (e) {
              console.warn('Invalid image URL:', src);
            }
          }
        });
        
        if (filteredImageSrcs.length === 0) {
          console.warn('Không tìm thấy images nào có src chứa:', keyword);
          alert(`Không tìm thấy images nào có src chứa: "${keyword}"`);
          return;
        }
        
        console.log(`✓ Tìm thấy ${filteredImageSrcs.length} images với keyword:`, keyword);
        console.log('Đang tải images về...');
        
        // Download từng image về dưới dạng data URL
        const downloadedImages = [];
        const MAX_WIDTH = 700;  // Width tối đa
        const IMAGE_QUALITY = 1.0;  // JPEG quality (0-1), 0.85 = high quality với compression tốt
        
        for (let i = 0; i < filteredImageSrcs.length; i++) {
          const src = filteredImageSrcs[i];
          console.log(`Đang tải image ${i + 1}/${filteredImageSrcs.length}:`, src);
          
          try {
            // Fetch image
            const response = await fetch(src);
            if (!response.ok) {
              console.warn(`Failed to fetch image: ${src} (${response.status})`);
              continue;
            }
            
            // Convert to blob
            const blob = await response.blob();
            
            // Load image vào Image element để get dimensions
            const img = new Image();
            const imageLoadPromise = new Promise((resolve, reject) => {
              img.onload = resolve;
              img.onerror = reject;
            });
            
            img.src = URL.createObjectURL(blob);
            await imageLoadPromise;
            
            // Tính kích thước mới (giữ tỉ lệ)
            let width = img.width;
            let height = img.height;
            
            if (width > MAX_WIDTH) {
              const ratio = MAX_WIDTH / width;
              width = MAX_WIDTH;
              height = Math.round(height * ratio);
            }
            
            console.log(`Original: ${img.width}x${img.height}, Resized: ${width}x${height}`);
            
            // Tạo canvas để resize và compress
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            
            // Vẽ image lên canvas với kích thước mới
            ctx.drawImage(img, 0, 0, width, height);
            
            // Convert canvas sang data URL với compression
            // Sử dụng JPEG nếu không phải PNG transparent
            let dataUrl;
            if (blob.type === 'image/png') {
              // Kiểm tra xem PNG có transparency không
              const imageData = ctx.getImageData(0, 0, width, height);
              let hasAlpha = false;
              for (let i = 3; i < imageData.data.length; i += 4) {
                if (imageData.data[i] < 255) {
                  hasAlpha = true;
                  break;
                }
              }
              
              if (hasAlpha) {
                // Giữ PNG nếu có transparency
                dataUrl = canvas.toDataURL('image/png');
              } else {
                // Convert sang JPEG nếu không có transparency
                dataUrl = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
              }
            } else {
              // Convert tất cả sang JPEG với compression
              dataUrl = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
            }
            
            // Cleanup
            URL.revokeObjectURL(img.src);
            
            downloadedImages.push({
              dataUrl: dataUrl,
              originalSrc: src,
              dimensions: `${width}x${height}`
            });
            
            console.log(`✓ Đã tải và compress image ${i + 1}/${filteredImageSrcs.length}`);
          } catch (error) {
            console.warn(`Error downloading image ${src}:`, error);
          }
        }
        
        if (downloadedImages.length === 0) {
          console.warn('Không download được image nào');
          alert('Không download được image nào. Vui lòng kiểm tra CORS hoặc permissions.');
          return;
        }
        
        console.log(`✓ Đã download thành công ${downloadedImages.length}/${filteredImageSrcs.length} images`);
        
        // Tính chiều rộng hiện tại của viewport
        const viewportWidth = window.innerWidth;
        
        // Tạo wrapper chứa filtered images
        const wrapper = document.createElement('div');
        wrapper.style.cssText = `
          width: ${viewportWidth}px;
          margin: 0;
          padding: 20px;
          background: white;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 20px;
        `;
        
        // Tạo img elements từ downloaded data URLs
        downloadedImages.forEach((imgData, index) => {
          const img = document.createElement('img');
          img.src = imgData.dataUrl;
          img.style.cssText = `
            max-width: 100%;
            height: auto;
            display: block;
          `;
          img.alt = `Image ${index + 1}`;
          
          // Thêm caption với original URL và dimensions
          const caption = document.createElement('p');
          caption.textContent = `${imgData.dimensions} - ${imgData.originalSrc}`;
          caption.style.cssText = `
            font-size: 10px;
            color: #666;
            margin: -15px 0 0 0;
            word-break: break-all;
          `;
          
          wrapper.appendChild(img);
          wrapper.appendChild(caption);
        });
        
        // LƯU LẠI toàn bộ body HTML gốc
        window.__pdfOriginalBodyHTML__ = document.body.innerHTML;
        window.__pdfOriginalBodyStyle__ = document.body.style.cssText;
        
        // THAY THẾ hoàn toàn body content bằng wrapper
        document.body.innerHTML = '';
        document.body.style.cssText = 'margin: 0; padding: 0; background: white;';
        document.body.appendChild(wrapper);
        
        // Lưu flag và viewport width
        window.__pdfSelectionMode__ = true;
        window.__pdfViewportWidth__ = viewportWidth;
        
        console.log('✓ Filtered images content prepared, count:', downloadedImages.length, 'width:', viewportWidth);
      },
      args: [filterKeyword]
    });
    
    // Đợi thêm thời gian để images được render
    await delay(2000);
  } catch (error) {
    console.warn('Không thể chuẩn bị filtered images content:', error);
    throw error;
  }
}

/**
 * Chuẩn bị selection content (thay thế body bằng selection)
 * @param {number} tabId - ID của tab
 */
async function prepareSelectionContent(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: () => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        
        // Lấy range của selection
        const range = selection.getRangeAt(0);
        const fragment = range.cloneContents();
        
        // Tính chiều rộng hiện tại của viewport
        const viewportWidth = window.innerWidth;
        
        // Tạo wrapper chứa selection
        const wrapper = document.createElement('div');
        wrapper.style.cssText = `
          width: ${viewportWidth}px;
          margin: 0;
          padding: 20px;
          background: white;
          font-family: inherit;
          font-size: inherit;
          line-height: inherit;
          box-sizing: border-box;
        `;
        wrapper.appendChild(fragment);
        
        // LƯU LẠI toàn bộ body HTML gốc
        window.__pdfOriginalBodyHTML__ = document.body.innerHTML;
        window.__pdfOriginalBodyStyle__ = document.body.style.cssText;
        
        // THAY THẾ hoàn toàn body content bằng wrapper
        document.body.innerHTML = '';
        document.body.style.cssText = 'margin: 0; padding: 0; background: white;';
        document.body.appendChild(wrapper);
        
        // Lưu flag và viewport width
        window.__pdfSelectionMode__ = true;
        window.__pdfViewportWidth__ = viewportWidth;
        
        console.log('✓ Selection content prepared, wrapper height:', wrapper.offsetHeight, 'width:', viewportWidth);
      }
    });
  } catch (error) {
    console.warn('Không thể chuẩn bị selection content:', error);
  }
}

/**
 * Kiểm tra xem có text selection không
 * @param {number} tabId - ID của tab
 * @returns {Promise<boolean>} True nếu có selection
 */
async function checkSelection(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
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
          
          if (hasElements || hasChildNodes) {
            console.log('✓ Selection detected: elements/nodes');
            return true;
          }
        } catch (e) {
          console.log('Error checking selection range:', e);
        }
        
        return false;
      }
    });
    
    return results && results[0] && results[0].result;
  } catch (error) {
    console.warn('Không thể kiểm tra selection:', error);
    return false;
  }
}

/**
 * Ẩn các phần tử gây phiền nhiễu khi in
 * @param {number} tabId - ID của tab
 */
async function hideAnnoyingElements(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: () => {
        const selectors = [
          'header[style*="fixed"]', 'div[style*="fixed"]', 'nav[style*="fixed"]',
          '.fixed-header', '.sticky-header', '.floating-button',
          '.chat-widget', '.cookie-banner', '[class*="sticky"]', '[class*="fixed"]'
        ];
        
        selectors.forEach(selector => {
          try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
              const style = window.getComputedStyle(el);
              if (style.position === 'fixed' || style.position === 'sticky') {
                el.style.display = 'none';
              }
            });
          } catch (e) {}
        });
      }
    });
  } catch (error) {
    console.warn('Không thể ẩn phần tử:', error);
  }
}

/**
 * Tạo PDF bằng Chrome's printToPDF API với custom paper size (1 trang dài liên tục)
 * @param {Object} debuggeeId - Target debuggee
 * @param {number} tabId - ID của tab
 * @param {boolean} hasSelection - True nếu có text selection
 * @returns {Promise<string>} Base64 PDF data
 */
async function generatePDFWithChrome(debuggeeId, tabId, hasSelection = false) {
  try {
    // Nếu có selection, HTML đã được inject sẵn rồi, không cần làm gì thêm
    // Chỉ cần inject CSS cho full page mode
    if (!hasSelection) {
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        world: 'MAIN',
        func: () => {
          const style = document.createElement('style');
          style.id = '__pdf_print_style__';
          style.textContent = `
            @media print {
              * {
                page-break-before: avoid !important;
                page-break-after: avoid !important;
                page-break-inside: avoid !important;
                break-before: avoid !important;
                break-after: avoid !important;
                break-inside: avoid !important;
              }
              body {
                margin: 0 !important;
                padding: 0 !important;
              }
            }
          `;
          document.head.appendChild(style);
        }
      });
      
      await delay(500);
    }
    
    // Tính chiều cao thực tế của trang
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: () => {
        const body = document.body;
        const html = document.documentElement;
        
        // Nếu đang ở selection mode
        if (window.__pdfSelectionMode__) {
          const height = Math.max(body.scrollHeight, body.offsetHeight, 500);
          const width = window.__pdfViewportWidth__ || window.innerWidth;
          console.log('✓ Selection mode - Content height:', height, 'width:', width);
          return { height: height, width: width };
        }
        
        // Full page mode (mobile view - 375px)
        const height = Math.max(
          body.scrollHeight,
          body.offsetHeight,
          html.scrollHeight,
          html.offsetHeight
        );
        console.log('✓ Full page mode - Page height:', height);
        return { height: height, width: 375 };
      }
    });
    
    const { height: actualHeight, width: actualWidth } = results[0].result;
    const mode = hasSelection ? 'selection' : 'full page';
    console.log(`✓ Chiều cao ${mode}: ${actualHeight}px, chiều rộng: ${actualWidth}px`);
    
    // Tính kích thước giấy (đơn vị inches)
    const paperWidth = actualWidth / 96;  // Convert px to inches (96 DPI)
    const paperHeight = (actualHeight + 200) / 96;  // Thêm 200px buffer, convert to inches
    
    console.log(`Paper size: ${paperWidth}" x ${paperHeight}"`);
    
    // Gọi Page.printToPDF với custom paper size
    const pdfResult = await sendDebuggerCommand(debuggeeId, 'Page.printToPDF', {
      paperWidth: paperWidth,
      paperHeight: paperHeight,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      printBackground: true,
      preferCSSPageSize: false,
      displayHeaderFooter: false,
      scale: 1
    });
    
    console.log('✓ Chrome printToPDF hoàn thành');
    
    // Cleanup - restore body và xóa các elements tạm
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: (isSelectionMode) => {
        if (isSelectionMode) {
          // RESTORE lại body HTML gốc cho selection mode
          if (window.__pdfOriginalBodyHTML__) {
            document.body.innerHTML = window.__pdfOriginalBodyHTML__;
            delete window.__pdfOriginalBodyHTML__;
          }
          
          // RESTORE lại body style gốc
          if (window.__pdfOriginalBodyStyle__) {
            document.body.style.cssText = window.__pdfOriginalBodyStyle__;
            delete window.__pdfOriginalBodyStyle__;
          }
          
          delete window.__pdfSelectionMode__;
          
          console.log('✓ Body restored to original state');
        } else {
          // Cleanup cho full page mode - chỉ xóa style tag
          const style = document.getElementById('__pdf_print_style__');
          if (style) {
            style.remove();
          }
        }
      },
      args: [hasSelection]
    });
    
    return pdfResult.data;
  } catch (error) {
    console.error('Lỗi khi dùng Chrome printToPDF:', error);
    throw new Error('Không thể tạo PDF với Chrome API: ' + error.message);
  }
}

/**
 * Tạo PDF bằng html2pdf.js (1 trang dài liên tục, không bị chia trang)
 * @param {number} tabId - ID của tab
 * @returns {Promise<string>} Base64 PDF data
 */
async function generatePDFWithHtml2Pdf(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      world: 'MAIN',
      func: async () => {
        // Bước 1: Load thư viện html2pdf.js từ CDN
        if (!window.html2pdf) {
          console.log('Đang tải html2pdf.js...');
          
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
          
          console.log('✓ html2pdf.js đã được tải');
        }
        
        // Bước 2: Scroll về top
        window.scrollTo(0, 0);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Bước 3: Tính chiều cao thực tế
        const body = document.body;
        const html = document.documentElement;
        
        const actualHeight = Math.max(
          body.scrollHeight,
          body.offsetHeight,
          html.scrollHeight,
          html.offsetHeight
        );
        
        console.log(`Chiều cao thực tế: ${actualHeight}px`);
        
        // Bước 4: Tạo wrapper container với chiều rộng cố định
        const wrapper = document.createElement('div');
        wrapper.style.width = '375px';
        wrapper.style.minHeight = actualHeight + 'px';
        wrapper.style.position = 'relative';
        wrapper.style.backgroundColor = '#ffffff';
        
        // Clone toàn bộ body content vào wrapper
        wrapper.innerHTML = document.body.innerHTML;
        
        // Tạm thời thêm wrapper vào DOM (cần thiết cho html2canvas)
        wrapper.style.position = 'absolute';
        wrapper.style.left = '-9999px';
        wrapper.style.top = '0';
        document.body.appendChild(wrapper);
        
        // Bước 5: Cấu hình html2pdf đơn giản
        const opt = {
          margin: 0,
          filename: 'temp.pdf',
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: true,
            allowTaint: true,
            backgroundColor: '#ffffff',
            width: 375,
            height: actualHeight
          },
          jsPDF: {
            unit: 'px',
            format: [375, actualHeight + 100],
            orientation: 'portrait'
          },
          pagebreak: { mode: 'avoid-all' }
        };
        
        console.log('Đang tạo PDF từ wrapper...');
        
        // Bước 6: Tạo PDF từ wrapper
        const pdf = await html2pdf().set(opt).from(wrapper).outputPdf('datauristring');
        
        // Xóa wrapper
        document.body.removeChild(wrapper);
        
        // Bước 7: Trích xuất base64
        const base64Data = pdf.split(',')[1];
        
        console.log('✓ PDF đã được tạo thành công');
        
        return base64Data;
      }
    });
    
    if (results && results[0] && results[0].result) {
      return results[0].result;
    }
    
    throw new Error('Không nhận được dữ liệu PDF từ html2pdf.js');
  } catch (error) {
    console.error('Lỗi khi dùng html2pdf.js:', error);
    throw new Error('Không thể tạo PDF với html2pdf.js: ' + error.message);
  }
}

/**
 * Tải file PDF về máy
 * @param {string} pdfData - Base64 PDF data
 * @param {string} pageTitle - Tiêu đề trang web
 * @param {boolean} hasSelection - True nếu PDF từ selection
 * @param {boolean} hasImageFilter - True nếu PDF từ filtered images
 */
async function downloadPDF(pdfData, pageTitle, hasSelection = false, hasImageFilter = false) {
  // Tạo tên file từ tiêu đề trang
  const sanitizedTitle = pageTitle
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase()
    .substring(0, 50);
  
  let suffix = '-mobile.pdf';
  if (hasImageFilter) {
    suffix = '-filtered-images.pdf';
  } else if (hasSelection) {
    suffix = '-selection.pdf';
  }
  
  const filename = `${sanitizedTitle || 'page'}${suffix}`;
  
  // Tạo data URL từ base64
  const dataUrl = `data:application/pdf;base64,${pdfData}`;
  
  // Tải file xuống
  return new Promise((resolve, reject) => {
    chrome.downloads.download(
      {
        url: dataUrl,
        filename: filename,
        saveAs: true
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

// Xử lý khi debugger bị detach
chrome.debugger.onDetach.addListener((source, reason) => {
  console.log('Debugger đã bị ngắt kết nối:', reason);
  if (reason === 'canceled_by_user') {
    console.log('Người dùng đã hủy debugger');
  }
});
