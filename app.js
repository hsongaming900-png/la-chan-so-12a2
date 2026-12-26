'use strict';

(() => {
  const MAX_CHARS = 800;
  const MAX_IMAGES = 3;
  const MAX_IMAGE_EDGE = 1280;
  const JPEG_QUALITY = 0.78;
  const COOLDOWN_MS = 2500;
  const REPORTS_STORAGE_KEY = 'la_chan_so_reports_v1';
  const IMPLICIT_IMAGE_PROMPT = 'Hãy quét và kiểm tra xem hình ảnh này có dấu hiệu lừa đảo nào không?';

  const SCAM_SCENARIOS = [
    {
      id: 1,
      title: 'Giả danh shipper giao hàng',
      level: 'Cao',
      signs: 'Gọi điện báo có đơn hàng, hối chuyển khoản trước tiền hàng/phí ship hoặc gửi link lạ để xác nhận nhận bưu kiện.',
      defense: 'Không chuyển tiền và không bấm vào link lạ. Luôn kiểm tra trạng thái đơn trực tiếp trên ứng dụng mua sắm chính thức.',
      prompt: 'Có shipper gọi bảo mình chuyển khoản trước rồi gửi link lạ, có phải lừa đảo không?',
    },
    {
      id: 2,
      title: 'Hack Facebook/Zalo người thân mượn tiền gấp',
      level: 'Rất cao',
      signs: 'Tài khoản người thân nhắn tin mượn tiền khẩn cấp, viện lý do lỗi ngân hàng và đưa số tài khoản tên người lạ.',
      defense: 'Tuyệt đối không chuyển khoản ngay. Hãy gọi điện thoại di động hoặc gọi video để xác minh đúng giọng nói và khuôn mặt.',
      prompt: 'Bạn thân nhắn Zalo mượn tiền gấp và nhờ chuyển vào số tài khoản lạ, mình nên làm gì?',
    },
    {
      id: 3,
      title: 'Link nhận quà, trúng thưởng, nạp game/Robux miễn phí',
      level: 'Cao',
      signs: 'Tin nhắn hoặc quảng cáo mời nhận quà khủng, Robux/quân huy miễn phí yêu cầu đăng nhập tài khoản qua link lạ.',
      defense: 'Không đăng nhập tài khoản vào trang web không rõ nguồn gốc; chỉ nhận sự kiện qua kênh chính thức của nhà phát hành.',
      prompt: 'Link nhận quà trúng thưởng và nạp Robux miễn phí có an toàn để đăng nhập không?',
    },
    {
      id: 4,
      title: 'Tuyển CTV "việc nhẹ lương cao", nạp tiền nhận hoa hồng',
      level: 'Rất cao',
      signs: 'Dụ làm nhiệm vụ like, đánh giá đơn hàng nhận tiền nhỏ ban đầu, sau đó bắt nạp số tiền lớn để hoàn nhiệm vụ.',
      defense: 'Ngừng giao dịch ngay lập tức. Tuyệt đối không nạp thêm tiền với hy vọng rút lại vốn vì kẻ gian sẽ chặn liên lạc.',
      prompt: 'Việc nhẹ lương cao làm nhiệm vụ nạp tiền nhận hoa hồng có an toàn không?',
    },
    {
      id: 5,
      title: 'Giả mạo ngân hàng/nhà mạng dụ đọc OTP hoặc cài app (.apk)',
      level: 'Rất cao',
      signs: 'Dọa khóa SIM, khóa tài khoản ngân hàng hoặc nhờ cập nhật sinh trắc học bằng cách đọc mã OTP hoặc cài file .apk.',
      defense: 'Không bao giờ cung cấp mã OTP, không cài file .apk ngoài CH Play/App Store. Liên hệ tổng đài chính thức để kiểm tra.',
      prompt: 'Có số lạ giả nhân viên ngân hàng dụ mình đọc mã OTP và cài file .apk thì xử lý thế nào?',
    },
    {
      id: 6,
      title: 'Cuộc gọi video Deepfake giả giọng nói/khuôn mặt',
      level: 'Rất cao',
      signs: 'Video call chất lượng mờ, chập chờn, kéo dài vài giây rồi tắt vội và nhắn tin nhờ chuyển tiền gấp.',
      defense: 'Gọi lại bằng số điện thoại thường hoặc đặt câu hỏi xác nhận thông tin riêng tư chỉ hai người biết.',
      prompt: 'Cuộc gọi video Deepfake giả người thân thì nhận biết và phòng tránh ra sao?',
    },
    {
      id: 7,
      title: 'Giả danh công an, viện kiểm sát, nhà trường đe dọa',
      level: 'Rất cao',
      signs: 'Gọi điện hù dọa liên quan đường dây rửa tiền/vụ án hoặc đóng học phí gấp, ép giữ bí mật và chuyển tiền chứng minh.',
      defense: 'Công an không làm việc hay thu tiền qua điện thoại/Zalo. Giữ bình tĩnh, báo ngay cho gia đình, thầy cô hoặc gọi 113.',
      prompt: 'Có người gọi điện giả danh công an đe dọa mình liên quan vụ án và bắt chuyển tiền, phải xử lý sao?',
    },
    {
      id: 8,
      title: 'Mã QR độc hại dán đè hoặc gửi qua tin nhắn',
      level: 'Cao',
      signs: 'Mã QR thanh toán ở quán bị dán đè giấy khác lên trên, hoặc mã QR gửi qua mạng dẫn tới trang đăng nhập lạ.',
      defense: 'Kiểm tra kỹ tem QR trước khi quét và luôn xem trước tên miền đường link hiển thị trước khi xác nhận mở.',
      prompt: 'Có nên quét mã QR dán ngoài đường hay nhận qua tin nhắn lạ không?',
    },
    {
      id: 9,
      title: 'App vay tiền online lãi suất cắt cổ, tống tiền danh bạ',
      level: 'Rất cao',
      signs: 'Quảng cáo vay siêu tốc không cần thế chấp, nhưng yêu cầu cài app ngoài và cấp quyền truy cập danh bạ, ảnh cá nhân.',
      defense: 'Không cài ứng dụng vay tiền không rõ pháp lý. Nếu bị đe dọa, lưu toàn bộ bằng chứng và trình báo công an.',
      prompt: 'App vay tiền online đòi truy cập danh bạ có nguy hiểm không và xử lý thế nào?',
    },
    {
      id: 10,
      title: 'Lộ mật khẩu, dùng chung mật khẩu, thiếu xác thực 2FA',
      level: 'Cao',
      signs: 'Sử dụng cùng một mật khẩu đơn giản cho Facebook, email, ngân hàng và chưa bật xác thực 2 lớp (2FA).',
      defense: 'Đổi mật khẩu mạnh riêng biệt cho từng tài khoản quan trọng và bật xác thực 2 lớp (2FA) qua ứng dụng xác thực.',
      prompt: 'Mình dùng chung mật khẩu nhiều tài khoản và chưa bật 2FA thì cần làm gì để bảo mật?',
    },
    {
      id: 11,
      title: 'Lừa đảo tình cảm (Romance Scam) dụ đầu tư / hải quan',
      level: 'Cao',
      signs: 'Người mới quen qua mạng tỏ ra thân thiết nhanh chóng, hứa gửi quà đắt tiền rồi nhờ nộp phí hải quan hoặc rủ đầu tư tiền ảo.',
      defense: 'Cảnh giác cao độ với yêu cầu chuyển tiền hoặc đầu tư từ người chưa từng gặp mặt trực tiếp ngoài đời.',
      prompt: 'Người quen qua mạng hứa gửi quà nhưng bắt đóng phí hải quan hoặc rủ đầu tư tiền ảo có phải lừa đảo?',
    },
    {
      id: 12,
      title: 'Bẫy Wi-Fi công cộng miễn phí đánh cắp đăng nhập',
      level: 'Cao',
      signs: 'Mạng Wi-Fi công cộng không mật khẩu yêu cầu đăng nhập tài khoản mạng xã hội/ngân hàng để tiếp tục truy cập.',
      defense: 'Tránh thực hiện giao dịch ngân hàng hoặc nhập mật khẩu quan trọng trên Wi-Fi công cộng mở; ưu tiên dùng 4G/5G.',
      prompt: 'Kết nối Wi-Fi công cộng miễn phí để đăng nhập tài khoản ngân hàng có nguy cơ gì?',
    },
  ];

  // State
  let isRequestInFlight = false;
  let cooldownUntil = 0;
  let cooldownTimerId = null;
  let lastSuccessfulSignature = '';
  let chatHistory = [];
  let pendingImages = [];
  let activeHandbookLevel = 'all';
  let activeTab = 'chat';

  // DOM References
  const appShell = document.getElementById('appShell');
  const navTabs = Array.from(document.querySelectorAll('.nav-tab'));
  const tabPanels = {
    chat: document.getElementById('panel-chat'),
    plan: document.getElementById('panel-plan'),
    handbook: document.getElementById('panel-handbook'),
    reports: document.getElementById('panel-reports'),
  };

  const chatMessages = document.getElementById('chatMessages');
  const chatCard = document.querySelector('.chat-card');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const attachImageBtn = document.getElementById('attachImageBtn');
  const imageFileInput = document.getElementById('imageFileInput');
  const imagePreviewBar = document.getElementById('imagePreviewBar');
  const imagePreviewList = document.getElementById('imagePreviewList');
  const imagePreviewCount = document.getElementById('imagePreviewCount');
  const charCounter = document.getElementById('charCounter');
  const sendBtn = document.getElementById('sendBtn');
  const sendBtnText = document.getElementById('sendBtnText');
  const chatNotice = document.getElementById('chatNotice');
  const resetChatBtn = document.getElementById('resetChatBtn');
  const connectionStatusText = document.getElementById('connectionStatusText');
  const connectionStatusExtra = document.getElementById('connectionStatusExtra');

  const quickPromptButtons = Array.from(document.querySelectorAll('.quick-prompt-btn'));
  const quickChipButtons = Array.from(document.querySelectorAll('.chip-btn'));
  const tryCaseButtons = Array.from(document.querySelectorAll('.btn-try-case'));

  const handbookGrid = document.getElementById('handbookGrid');
  const handbookSearch = document.getElementById('handbookSearch');
  const handbookEmpty = document.getElementById('handbookEmpty');
  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));

  const reportsContainer = document.getElementById('reportsContainer');
  const reportBadgeCount = document.getElementById('reportBadgeCount');
  const reportsTotalLabel = document.getElementById('reportsTotalLabel');
  const openReportModalBtn = document.getElementById('openReportModalBtn');
  const addReportFromTabBtn = document.getElementById('addReportFromTabBtn');

  const reportModal = document.getElementById('reportModal');
  const closeReportModalBtn = document.getElementById('closeReportModalBtn');
  const cancelReportModalBtn = document.getElementById('cancelReportModalBtn');
  const reportForm = document.getElementById('reportForm');
  const reportCategory = document.getElementById('reportCategory');
  const reportTarget = document.getElementById('reportTarget');
  const reportDescription = document.getElementById('reportDescription');
  const reportTargetError = document.getElementById('reportTargetError');
  const reportDescError = document.getElementById('reportDescError');
  const toastContainer = document.getElementById('toastContainer');

  // Safe HTML Escaping & Minimal Safe Markdown Formatter (XSS Proof)
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineSafeMarkdown(escapedLine) {
    let out = escapedLine;
    out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    return out;
  }

  function renderSafeMarkdownToFragment(rawText) {
    const fragment = document.createDocumentFragment();
    const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
    let currentList = null;

    const flushList = () => {
      if (currentList) {
        fragment.appendChild(currentList);
        currentList = null;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        continue;
      }

      const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
      const numberedMatch = trimmed.match(/^\d+\.\s+(.+)$/);

      if (bulletMatch || numberedMatch) {
        const listTag = numberedMatch ? 'ol' : 'ul';
        if (!currentList || currentList.tagName.toLowerCase() !== listTag) {
          flushList();
          currentList = document.createElement(listTag);
        }
        const li = document.createElement('li');
        li.innerHTML = formatInlineSafeMarkdown(escapeHtml(bulletMatch ? bulletMatch[1] : numberedMatch[1]));
        currentList.appendChild(li);
      } else {
        flushList();
        const p = document.createElement('p');
        p.innerHTML = formatInlineSafeMarkdown(escapeHtml(trimmed));
        fragment.appendChild(p);
      }
    }

    flushList();
    return fragment;
  }

  function createShieldSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const shieldPath = document.createElementNS(ns, 'path');
    shieldPath.setAttribute(
      'd',
      'M16 4L6 8.2V15.5C6 21.8 10.2 27.3 16 28.8C21.8 27.3 26 21.8 26 15.5V8.2L16 4Z'
    );
    shieldPath.setAttribute('stroke', 'currentColor');
    shieldPath.setAttribute('stroke-width', '2.4');
    shieldPath.setAttribute('stroke-linejoin', 'round');

    const checkPath = document.createElementNS(ns, 'path');
    checkPath.setAttribute('d', 'M11.4 16.2L14.5 19.3L20.8 12.9');
    checkPath.setAttribute('stroke', 'currentColor');
    checkPath.setAttribute('stroke-width', '2.5');
    checkPath.setAttribute('stroke-linecap', 'round');
    checkPath.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(shieldPath);
    svg.appendChild(checkPath);
    return svg;
  }

  function formatTimeNow() {
    return new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function showToast(message) {
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = message;
    toastContainer.appendChild(item);
    setTimeout(() => {
      item.remove();
    }, 3400);
  }

  function showChatNotice(message) {
    chatNotice.textContent = message;
    chatNotice.hidden = false;
  }

  function hideChatNotice() {
    chatNotice.hidden = true;
    chatNotice.textContent = '';
  }

  // Tab Navigation
  function switchTab(targetTab) {
    if (!tabPanels[targetTab]) return;
    activeTab = targetTab;
    appShell.setAttribute('data-active-tab', targetTab);

    navTabs.forEach((btn) => {
      const isSelected = btn.dataset.tab === targetTab;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    Object.entries(tabPanels).forEach(([key, panel]) => {
      const active = key === targetTab;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });
  }

  navTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Chat Messages Rendering
  function appendMessage({ role, text, images = [], model, isError = false }) {
    const row = document.createElement('div');
    row.className = `msg-row ${role === 'user' ? 'is-user' : 'is-ai'}${isError ? ' is-error' : ''}`;

    if (role !== 'user') {
      const avatar = document.createElement('div');
      avatar.className = 'msg-avatar';
      avatar.appendChild(createShieldSvg());
      row.appendChild(avatar);
    }

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const content = document.createElement('div');
    content.className = 'msg-content';

    if (Array.isArray(images) && images.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'msg-images-grid';
      grid.setAttribute('data-count', String(Math.min(images.length, MAX_IMAGES)));
      images.forEach((img, idx) => {
        const imgEl = document.createElement('img');
        imgEl.className = 'msg-image-thumb';
        imgEl.src = img.dataUrl;
        imgEl.alt = `Ảnh đính kèm ${idx + 1}`;
        grid.appendChild(imgEl);
      });
      content.appendChild(grid);
    }

    if (role === 'user') {
      if (text) {
        const p = document.createElement('p');
        p.textContent = text;
        content.appendChild(p);
      }
    } else {
      content.appendChild(renderSafeMarkdownToFragment(text));
    }

    const meta = document.createElement('div');
    meta.className = 'msg-meta';

    const timeSpan = document.createElement('span');
    timeSpan.textContent = formatTimeNow();
    meta.appendChild(timeSpan);

    if (model) {
      const modelSpan = document.createElement('span');
      modelSpan.className = 'msg-model-tag';
      modelSpan.textContent = model;
      meta.appendChild(modelSpan);
    }

    bubble.appendChild(content);
    bubble.appendChild(meta);
    row.appendChild(bubble);

    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function showScanningIndicator(hasImages = false) {
    removeScanningIndicator();
    const row = document.createElement('div');
    row.className = 'msg-row is-ai';
    row.id = 'scanningRow';

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.appendChild(createShieldSvg());

    const box = document.createElement('div');
    box.className = 'scanning-bubble';

    const track = document.createElement('div');
    track.className = 'scanning-bar-track';
    const beam = document.createElement('div');
    beam.className = 'scanning-bar-beam';
    track.appendChild(beam);

    const p = document.createElement('p');
    p.className = 'scanning-text';
    p.textContent = hasImages
      ? 'Lá Chắn Số đang quét nội dung hình ảnh...'
      : 'Lá Chắn Số đang đối chiếu dữ liệu lừa đảo...';

    box.appendChild(track);
    box.appendChild(p);
    row.appendChild(avatar);
    row.appendChild(box);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function removeScanningIndicator() {
    const existing = document.getElementById('scanningRow');
    if (existing) existing.remove();
  }

  function renderWelcomeMessage() {
    chatMessages.innerHTML = '';
    appendMessage({
      role: 'model',
      text:
        'Chào bạn! Mình là **Lá Chắn Số** — trợ lý AI phòng chống lừa đảo và an toàn mạng của Nhóm 1 (Lớp 12A2).\n' +
        '- Bạn có thể mô tả tin nhắn, link lạ hoặc **gửi/dán ảnh chụp màn hình (tối đa 3 ảnh)** để mình kiểm tra dấu hiệu lừa đảo.\n' +
        '- Hoặc chọn nhanh một tình huống gợi ý để mình hướng dẫn cách xử lý an toàn ngay nhé!',
    });
  }

  // Client Image Compression & Preview Management
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('READ_FAILED'));
      reader.readAsDataURL(file);
    });
  }

  function loadImageElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      img.src = src;
    });
  }

  async function compressImageToJpeg(file) {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error('INVALID_DIMENSIONS');
    }

    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    let base64Data = dataUrl.split(',')[1] || '';

    // Safety fallback if image is unusually noisy so base64 always stays safely below 1.5MB
    if (base64Data.length > 1.35 * 1024 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.62);
      base64Data = dataUrl.split(',')[1] || '';
    }

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dataUrl,
      mimeType: 'image/jpeg',
      base64Data,
      signature: `${base64Data.length}:${base64Data.slice(0, 32)}:${base64Data.slice(-24)}`,
    };
  }

  function renderImagePreviewBar() {
    imagePreviewList.innerHTML = '';
    imagePreviewCount.textContent = `${pendingImages.length}/${MAX_IMAGES}`;
    imagePreviewBar.hidden = pendingImages.length === 0;

    const locked = isRequestInFlight || isCooldownActive();
    pendingImages.forEach((item, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'preview-thumb-item';

      const img = document.createElement('img');
      img.className = 'preview-thumb-img';
      img.src = item.dataUrl;
      img.alt = `Ảnh chờ gửi ${index + 1}`;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'preview-remove-btn';
      removeBtn.textContent = '×';
      removeBtn.title = 'Xóa ảnh này';
      removeBtn.setAttribute('aria-label', `Xóa ảnh ${index + 1}`);
      removeBtn.disabled = locked;
      removeBtn.addEventListener('click', () => {
        if (isRequestInFlight || isCooldownActive()) return;
        pendingImages = pendingImages.filter((entry) => entry.id !== item.id);
        renderImagePreviewBar();
        syncInputControlsState();
      });

      wrap.appendChild(img);
      wrap.appendChild(removeBtn);
      imagePreviewList.appendChild(wrap);
    });
  }

  async function addImageFiles(fileList) {
    if (isRequestInFlight || isCooldownActive()) {
      showChatNotice('Vui lòng đợi AI trả lời xong và hết thời gian chờ trước khi thêm ảnh mới.');
      return;
    }

    const candidates = Array.from(fileList || []);
    const validFiles = candidates.filter((file) => {
      if (!file || typeof file.type !== 'string') return false;
      return file.type.startsWith('image/');
    });

    if (validFiles.length === 0) {
      showToast('Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WebP).');
      return;
    }

    const remainingSlots = MAX_IMAGES - pendingImages.length;
    if (remainingSlots <= 0 || validFiles.length > remainingSlots) {
      showToast('Chỉ gửi tối đa 3 ảnh mỗi lần để AI quét nhanh nhất nhé!');
    }

    if (remainingSlots <= 0) return;

    const toProcess = validFiles.slice(0, remainingSlots);
    for (const file of toProcess) {
      try {
        const compressed = await compressImageToJpeg(file);
        if (pendingImages.length < MAX_IMAGES) {
          pendingImages.push(compressed);
        }
      } catch (_err) {
        showToast('Không thể đọc một tệp ảnh, bạn thử ảnh khác nhé.');
      }
    }

    renderImagePreviewBar();
    syncInputControlsState();
  }

  // Controls Lock & Anti-Spam Cooldown Sync
  function isCooldownActive() {
    return Date.now() < cooldownUntil;
  }

  function syncInputControlsState() {
    const len = chatInput.value.length;
    const trimmedLen = chatInput.value.trim().length;
    charCounter.textContent = `${len}/${MAX_CHARS}`;
    charCounter.classList.toggle('is-near-limit', len >= 700 && len < MAX_CHARS);
    charCounter.classList.toggle('is-at-limit', len >= MAX_CHARS);

    const cooldownLeftMs = Math.max(0, cooldownUntil - Date.now());
    const locked = isRequestInFlight || cooldownLeftMs > 0;

    quickPromptButtons.forEach((btn) => {
      btn.disabled = locked;
    });
    quickChipButtons.forEach((btn) => {
      btn.disabled = locked;
    });
    attachImageBtn.disabled = locked;
    imageFileInput.disabled = locked;
    Array.from(imagePreviewList.querySelectorAll('.preview-remove-btn')).forEach((btn) => {
      btn.disabled = locked;
    });

    if (isRequestInFlight) {
      sendBtn.disabled = true;
      sendBtnText.textContent = 'Đang phân tích...';
      connectionStatusText.textContent = 'Đang phân tích...';
      if (connectionStatusExtra) connectionStatusExtra.hidden = true;
      return;
    }

    if (cooldownLeftMs > 0) {
      const sec = (cooldownLeftMs / 1000).toFixed(1);
      sendBtn.disabled = true;
      sendBtnText.textContent = `Đợi ${sec}s`;
      connectionStatusText.textContent = `Chờ ${sec}s`;
      if (connectionStatusExtra) connectionStatusExtra.hidden = true;
      return;
    }

    sendBtnText.textContent = 'Gửi';
    connectionStatusText.textContent = 'Đang trực tuyến';
    if (connectionStatusExtra) connectionStatusExtra.hidden = false;
    const hasContent = trimmedLen > 0 || pendingImages.length > 0;
    sendBtn.disabled = !hasContent || len > MAX_CHARS;
  }

  function startCooldown() {
    if (cooldownTimerId) {
      clearInterval(cooldownTimerId);
      cooldownTimerId = null;
    }
    cooldownUntil = Date.now() + COOLDOWN_MS;
    syncInputControlsState();

    cooldownTimerId = setInterval(() => {
      if (Date.now() >= cooldownUntil) {
        clearInterval(cooldownTimerId);
        cooldownTimerId = null;
        cooldownUntil = 0;
        syncInputControlsState();
      } else {
        syncInputControlsState();
      }
    }, 100);
  }

  async function submitQuestion(rawQuestion, { usePendingImages = false } = {}) {
    const trimmed = String(rawQuestion || '').trim();
    const attachedImages = usePendingImages ? [...pendingImages] : [];

    if (!trimmed && attachedImages.length === 0) {
      showChatNotice('Vui lòng nhập nội dung câu hỏi hoặc đính kèm ảnh trước khi gửi.');
      return;
    }

    if (String(rawQuestion || '').length > MAX_CHARS || trimmed.length > MAX_CHARS) {
      showChatNotice(`Tin nhắn không được vượt quá ${MAX_CHARS} ký tự.`);
      return;
    }

    if (isRequestInFlight) {
      showChatNotice('Lá Chắn Số đang trả lời, vui lòng đợi phản hồi hoàn tất nhé!');
      return;
    }

    if (isCooldownActive()) {
      const left = ((cooldownUntil - Date.now()) / 1000).toFixed(1);
      showChatNotice(`Vui lòng đợi thêm ${left} giây để tránh gửi liên tiếp quá nhanh.`);
      return;
    }

    const requestSignature = `${trimmed.toLowerCase()}::${attachedImages.map((img) => img.signature).join('|')}`;
    if (lastSuccessfulSignature && requestSignature === lastSuccessfulSignature) {
      showChatNotice('Bạn vừa gửi nội dung y hệt ngay trước đó. Hãy xem lại phản hồi phía trên hoặc thử nội dung mới nhé!');
      return;
    }

    hideChatNotice();
    chatInput.value = '';
    if (usePendingImages) {
      pendingImages = [];
      renderImagePreviewBar();
    }
    isRequestInFlight = true;
    syncInputControlsState();

    appendMessage({ role: 'user', text: trimmed, images: attachedImages });
    showScanningIndicator(attachedImages.length > 0);

    try {
      const payload = {
        message: trimmed,
        history: chatHistory.slice(-6),
      };
      if (attachedImages.length > 0) {
        payload.images = attachedImages.map((img) => ({
          mimeType: img.mimeType,
          data: img.base64Data,
        }));
      }

      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      removeScanningIndicator();

      if (!response.ok) {
        const errMsg =
          typeof data?.error === 'string' && data.error.trim()
            ? data.error.trim()
            : 'Hệ thống đang bận, bạn vui lòng thử lại sau vài giây nhé!';
        appendMessage({ role: 'model', text: errMsg, isError: true });
        if (response.status === 429) {
          showChatNotice(errMsg);
        }
        return;
      }

      const reply = typeof data?.reply === 'string' ? data.reply.trim() : '';
      if (!reply) {
        appendMessage({
          role: 'model',
          text: 'Mình chưa nhận được nội dung phản hồi rõ ràng. Bạn vui lòng thử gửi lại sau vài giây nhé!',
          isError: true,
        });
        return;
      }

      lastSuccessfulSignature = requestSignature;
      const historyUserText = trimmed || `[Đã gửi ${attachedImages.length} ảnh] ${IMPLICIT_IMAGE_PROMPT}`;
      chatHistory.push({ role: 'user', text: historyUserText.slice(0, MAX_CHARS) });
      chatHistory.push({ role: 'model', text: reply });
      if (chatHistory.length > 12) {
        chatHistory = chatHistory.slice(-12);
      }

      appendMessage({
        role: 'model',
        text: reply,
        model: typeof data?.model === 'string' ? data.model : '',
      });
    } catch (_err) {
      removeScanningIndicator();
      appendMessage({
        role: 'model',
        text: 'Kết nối tới máy chủ đang gián đoạn. Bạn kiểm tra mạng rồi thử lại sau nhé!',
        isError: true,
      });
    } finally {
      isRequestInFlight = false;
      startCooldown();
    }
  }

  chatInput.addEventListener('input', () => {
    if (!chatNotice.hidden) hideChatNotice();
    syncInputControlsState();
  });

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (isRequestInFlight || isCooldownActive())) {
      e.preventDefault();
    }
  });

  attachImageBtn.addEventListener('click', () => {
    if (isRequestInFlight || isCooldownActive()) return;
    imageFileInput.click();
  });

  imageFileInput.addEventListener('change', async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await addImageFiles(files);
    }
    e.target.value = '';
  });

  function handleClipboardPaste(e) {
    if (activeTab !== 'chat' || !reportModal.hidden) return;
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean);

    if (imageFiles.length === 0) return;

    const hasPlainText = items.some((item) => item.kind === 'string' && item.type === 'text/plain');
    if (!hasPlainText || isRequestInFlight || isCooldownActive()) {
      e.preventDefault();
    }
    addImageFiles(imageFiles);
  }

  if (chatCard) {
    chatCard.addEventListener('paste', handleClipboardPaste);
  }
  document.addEventListener('paste', (e) => {
    if (chatCard && chatCard.contains(e.target)) return;
    handleClipboardPaste(e);
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    submitQuestion(chatInput.value, { usePendingImages: true });
  });

  function bindPromptTrigger(button) {
    button.addEventListener('click', () => {
      const prompt = button.dataset.prompt || '';
      if (!prompt) return;
      if (activeTab !== 'chat') {
        switchTab('chat');
      }
      submitQuestion(prompt);
    });
  }

  quickPromptButtons.forEach(bindPromptTrigger);
  quickChipButtons.forEach(bindPromptTrigger);
  tryCaseButtons.forEach(bindPromptTrigger);

  resetChatBtn.addEventListener('click', () => {
    if (isRequestInFlight) return;
    chatHistory = [];
    lastSuccessfulSignature = '';
    pendingImages = [];
    renderImagePreviewBar();
    hideChatNotice();
    renderWelcomeMessage();
    syncInputControlsState();
    showToast('Đã làm mới cuộc trò chuyện.');
  });

  // Tab 3: Handbook Rendering & Search
  function renderHandbook() {
    const query = (handbookSearch.value || '').trim().toLowerCase();
    handbookGrid.innerHTML = '';

    const filtered = SCAM_SCENARIOS.filter((item) => {
      const matchLevel = activeHandbookLevel === 'all' || item.level === activeHandbookLevel;
      const hay = `${item.title} ${item.signs} ${item.defense}`.toLowerCase();
      const matchQuery = !query || hay.includes(query);
      return matchLevel && matchQuery;
    });

    handbookEmpty.hidden = filtered.length > 0;

    filtered.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'scam-card';
      card.style.animationDelay = `${Math.min(index * 30, 240)}ms`;

      const top = document.createElement('div');
      top.className = 'scam-card-top';

      const code = document.createElement('span');
      code.className = 'scam-code';
      code.textContent = `Kịch bản #${String(item.id).padStart(2, '0')}`;

      const badge = document.createElement('span');
      badge.className = `danger-badge ${item.level === 'Rất cao' ? 'is-very-high' : 'is-high'}`;
      badge.textContent = `Nguy hiểm: ${item.level}`;

      top.appendChild(code);
      top.appendChild(badge);

      const h3 = document.createElement('h3');
      h3.textContent = item.title;

      const detail = document.createElement('p');
      detail.className = 'scam-detail';
      const strongSign = document.createElement('strong');
      strongSign.textContent = 'Dấu hiệu: ';
      detail.appendChild(strongSign);
      detail.appendChild(document.createTextNode(item.signs));

      const defense = document.createElement('p');
      defense.className = 'scam-defense';
      const strongDef = document.createElement('strong');
      strongDef.textContent = 'Phòng tránh: ';
      defense.appendChild(strongDef);
      defense.appendChild(document.createTextNode(item.defense));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-ask-scam';
      btn.textContent = 'Hỏi AI cách phòng tránh';
      btn.addEventListener('click', () => {
        switchTab('chat');
        submitQuestion(item.prompt);
      });

      card.appendChild(top);
      card.appendChild(h3);
      card.appendChild(detail);
      card.appendChild(defense);
      card.appendChild(btn);

      handbookGrid.appendChild(card);
    });
  }

  handbookSearch.addEventListener('input', renderHandbook);
  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeHandbookLevel = pill.dataset.level || 'all';
      filterPills.forEach((p) => p.classList.toggle('is-active', p === pill));
      renderHandbook();
    });
  });

  // Tab 4: LocalStorage Alert Reports (XSS-safe textContent only)
  function loadReports() {
    try {
      const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveReports(list) {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(list));
    } catch (_err) {
      // Ignore storage quota errors cleanly
    }
  }

  function deleteReportById(id) {
    const next = loadReports().filter((item) => item.id !== id);
    saveReports(next);
    renderReports();
    showToast('Đã xóa cảnh báo khỏi hòm thư.');
  }

  function renderReports() {
    const list = loadReports();
    reportBadgeCount.textContent = String(list.length);
    reportsTotalLabel.textContent = `Tổng số cảnh báo: ${list.length}`;
    reportsContainer.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'reports-empty-state';

      const title = document.createElement('strong');
      title.textContent = 'Chưa có báo cáo nghi ngờ nào được lưu.';

      const p = document.createElement('p');
      p.textContent =
        'Khi gặp đường link lạ, số điện thoại giả danh hoặc tin nhắn nghi lừa đảo, bạn hãy bấm "Báo cáo nghi ngờ" để ghi lại cảnh báo.';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary-solid';
      btn.textContent = '🚨 Tạo báo cáo đầu tiên';
      btn.addEventListener('click', openReportModal);

      empty.appendChild(title);
      empty.appendChild(p);
      empty.appendChild(btn);
      reportsContainer.appendChild(empty);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'reports-table-wrap';

    const table = document.createElement('table');
    table.className = 'reports-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Thời gian', 'Phân loại', 'Link / SĐT nghi ngờ', 'Mô tả vụ việc', 'Thao tác'].forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    list.forEach((item) => {
      const tr = document.createElement('tr');

      const tdTime = document.createElement('td');
      tdTime.textContent = String(item.createdAt || '');

      const tdCat = document.createElement('td');
      tdCat.textContent = String(item.category || '');

      const tdTarget = document.createElement('td');
      const targetSpan = document.createElement('span');
      targetSpan.className = 'report-target-code';
      targetSpan.textContent = String(item.target || '');
      tdTarget.appendChild(targetSpan);

      const tdDesc = document.createElement('td');
      tdDesc.textContent = String(item.description || '');

      const tdActions = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-delete-report';
      delBtn.textContent = 'Xóa';
      delBtn.addEventListener('click', () => deleteReportById(item.id));
      tdActions.appendChild(delBtn);

      tr.appendChild(tdTime);
      tr.appendChild(tdCat);
      tr.appendChild(tdTarget);
      tr.appendChild(tdDesc);
      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrap.appendChild(table);
    reportsContainer.appendChild(wrap);
  }

  // Report Modal Controls
  function clearReportErrors() {
    reportTargetError.hidden = true;
    reportTargetError.textContent = '';
    reportDescError.hidden = true;
    reportDescError.textContent = '';
  }

  function openReportModal() {
    clearReportErrors();
    reportModal.hidden = false;
    reportTarget.focus();
  }

  function closeReportModal() {
    reportModal.hidden = true;
    reportForm.reset();
    clearReportErrors();
  }

  openReportModalBtn.addEventListener('click', openReportModal);
  addReportFromTabBtn.addEventListener('click', openReportModal);
  closeReportModalBtn.addEventListener('click', closeReportModal);
  cancelReportModalBtn.addEventListener('click', closeReportModal);

  reportModal.addEventListener('click', (e) => {
    if (e.target === reportModal) {
      closeReportModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !reportModal.hidden) {
      closeReportModal();
    }
  });

  reportForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearReportErrors();

    const targetVal = reportTarget.value.trim();
    const descVal = reportDescription.value.trim();
    let valid = true;

    if (!targetVal) {
      reportTargetError.textContent = 'Vui lòng nhập link, SĐT hoặc tài khoản nghi ngờ.';
      reportTargetError.hidden = false;
      valid = false;
    }

    if (!descVal) {
      reportDescError.textContent = 'Vui lòng nhập mô tả ngắn về vụ việc.';
      reportDescError.hidden = false;
      valid = false;
    }

    if (!valid) return;

    const newReport = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      category: reportCategory.value,
      target: targetVal.slice(0, 200),
      description: descVal.slice(0, 500),
    };

    const list = loadReports();
    list.unshift(newReport);
    saveReports(list);
    renderReports();
    closeReportModal();
    showToast('Đã lưu cảnh báo vào Hòm thư cảnh báo!');
  });

  // Initialize App
  renderWelcomeMessage();
  renderHandbook();
  renderReports();
  syncInputControlsState();
})();
