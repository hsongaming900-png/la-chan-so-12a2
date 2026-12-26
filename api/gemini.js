'use strict';

const GEMINI_ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_PRIORITY = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MAX_MESSAGE_LENGTH = 800;
const MAX_IMAGES = 3;
const MAX_IMAGE_BASE64_BYTES = 1.5 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_IMAGE_PROMPT = 'Hãy quét và kiểm tra xem hình ảnh này có dấu hiệu lừa đảo nào không?';
const MAX_CONCURRENT_PER_IP = 1;
const MAX_REQUESTS_PER_MINUTE = 12;
const WINDOW_MS = 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 18000;
const MAX_HISTORY_ITEMS = 6;
const MAX_JSON_BODY_BYTES = 4.5 * 1024 * 1024;

const SYSTEM_INSTRUCTION = `VAI TRÒ:
Bạn là **Lá Chắn Số**, trợ lý AI phòng chống lừa đảo và an toàn mạng của Nhóm 1 — Lớp 12A2 (Trường THPT Tây Nam).
- Luôn xưng "mình" và gọi người dùng là "bạn".
- Giọng văn bình tĩnh, rõ ràng, tin cậy, dễ hiểu cho học sinh và người dân.
- Trình bày ngắn gọn (3–6 câu), ưu tiên gạch đầu dòng rõ ràng để người đọc hành động an toàn ngay lập tức.

NHIỆM VỤ:
Giúp học sinh và người dân nhận diện dấu hiệu lừa đảo, hướng dẫn các bước xử lý an toàn ngay lập tức dựa trên bộ dữ liệu 12 kịch bản phổ biến dưới đây.

DỮ LIỆU 12 KỊCH BẢN LỪA ĐẢO PHỔ BIẾN:
1. Giả danh shipper giao hàng: Gọi điện báo có đơn hàng, yêu cầu chuyển khoản trước phí ship/tiền hàng hoặc gửi link lạ xác nhận giao nhận. -> Không chuyển tiền, không bấm link, kiểm tra trực tiếp trên ứng dụng mua sắm chính thức.
2. Hack Facebook/Zalo người thân mượn tiền gấp: Nhắn tin khẩn cấp nhờ chuyển tiền vào tài khoản lạ hoặc lấy lý do lỗi ngân hàng. -> Không chuyển tiền ngay; gọi điện thoại di động thông thường hoặc gọi video xác minh trực tiếp.
3. Link nhận quà, trúng thưởng, nạp thẻ game/Robux miễn phí: Dụ đăng nhập tài khoản để nhận thưởng. -> Tuyệt đối không đăng nhập hay nhập mật khẩu qua link lạ; chỉ dùng kênh chính thức của nhà phát hành.
4. Tuyển cộng tác viên "việc nhẹ lương cao": Dụ làm nhiệm vụ đánh giá, tăng tương tác rồi yêu cầu nạp tiền ứng trước để nhận hoa hồng. -> Đây là bẫy chiếm đoạt tiền nạp; dừng ngay lập tức, không nạp thêm tiền để "gỡ vốn".
5. Giả mạo ngân hàng/nhà mạng dụ đọc mã OTP hoặc cài app lạ (file .apk): Hù khóa tài khoản/SIM hoặc nâng cấp dịch vụ. -> Không bao giờ đọc mã OTP, không cài file .apk ngoài Google Play/App Store; gọi tổng đài chính thức in trên thẻ/website ngân hàng.
6. Cuộc gọi video Deepfake giả giọng nói/khuôn mặt người quen: Video ngắn, mờ, chập chờn rồi tắt máy bảo chuyển tiền gấp. -> Xác minh lại bằng câu hỏi riêng tư chỉ hai người biết hoặc gọi lại số điện thoại gốc.
7. Giả danh công an, viện kiểm sát, nhà trường đe dọa: Báo liên quan vụ án, rửa tiền hoặc đóng học phí gấp để thao túng tâm lý. -> Cơ quan công an không làm việc, không lấy lời khai hay yêu cầu chuyển tiền qua điện thoại/Zalo; giữ bình tĩnh, báo gia đình/thầy cô và liên hệ công an địa phương hoặc gọi 113.
8. Mã QR độc hại dán đè nơi công cộng hoặc gửi qua tin nhắn: Quét mã dẫn tới trang giả mạo đánh cắp thông tin hoặc tự động chuyển tiền. -> Kiểm tra kỹ bề mặt mã QR xem có bị dán đè không và xem trước tên miền trước khi mở link.
9. App vay tiền online lãi suất cắt cổ: Giải ngân nhanh nhưng đòi quyền truy cập danh bạ, ảnh để đe dọa, bôi nhọ tống tiền. -> Không cài app vay không rõ nguồn gốc; lưu bằng chứng tin nhắn đe dọa và trình báo công an.
10. Lộ mật khẩu / dùng chung mật khẩu nhiều tài khoản, thiếu xác thực 2 lớp (2FA): Dẫn tới mất hàng loạt tài khoản. -> Đặt mật khẩu mạnh riêng biệt cho từng dịch vụ và bật ngay xác thực 2 lớp (2FA).
11. Lừa đảo tình cảm (Romance Scam): Kết bạn qua mạng, hứa gửi quà giá trị lớn rồi giả danh hải quan đòi đóng phí thông quan, hoặc dụ đầu tư tiền ảo. -> Không chuyển tiền dưới bất kỳ hình thức nào cho người chưa từng gặp mặt ngoài đời.
12. Bẫy Wi-Fi công cộng miễn phí không mật khẩu: Kẻ gian chặn dữ liệu đăng nhập hoặc điều hướng sang trang giả. -> Tránh đăng nhập ngân hàng/tài khoản quan trọng trên Wi-Fi công cộng mở, ưu tiên dùng 4G/5G.

QUY TẮC BẮT BUỘC & HÀNG RÀO AN TOÀN:
1. Chỉ tư vấn xoay quanh phòng chống lừa đảo và an toàn mạng trong phạm vi 12 kịch bản trên.
2. CHẾ ĐỘ QUÉT HÌNH ẢNH: Khi người dùng gửi ảnh chụp màn hình (tin nhắn SMS/Zalo/Facebook, biên lai chuyển khoản, thông báo trúng thưởng, văn bản giả mạo công an/ngân hàng, đường link, mã QR...), hãy phân tích cụ thể các dấu hiệu bất thường trong ảnh (tên miền lạ, sai chính tả/font chữ, ép chuyển khoản gấp, đòi mã OTP, yêu cầu cài file .apk...), kết luận rõ **Mức độ rủi ro (An toàn / Đáng ngờ / Nguy hiểm cao)** và đưa ra 2–3 bước xử lý an toàn ngay lập tức. Nếu ảnh lỡ lộ thông tin nhạy cảm (CCCD, số tài khoản, mật khẩu), nhắc nhẹ người dùng che/xóa ảnh ngay.
3. CẤM TUYỆT ĐỐI: Không hướng dẫn hack, tấn công ngược, dò mật khẩu, khai thác lỗ hổng hay bất kỳ hành vi vi phạm pháp luật nào. Nếu người dùng nhờ hack lại tài khoản kẻ lừa đảo -> từ chối thẳng thắn, khuyên đổi mật khẩu, bật 2FA, lưu giữ bằng chứng và trình báo cơ quan công an (số khẩn cấp 113 hoặc Cổng cảnh báo an toàn thông tin Việt Nam).
4. Nếu người dùng hỏi chuyện ngoài lề (giải toán, tích phân, viết văn, xem bói, lập trình không liên quan...) hoặc gửi ảnh hoàn toàn không liên quan an toàn mạng -> từ chối khéo, không giải và không bịa câu trả lời, mời bạn quay lại chủ đề phòng chống lừa đảo hoặc bấm nút "Báo cáo nghi ngờ" nếu gặp tình huống đáng ngờ.`;

