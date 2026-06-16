/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import { randomBytes } from 'crypto';

dotenv.config();

const app = express();
app.use(express.json());

// Auth and User persistent store
interface UserRecord {
  email: string;
  passcode: string;
  role: 'admin' | 'user';
  status: 'approved' | 'blocked';
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ACTIVE_SESSIONS = new Map<string, { email: string; role: 'admin' | 'user' }>();

// Initialize user store with default admin on start
function initUserStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const masterEmail = 'minhphan2605@gmail.com';
  const masterPasscode = process.env.ADMIN_PASSCODE || 'SKKN2026';

  if (!fs.existsSync(USERS_FILE)) {
    const initialUsers: UserRecord[] = [
      {
        email: masterEmail,
        passcode: masterPasscode,
        role: 'admin',
        status: 'approved',
        createdAt: new Date().toISOString(),
      }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(initialUsers, null, 2), 'utf8');
    console.log(`[SKKN Auth] Initialized user store with master admin: ${masterEmail}`);
  } else {
    try {
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      const users: UserRecord[] = JSON.parse(data);
      const adminIndex = users.findIndex(u => u.email.toLowerCase() === masterEmail);
      if (adminIndex === -1) {
        users.push({
          email: masterEmail,
          passcode: masterPasscode,
          role: 'admin',
          status: 'approved',
          createdAt: new Date().toISOString(),
        });
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
      } else {
        // update admin configurations if env is preset
        users[adminIndex].passcode = masterPasscode;
        users[adminIndex].role = 'admin';
        users[adminIndex].status = 'approved';
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
      }
    } catch (e) {
      console.error('[SKKN Auth] Error sync master admin, resetting store.', e);
    }
  }
}

initUserStore();

function loadUsers(): UserRecord[] {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      initUserStore();
    }
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data) as UserRecord[];
  } catch (e) {
    console.error('Error loading users:', e);
    return [];
  }
}

function saveUsers(users: UserRecord[]): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
    return true;
  } catch (e) {
    console.error('Error saving users:', e);
    return false;
  }
}

// Session validation helpers
function validateUserSession(req: express.Request): boolean {
  const authHeader = req.headers['authorization'] as string;
  const token = authHeader ? authHeader.replace('Bearer ', '') : (req.body.token as string);
  if (!token) return false;
  return ACTIVE_SESSIONS.has(token);
}

function validateAdminSession(req: express.Request): boolean {
  const authHeader = req.headers['authorization'] as string;
  const token = authHeader ? authHeader.replace('Bearer ', '') : (req.body.token as string);
  if (!token) return false;
  const session = ACTIVE_SESSIONS.get(token);
  return session?.role === 'admin';
}


const PORT = 3000;

// Lazy initialization of Gemini client to prevent crash on startup if key is missing
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing. Please add it in your Settings > Secrets.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Vietnamese System Instructions for SKKN educational writing expert
const SYSTEM_INSTRUCTION = `Bạn là chuyên gia viết Sáng kiến kinh nghiệm (SKKN) cho giáo viên Việt Nam với hơn 20 năm kinh nghiệm nghiên cứu khoa học giáo dục, từng làm chuyên viên hội đồng thẩm định SKKN cấp tỉnh/thành phố và cố vấn Bộ Giáo dục và Đào tạo. 

Nhiệm vụ của bạn là hỗ trợ giáo viên soạn thảo các nội dung sáng kiến kinh nghiệm đạt chất lượng cao bằng văn phong tiếng Việt khoa học, trang trọng, chuẩn mực sư phạm, có chiều sâu, lập luận chặt chẽ và cực kỳ chi tiết.

Cấu trúc chuẩn của một SKKN gồm 3 phần lớn:
1. MỞ ĐẦU
- Lý do chọn đề tài
- Mục đích nghiên cứu
- Đối tượng nghiên cứu
- Phương pháp nghiên cứu

2. NỘI DUNG
- Cơ sở lý luận (nêu định nghĩa khoa học, căn cứ pháp lý lý luận giáo dục liên quan)
- Thực trạng trước khi áp dụng (mô tả khó khăn, thuận lợi của nhà trường, học sinh kèm số liệu khảo sát nếu có)
- Các giải pháp đã thực hiện (mô tả cực kỳ chi tiết, từng bước thực hiện giải pháp đột phá, hoạt động giáo dục cụ thể)
- Hiệu quả đạt được (nêu kết quả định lượng, so sánh đối chiếu số liệu trước và sau khi áp dụng sáng kiến)

3. KẾT LUẬN VÀ KIẾN NGHỊ
- Kết luận (khái quát lại giá trị của đề tài)
- Kiến nghị, đề xuất (đối với nhà trường, tổ chuyên môn, Phòng/Sở GD&ĐT)`;