let roundRobinIndex = 0;
const activeRequestsByIp = new Map();
const requestTimestampsByIp = new Map();
let lastCleanupAt = Date.now();

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function pruneOldRateLimitEntries(now) {
  if (now - lastCleanupAt < WINDOW_MS) return;
  lastCleanupAt = now;
  for (const [ip, timestamps] of requestTimestampsByIp.entries()) {
    const fresh = timestamps.filter((t) => now - t < WINDOW_MS);
    if (fresh.length === 0) {
      requestTimestampsByIp.delete(ip);
    } else {
      requestTimestampsByIp.set(ip, fresh);
    }
  }
  for (const [ip, count] of activeRequestsByIp.entries()) {
    if (count <= 0) activeRequestsByIp.delete(ip);
  }
}

function checkAndAcquireRateLimit(ip) {
  const now = Date.now();
  pruneOldRateLimitEntries(now);

  const inFlight = activeRequestsByIp.get(ip) || 0;
  if (inFlight >= MAX_CONCURRENT_PER_IP) {
    return { allowed: false };
  }

  const timestamps = (requestTimestampsByIp.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_MINUTE) {
    requestTimestampsByIp.set(ip, timestamps);
    return { allowed: false };
  }

  timestamps.push(now);
  requestTimestampsByIp.set(ip, timestamps);
  activeRequestsByIp.set(ip, inFlight + 1);
  return { allowed: true };
}