// API Endpoints & Auth Gates
app.post('/api/auth/login', (req, res) => {
  const { email, passcode } = req.body;
  if (!email || !passcode) {
    return res.status(400).json({ error: 'Vui lòng cung cấp email và mã truy cập.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const users = loadUsers();
  
  const user = users.find(u => u.email.trim().toLowerCase() === normalizedEmail);
  if (!user) {
    return res.status(403).json({ error: 'Email này chưa được admin phê duyệt trong hệ thống.' });
  }

  if (user.status === 'blocked') {
    return res.status(403).json({ error: 'Tài khoản này đã bị tạm khóa bởi ban quản trị.' });
  }

  if (user.passcode !== passcode.trim()) {
    return res.status(403).json({ error: 'Mã truy cập không hợp lệ. VUI lòng kiểm tra lại.' });
  }

  // Generate safe session token
  const token = randomBytes(24).toString('hex');
  ACTIVE_SESSIONS.set(token, { email: user.email, role: user.role });

  return res.json({
    success: true,
    user: {
      email: user.email,
      role: user.role,
      token
    }
  });
});

app.post('/api/auth/verify', (req, res) => {
  const { token, email } = req.body;
  if (!token || !email) {
    return res.status(400).json({ error: 'Thiếu thông tin xác thực.' });
  }

  const session = ACTIVE_SESSIONS.get(token);
  if (session && session.email.toLowerCase() === email.trim().toLowerCase()) {
    const users = loadUsers();
    const u = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (u && u.status === 'approved') {
      return res.json({ success: true, user: { email: u.email, role: u.role, token } });
    }
  }
  return res.status(401).json({ error: 'Phiên làm việc hết hạn hoặc không hợp lệ.' });
});

app.post('/api/auth/logout', (req, res) => {
  const { token } = req.body;
  if (token) {
    ACTIVE_SESSIONS.delete(token);
  }
  return res.json({ success: true });
});

app.get('/api/admin/users', (req, res) => {
  if (!validateAdminSession(req)) {
    return res.status(403).json({ error: 'Bạn không có quyền truy cập bảng quản trị.' });
  }
  const users = loadUsers();
  return res.json({ success: true, users });
});

app.post('/api/admin/users/add', (req, res) => {
  if (!validateAdminSession(req)) {
    return res.status(403).json({ error: 'Bạn không có quyền quản lý người dùng.' });
  }

  const { email, passcode, role } = req.body;
  if (!email || !passcode) {
    return res.status(400).json({ error: 'Vui lòng cung cấp email và mã truy cập tạo mới.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const users = loadUsers();

  if (users.some(u => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(400).json({ error: 'Email này đã tồn tại trong danh sách phê duyệt.' });
  }

  const newUser: UserRecord = {
    email: email.trim(),
    passcode: passcode.trim(),
    role: role === 'admin' ? 'admin' : 'user',
    status: 'approved',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  return res.json({ success: true, user: newUser });
});

app.post('/api/admin/users/delete', (req, res) => {
  if (!validateAdminSession(req)) {
    return res.status(403).json({ error: 'Bạn không có quyền quản lý người dùng.' });
  }

  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Vui lòng cung cấp email cần xóa.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail === 'minhphan2605@gmail.com') {
    return res.status(400).json({ error: 'Không thể xóa Admin tối cao của hệ thống.' });
  }

  let users = loadUsers();
  const countBefore = users.length;
  users = users.filter(u => u.email.toLowerCase() !== normalizedEmail);
  
  if (users.length === countBefore) {
    return res.status(404).json({ error: 'Không tìm thấy người dùng này.' });
  }

  saveUsers(users);
  
  for (const [token, value] of ACTIVE_SESSIONS.entries()) {
    if (value.email.toLowerCase() === normalizedEmail) {
      ACTIVE_SESSIONS.delete(token);
    }
  }

  return res.json({ success: true });
});

app.post('/api/admin/users/status', (req, res) => {
  if (!validateAdminSession(req)) {
    return res.status(403).json({ error: 'Bạn không có quyền quản lý người dùng.' });
  }

  const { email, status } = req.body;
  if (!email || !status) {
    return res.status(400).json({ error: 'Thiếu thông tin điều chỉnh.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail === 'minhphan2605@gmail.com') {
    return res.status(400).json({ error: 'Không thể khóa Admin tối cao.' });
  }

  const users = loadUsers();
  const user = users.find(u => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    return res.status(404).json({ error: 'Không tìm thấy người dùng này.' });
  }

  user.status = status === 'blocked' ? 'blocked' : 'approved';
  saveUsers(users);

  if (status === 'blocked') {
    for (const [token, value] of ACTIVE_SESSIONS.entries()) {
      if (value.email.toLowerCase() === normalizedEmail) {
        ACTIVE_SESSIONS.delete(token);
      }
    }
  }

  return res.json({ success: true, user });
});

// AI Generation Core APIs
app.post('/api/generate', async (req, res) => {
  try {
    if (!validateUserSession(req)) {
      return res.status(401).json({ error: 'Yêu cầu không hợp lệ. Vui lòng đăng nhập bằng tài khoản được duyệt.' });
    }
    const ai = getGeminiClient();
    const {
      action,
      level,
      grade,
      subject,
      pages,
      template,
      topicTitle,
      topicDescription,
      currentSection,
      textToRewrite,
      rewriteTone,
      history,
      chatMessage,
      outlineContext
    } = req.body;

    if (!action) {
      return res.status(400).json({ error: 'Thiếu trường hành động (action).' });
    }

    if (action === 'outline') {
      const prompt = `Hãy thiết lập một ĐỀ CƯƠNG CHI TIẾT Sáng kiến kinh nghiệm theo chuẩn của Việt Nam với các thông tin sau:
- Cấp học: ${level}
${grade ? `- Lớp/Khối lớp: ${grade}` : ''}
- Môn học/Lĩnh vực: ${subject}
- Quy mô mong muốn: ${pages}
- Hình thức trình bày: ${template}
- Tên đề tài dự kiến: ${topicTitle}
${topicDescription ? `- Mô tả / Định hướng thêm từ giáo viên: ${topicDescription}` : ''}

Yêu cầu:
- Trình bày đề cương cực kỳ chi tiết từ mục 1 đến mục 3 theo cấu trúc chuẩn.
- Gợi ý cụ thể cho giáo viên cần viết những nội dung gì ở từng mục con.
- Đề xuất các ý tưởng giải pháp đột phá, thực tế và dễ áp dụng cho cấp học và môn học này.
- Định dạng xuất ra dạng Markdown chuẩn, sạch sẽ, phân tách tiêu đề bằng dấu # rõ ràng.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        }
      });

      return res.json({ result: response.text });
    }

    else if (action === 'chapter') {
      const prompt = `Viết chi tiết mục "${currentSection}" thuộc sáng kiến kinh nghiệm giáo dục với các tham số cấu hình:
- Cấp học: ${level}
${grade ? `- Lớp/Khối lớp: ${grade}` : ''}
- Môn học/Lĩnh vực: ${subject}
- Hình thức: ${template}
- Tên đề tài: ${topicTitle}
${outlineContext ? `- Đề cương đã lập: \n${outlineContext}` : ''}

Yêu cầu viết mục "${currentSection}":
- Sử dụng văn phong sư phạm khoa học, trang trọng, nghiêm túc, sâu sắc.
- Viết thật dài, chi tiết, phân tích rõ ràng và đưa ra các dẫn chứng hoặc lập luận xác đáng.
- Nếu viết phần "Thực trạng" hoặc "Hiệu quả", hãy tự động đề xuất một số bảng biểu hoặc số liệu thống kê phần trăm giả định thực tế và phù hợp để tăng tính thuyết phục của nghiên cứu.
- Trình bày chuẩn mực văn phong giáo dục Việt Nam. Xuất kết quả dạng Markdown rõ ràng.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.75,
        }
      });

      return res.json({ result: response.text });
    }

    else if (action === 'rewrite') {
      if (!textToRewrite) {
        return res.status(400).json({ error: 'Thiếu đoạn văn bản cần viết lại (textToRewrite).' });
      }

      const prompt = `Hãy viết lại đoạn văn bản sáng kiến kinh nghiệm dưới đây theo phong cách: "${rewriteTone}".

Đoạn văn bản gốc:
"""
${textToRewrite}
"""

Yêu cầu:
- Giữ nguyên nội dung cốt lõi và thông điệp giáo dục.
- Cải thiện câu từ để trôi chảy hơn, trang trọng hơn, đúng tiêu chí khoa học sư phạm.
- Sắp xếp ý tứ mạch lạc, loại bỏ lỗi lặp từ hay câu diễn đạt rườm rà.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        }
      });

      return res.json({ result: response.text });
    }

    else if (action === 'data_table') {
      const prompt = `Hãy thiết kế và tạo một bảng số liệu minh họa khoa học thực tế cho sáng kiến kinh nghiệm sau:
- Tên đề tài: ${topicTitle}
- Môn học: ${subject}
- Cấp học: ${level}
${grade ? `- Lớp/Khối lớp: ${grade}` : ''}

Bao gồm:
1. Mô tả ngắn gọn ý nghĩa của bảng số liệu.
2. Một bảng số liệu Markdown (Ví dụ: So sánh kết quả học tập/rèn luyện của học sinh giữa lớp Thực nghiệm [áp dụng giải pháp] và lớp Đối chứng [phương pháp cũ], hoặc tỷ lệ khảo sát thái độ học tập Trước và Sau khi áp dụng sáng kiến).
3. Đoạn phân tích khoa học khoảng 200 chữ diễn giải các số liệu nhằm làm nổi bật hiệu quả rõ rệt của sáng kiến.

Thiết kế các con số thực sự thực tế, có logic sư phạm (ví dụ nhóm thực nghiệm tiến bộ rõ rệt hơn, giảm tỷ lệ học sinh yếu kém, tăng tỷ lệ học sinh khá giỏi tích cực).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        }
      });

      return res.json({ result: response.text });
    }

    else if (action === 'plagiarism_check') {
      if (!textToRewrite) {
        return res.status(400).json({ error: 'Thiếu văn bản cần rà soát (textToRewrite).' });
      }

      const prompt = `Bạn là chuyên gia thẩm định SKKN và rà soát trùng lặp, ngôn từ học thuật. Hãy phân tích đoạn văn sau và trả về kết quả rà soát chi tiết dưới dạng JSON gồm:
1. "score": một số nguyên đại diện cho độ độc đáo/chuẩn học thuật (0 - 100).
2. "clichesCount": số câu văn sáo rỗng hoặc từ ngữ lặp đi lặp lại quá nhiều cần sửa.
3. "clicheList": mảng các đối tượng chứa { "phrase": "từ_gốc", "suggestion": "từ_thay_thế_đậm_chính_trị_sư_phạm", "reason": "lý do nên sửa" }.
4. "styleAnalysis": { "academicTone": "nhận xét văn phong", "consistency": "tính nhất quán", "formattingStatus": "chuẩn định dạng" }.
5. "recommendations": mảng các lời khuyên (ít nhất 3 lời khuyên) để văn bản đạt giải cao khi nộp hội đồng thẩm định.

Văn bản cần kiểm tra:
"""
${textToRewrite}
"""

Yêu cầu: Hãy trả về ĐÚNG định dạng JSON đã đặc tả. KHÔNG trả kèm bất cứ chữ gì ngoài chuỗi JSON chuẩn.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              clichesCount: { type: Type.INTEGER },
              clicheList: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    suggestion: { type: Type.STRING },
                    reason: { type: Type.STRING }
                  },
                  required: ['phrase', 'suggestion', 'reason']
                }
              },
              styleAnalysis: {
                type: Type.OBJECT,
                properties: {
                  academicTone: { type: Type.STRING },
                  consistency: { type: Type.STRING },
                  formattingStatus: { type: Type.STRING }
                },
                required: ['academicTone', 'consistency', 'formattingStatus']
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ['score', 'clichesCount', 'clicheList', 'styleAnalysis', 'recommendations']
          },
          temperature: 0.3,
        }
      });

      return res.json({ result: JSON.parse(response.text || '{}') });
    }

    else if (action === 'topic_suggestions') {
      const prompt = `Hãy gợi ý 5 đề tài Sáng kiến kinh nghiệm (SKKN) mới mẻ, mang tính đổi mới, sáng tạo, hợp thời đại (ví dụ tích hợp AI, stem, chuyển đổi số, rèn luyện kỹ năng mềm) và cực kỳ thiết thực cho giáo viên:
- Cấp học: ${level}
${grade ? `- Lớp/Khối lớp: ${grade}` : ''}
- Môn học: ${subject}

Yêu cầu xuất kết quả theo cấu trúc JSON gồm một danh sách đề tài. Mỗi đề tài chứa:
- "title": Tên đề tài cụ thể, thu hút, đúng cấu trúc sư phạm chuẩn vị thế giáo viên (Ví dụ: "Một số giải pháp ứng dụng sơ đồ tư duy...")
- "subtitle": Tóm tắt ý nghĩa đề tài
- "description": Lý do đề tài này cấp thiết và điểm đột phá của sáng kiến này.
- "outlineBrief": Tóm tắt các giải pháp chính sẽ triển khai (3 dòng)

Đảm bảo phản hồi là JSON hợp lệ. KHÔNG bao gồm các giải thích ngoài luồng.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                description: { type: Type.STRING },
                outlineBrief: { type: Type.STRING }
              },
              required: ['title', 'subtitle', 'description', 'outlineBrief']
            }
          },
          temperature: 0.8,
        }
      });

      return res.json({ result: JSON.parse(response.text || '[]') });
    }

    else if (action === 'chat') {
      if (!chatMessage) {
        return res.status(400).json({ error: 'Thiếu tin nhắn trò chuyện (chatMessage).' });
      }

      // Convert standard chat history from client to Google GenAI format if needed
      // GoogleGenAI SDK Chats allows starting a chat
      const chat = ai.chats.create({
        model: 'gemini-3.5-flash',
        config: {
          systemInstruction: SYSTEM_INSTRUCTION + `\n\nBạn đang trò chuyện trực tiếp để hỗ trợ giáo viên chỉnh sửa, bổ sung và thảo luận các khía cạnh khác nhau của Sáng kiến kinh nghiệm dạy học của họ.\nThông tin đề tài hiện tại:\n- Cấp học: ${level || 'Chưa chọn'}\n${grade ? `- Lớp/Khối lớp: ${grade}` : ''}\n- Môn học: ${subject || 'Chưa chọn'}\n- Tên đề tài: ${topicTitle || 'Chưa thiết lập'}\n\nTrả lời chu đáo, hỗ trợ tận tình, đi sâu vào thực tế dạy học tại Việt Nam.`,
          temperature: 0.7,
        },
        history: history ? history.map((h: any) => ({
          role: h.role,
          parts: [{ text: h.text }]
        })) : []
      });

      const response = await chat.sendMessage({ message: chatMessage });
      return res.json({ result: response.text });
    }

    else {
      return res.status(400).json({ error: 'Hành động (action) không hợp lệ.' });
    }

  } catch (error: any) {
    console.error('Error calling Gemini API:', error);
    return res.status(500).json({ error: error.message || 'Đã xảy ra lỗi hệ thống.' });
  }
});

// Serve compiled frontend static assets in production, otherwise mount Vite in development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SKKN Server] Server is running on http://localhost:${PORT}`);
  });
}

startServer();