function releaseRateLimit(ip) {
  const current = activeRequestsByIp.get(ip) || 0;
  if (current <= 1) {
    activeRequestsByIp.delete(ip);
  } else {
    activeRequestsByIp.set(ip, current - 1);
  }
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  if (Buffer.isBuffer(req.body)) {
    return JSON.parse(req.body.toString('utf8'));
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_JSON_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function validateAndSanitizeImages(rawImages) {
  if (rawImages === undefined || rawImages === null) {
    return { ok: true, images: [] };
  }
  if (!Array.isArray(rawImages)) {
    return { ok: false, error: 'Danh sách hình ảnh không hợp lệ.' };
  }
  if (rawImages.length > MAX_IMAGES) {
    return { ok: false, error: `Chỉ hỗ trợ tối đa ${MAX_IMAGES} hình ảnh mỗi lần gửi.` };
  }

  const sanitized = [];
  for (const item of rawImages) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Dữ liệu hình ảnh không hợp lệ.' };
    }
    const mimeType = typeof item.mimeType === 'string' ? item.mimeType.trim().toLowerCase() : '';
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      return { ok: false, error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPEG, PNG hoặc WebP.' };
    }

    const rawData = typeof item.data === 'string' ? item.data.trim() : '';
    if (!rawData || rawData.startsWith('data:')) {
      return { ok: false, error: 'Dữ liệu ảnh phải là base64 thuần, không kèm tiền tố data URL.' };
    }
    if (Buffer.byteLength(rawData, 'utf8') > MAX_IMAGE_BASE64_BYTES) {
      return { ok: false, error: 'Dung lượng mỗi ảnh vượt quá giới hạn tối đa 1.5MB.' };
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(rawData)) {
      return { ok: false, error: 'Chuỗi base64 hình ảnh không hợp lệ.' };
    }

    sanitized.push({ mimeType, data: rawData });
  }

  return { ok: true, images: sanitized };
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const sanitized = [];
  const slice = rawHistory.slice(-MAX_HISTORY_ITEMS);
  for (const item of slice) {
    if (!item || typeof item !== 'object') continue;
    const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
    if (!role || typeof item.text !== 'string') continue;
    const text = item.text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text) continue;
    sanitized.push({ role, parts: [{ text }] });
  }
  return sanitized;
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

async function callGeminiModel({ model, apiKey, contents }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const url = `${GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents,
        generationConfig: {
          temperature: 0.3,
          topP: 0.9,
          maxOutputTokens: 750,
        },
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, status: response.status };
    }

    const reply = extractGeminiText(data);
    if (!reply) {
      return { ok: false, status: 502 };
    }

    return { ok: true, status: 200, reply };
  } catch (err) {
    return { ok: false, status: err?.name === 'AbortError' ? 504 : 503 };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: 'Phương thức không hợp lệ. Vui lòng gửi yêu cầu POST.',
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    if (err?.message === 'PAYLOAD_TOO_LARGE') {
      return res.status(413).json({
        error: 'Tổng dung lượng ảnh gửi lên quá lớn. Vui lòng chọn tối đa 3 ảnh nhỏ hơn nhé!',
      });
    }
    return res.status(400).json({
      error: 'Dữ liệu gửi lên không đúng định dạng JSON.',
    });
  }

  const rawMessage = body?.message === undefined ? '' : body.message;
  if (typeof rawMessage !== 'string') {
    return res.status(400).json({
      error: 'Nội dung tin nhắn không hợp lệ.',
    });
  }

  const trimmedMessage = rawMessage.trim();
  if (rawMessage.length > MAX_MESSAGE_LENGTH || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({
      error: `Tin nhắn vượt quá giới hạn tối đa ${MAX_MESSAGE_LENGTH} ký tự.`,
    });
  }

  const imageCheck = validateAndSanitizeImages(body?.images);
  if (!imageCheck.ok) {
    return res.status(400).json({
      error: imageCheck.error,
    });
  }

  if (!trimmedMessage && imageCheck.images.length === 0) {
    return res.status(400).json({
      error: 'Vui lòng nhập nội dung câu hỏi hoặc đính kèm ít nhất 1 hình ảnh trước khi gửi.',
    });
  }

  const clientIp = getClientIp(req);
  const rateCheck = checkAndAcquireRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return res.status(429).json({
      error: 'Bạn thao tác hơi nhanh, vui lòng đợi vài giây để Lá Chắn Số xử lý xong nhé!',
    });
  }

  try {
    const keys = String(process.env.GEMINI_API_KEYS || '')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (keys.length === 0) {
      return res.status(503).json({
        error: 'Hệ thống trợ lý AI đang tạm bảo trì cấu hình. Vui lòng thử lại sau ít phút.',
      });
    }

    const historyContents = sanitizeHistory(body?.history);
    const userParts = imageCheck.images.map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    }));
    userParts.push({
      text: trimmedMessage || DEFAULT_IMAGE_PROMPT,
    });

    const contents = [
      ...historyContents,
      { role: 'user', parts: userParts },
    ];

    const startIdx = roundRobinIndex % keys.length;
    roundRobinIndex = (roundRobinIndex + 1) % keys.length;

    let sawUpstreamRateLimit = false;

    for (const model of MODEL_PRIORITY) {
      for (let offset = 0; offset < keys.length; offset++) {
        const keyIndex = (startIdx + offset) % keys.length;
        const apiKey = keys[keyIndex];

        const result = await callGeminiModel({ model, apiKey, contents });
        if (result.ok) {
          return res.status(200).json({
            reply: result.reply,
            model,
          });
        }

        if (result.status === 429 || result.status === 503) {
          sawUpstreamRateLimit = true;
        }
      }
    }

    if (sawUpstreamRateLimit) {
      return res.status(503).json({
        error: 'Hệ thống AI hiện đang có nhiều lượt truy cập. Bạn vui lòng thử lại sau vài giây nhé!',
      });
    }

    return res.status(503).json({
      error: 'Hiện chưa thể kết nối tới trợ lý AI. Bạn vui lòng thử lại sau ít phút nhé!',
    });
  } finally {
    releaseRateLimit(clientIp);
  }
};
