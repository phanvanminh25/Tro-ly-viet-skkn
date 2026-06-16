/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Settings2,
  FileText,
  Sparkles,
  Wrench,
  BookOpen,
  MessageSquare,
  HelpingHand,
  User,
  ShieldAlert,
  Mail,
  Lock,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  LogIn
} from 'lucide-react';
import { EducationLevel, SKKNTemplate } from './types';
import DocumentEditor from './components/DocumentEditor';
import AIAssistantChat from './components/AIAssistantChat';
import Toolbox from './components/Toolbox';
import TopicSuggester from './components/TopicSuggester';
import AdminPanel from './components/AdminPanel';


const CLASSES_BY_LEVEL: Record<string, string[]> = {
  [EducationLevel.MAM_NON]: ['Nhà trẻ (3-24 tháng)', 'Mẫu giáo Bé (3-4 tuổi)', 'Mẫu giáo Nhỡ (4-5 tuổi)', 'Mẫu giáo Lớn (5-6 tuổi)'],
  [EducationLevel.TIEU_HOC]: ['Lớp 1', 'Lớp 2', 'Lớp 3', 'Lớp 4', 'Lớp 5'],
  [EducationLevel.THCS]: ['Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9'],
  [EducationLevel.THPT]: ['Lớp 10', 'Lớp 11', 'Lớp 12']
};

export default function App() {
  // 1. User Session Management States
  const [session, setSession] = useState<{ email: string; role: string; token: string } | null>(() => {
    try {
      const saved = localStorage.getItem('skkn_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });
  const [sessionVerifying, setSessionVerifying] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // 2. Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPasscode, setLoginPasscode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // 3. Configuration & Draft States
  const [level, setLevel] = useState<string>(() => {
    return localStorage.getItem('skkn_level') || EducationLevel.TIEU_HOC;
  });
  const [grade, setGrade] = useState<string>(() => {
    const saved = localStorage.getItem('skkn_grade');
    const lvl = localStorage.getItem('skkn_level') || EducationLevel.TIEU_HOC;
    const defaults = CLASSES_BY_LEVEL[lvl] || [];
    if (saved && defaults.includes(saved)) {
      return saved;
    }
    return defaults[0] || '';
  });
  const [subject, setSubject] = useState<string>(() => {
    return localStorage.getItem('skkn_subject') || 'Toán';
  });
  const [customSubject, setCustomSubject] = useState<string>(() => {
    return localStorage.getItem('skkn_custom_subject') || '';
  });
  const [pages, setPages] = useState<string>(() => {
    return localStorage.getItem('skkn_pages') || '20 trang';
  });
  const [template, setTemplate] = useState<string>(() => {
    return localStorage.getItem('skkn_template') || SKKNTemplate.CHUAN_BO;
  });
  const [topicTitle, setTopicTitle] = useState<string>(() => {
    return localStorage.getItem('skkn_topic_title') || '';
  });
  const [topicDescription, setTopicDescription] = useState<string>(() => {
    return localStorage.getItem('skkn_topic_description') || '';
  });

  // Current draft text synced from standard editor state
  const [draftText, setDraftText] = useState('');

  // Right column pane state: chat or tools
  const [rightPanelTab, setRightPanelTab] = useState<'chat' | 'tools'>('chat');

  // Helper local logout
  const handleLogoutLocal = () => {
    setSession(null);
    localStorage.removeItem('skkn_user_session');
    setShowAdminPanel(false);
  };

  // 4. Verification and Persistence Effects
  useEffect(() => {
    if (session) {
      setSessionVerifying(true);
      fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: session.token,
          email: session.email
        })
      })
        .then(async (res) => {
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Phiên làm việc đã hết hạn.');
          }
          return res.json();
        })
        .then((data) => {
          if (data.success && data.user) {
            setSession(data.user);
            localStorage.setItem('skkn_user_session', JSON.stringify(data.user));
          } else {
            throw new Error('Xác thực thất bại');
          }
        })
        .catch((err) => {
          console.error('[Session Verification Failed]:', err);
          handleLogoutLocal();
        })
        .finally(() => {
          setSessionVerifying(false);
        });
    }
  }, []);

  // Auto update grade when level changes to prevent invalid grades
  useEffect(() => {
    const available = CLASSES_BY_LEVEL[level] || [];
    if (!available.includes(grade)) {
      setGrade(available[0] || '');
    }
  }, [level]);

  // Save config values to localStorage
  useEffect(() => {
    localStorage.setItem('skkn_level', level);
    localStorage.setItem('skkn_grade', grade);
    localStorage.setItem('skkn_subject', subject);
    localStorage.setItem('skkn_custom_subject', customSubject);
    localStorage.setItem('skkn_pages', pages);
    localStorage.setItem('skkn_template', template);
    localStorage.setItem('skkn_topic_title', topicTitle);
    localStorage.setItem('skkn_topic_description', topicDescription);
  }, [level, grade, subject, customSubject, pages, template, topicTitle, topicDescription]);

  // Helper authentication handlers
  const handleLogout = async () => {
    if (session) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: session.token })
        });
      } catch (e) {
        console.error(e);
      }
    }
    handleLogoutLocal();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    if (!loginEmail.trim() || !loginPasscode.trim()) {
      setLoginError('Vui lòng nhập đầy đủ Email và Mã truy cập.');
      setLoginLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          passcode: loginPasscode.trim()
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Đăng nhập không thành công.');
      }

      const verifiedUser = data.user;
      setSession(verifiedUser);
      localStorage.setItem('skkn_user_session', JSON.stringify(verifiedUser));
      setLoginEmail('');
      setLoginPasscode('');
    } catch (err: any) {
      setLoginError(err.message || 'Sai thông tin hoặc tài khoản chưa được duyệt.');
    } finally {
      setLoginLoading(false);
    }
  };

  // 5. Early conditional returns (SAFE because all hooks are declared unconditionally at the top)
  if (sessionVerifying) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800">
        <div className="text-center space-y-4 font-sans">
          <GraduationCap className="w-12 h-12 text-emerald-600 animate-bounce mx-auto" />
          <p className="text-xs font-bold text-slate-500 animate-pulse uppercase tracking-wider">Đang kết nối cổng hệ thống bảo mật...</p>
        </div>
      </div>
    );
  }

  // Render Login security gate if no active approved session
  if (!session) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 animate-fade-in flex flex-col">
          {/* Logo & Intro banner */}
          <div className="p-8 text-center bg-linear-to-b from-emerald-50/50 to-white border-b border-slate-100 relative">
            <div className="mx-auto w-14 h-14 bg-emerald-600 rounded-2xl text-white shadow-md shadow-emerald-200 flex items-center justify-center mb-4">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight leading-snug">SOẠN THẢO SÁNG KIẾN KINH NGHIỆM</h2>
            <p className="text-xs text-slate-500 mt-2 font-medium">Hệ thống trợ lý AI hỗ trợ nghiên cứu khoa học giáo dục</p>
            <span className="absolute top-4 right-4 text-[9px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Bảo mật 100%
            </span>
          </div>

          <div className="p-8 space-y-6">
            {loginError && (
              <div className="bg-rose-50 border border-rose-100 text-rose-700 text-xs px-4 py-3 rounded-xl flex items-start gap-2.5 font-medium leading-relaxed">
                <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5">Email của bạn:</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nguyenvan-gv@school.edu.vn"
                    className="w-full text-xs pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1.5 font-sans">Mã khóa truy cập:</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="password"
                    value={loginPasscode}
                    onChange={(e) => setLoginPasscode(e.target.value)}
                    placeholder="Nhập mã được cung cấp bởi Admin"
                    className="w-full text-xs pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans font-semibold tracking-wider"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-150"
              >
                {loginLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Đăng nhập Hệ thống
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-slate-100 pt-5 text-[11px] leading-relaxed text-slate-500 space-y-2 font-sans bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p className="font-bold text-slate-700 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                Hướng dẫn kích hoạt tài khoản:
              </p>
              <p>
                Hệ thống chỉ phê duyệt cho những email được đăng ký bởi <strong>Ban giám hiệu / Quản trị viên</strong>. Mỗi giáo viên sau khi được duyệt sẽ nhận được Email đi kèm <strong>Mã truy cập riêng</strong>.
              </p>
              <p className="text-[10px] text-slate-400 font-mono">
                * Tai khoan Admin mac dinh: minhphan2605@gmail.com
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeSubject = subject === 'Khác' ? customSubject : subject;

  const handleSelectSuggestedTopic = (title: string, desc: string) => {
    setTopicTitle(title);
    setTopicDescription(desc);
    // Scroll to editor or focus
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAppendFromTools = (textToAppend: string) => {
    setDraftText(prev => prev + textToAppend);
    // Trigger update inside editor component
    const saved = localStorage.getItem('skkn_chapters');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Find what section is selected or default
      const outline = parsed['outline'] || '';
      parsed['outline'] = outline + textToAppend;
      localStorage.setItem('skkn_chapters', JSON.stringify(parsed));
      // Reload page state or let document editor handle it via storage trigger
      window.dispatchEvent(new Event('storage'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Top Professional Header */}
      <header className="bg-white border-b border-slate-150 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl text-white shadow-sm shadow-emerald-200">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-lg text-slate-800 tracking-tight leading-none">
                  Trợ lý Viết Sáng kiến Kinh nghiệm
                </h1>
                <span className="hidden md:inline-block text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  Chuẩn Bộ GD&ĐT v4.1
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Giải pháp AI đồng hành cùng Giáo viên Việt Nam nâng tầm chất lượng khoa học sư phạm
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 justify-end">
            {session && (
              <div className="text-xs text-right bg-slate-50 border border-slate-150 p-2 rounded-xl flex items-center gap-2">
                <div className="text-left font-sans">
                  <p className="font-bold text-slate-700 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    {session.email}
                  </p>
                  <button
                    onClick={handleLogout}
                    className="text-[10px] text-rose-600 hover:text-rose-800 font-extrabold hover:underline mt-0.5 block transition-colors cursor-pointer text-left"
                  >
                    Đăng xuất
                  </button>
                </div>
              </div>
            )}

            {session && session.role === 'admin' && (
              <button
                onClick={() => setShowAdminPanel(true)}
                className="py-2.5 px-3.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 shadow-sm shadow-indigo-150 transition-all cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                Bảng Admin
              </button>
            )}

            <div className="text-xs text-right hidden lg:block">
              <p className="font-bold text-slate-700">Chuyên viên tư vấn độc lập</p>
              <p className="text-slate-400 font-mono text-[9px] mt-0.5">models/gemini-3.5-flash</p>
            </div>
            <div className="h-8 w-[1px] bg-slate-200 hidden lg:block" />
            <div className="text-xs font-semibold bg-slate-100 border border-slate-200 p-1.5 px-3 rounded-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sẵn sàng làm việc
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="max-w-7xl mx-auto px-4 py-6 flex-grow flex flex-col gap-6 w-full">
        {/* Top welcome disclaimer or helpful tip */}
        <div className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-4 flex items-start gap-3">
          <HelpingHand className="w-5 h-5 text-emerald-600 mt-0.5 flex-none" />
          <div className="text-xs leading-relaxed text-slate-700 space-y-1">
            <p className="font-bold text-emerald-800">💡 Bí quyết viết SKKN đạt điểm xuất sắc cấp Tỉnh/Thành phố:</p>
            <p>
              Đầu tiên, hãy nhập <strong>Cấp học</strong> và <strong>Môn học</strong>, sau đó nhấn <strong>"🤖 Gợi ý Đề tài mới"</strong> học thuật phía dưới để nhận các tên đề tài đổi mới. Sao chép đề tài bạn thích, sau đó sử dụng hệ thống soạn thảo từng chương ở cột giữa để tiến hành viết nội dung sâu sắc. Hãy dán đoạn văn thô cần chỉnh lý vào <strong>Hộp công cụ</strong> bên phải để viết lại theo phong cách mong muốn.
            </p>
          </div>
        </div>

        {/* 3-Column Work Bench Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Column 1: Configuration Form (4/12 cols) */}
          <section className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-2">
                <Settings2 className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-sm">Cấu hình Đề tài</h3>
              </div>

              {/* Education Level Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Cấp học:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.values(EducationLevel).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setLevel(lvl)}
                      className={`py-1.5 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        level === lvl
                          ? 'border-emerald-600 bg-emerald-50/50 text-emerald-700'
                          : 'border-slate-200 hover:border-slate-350 bg-white text-slate-600'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grade/Class Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Lớp/Khối lớp:</label>
                <div className="flex flex-wrap gap-1.5">
                  {(CLASSES_BY_LEVEL[level] || []).map((grd) => (
                    <button
                      key={grd}
                      onClick={() => setGrade(grd)}
                      className={`py-1 px-2.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                        grade === grd
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {grd}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Môn học/Lĩnh vực:</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white font-medium"
                >
                  <option value="Toán">Toán học</option>
                  <option value="Ngữ văn">Ngữ văn</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Tin học">Tin học</option>
                  <option value="Vật lý">Vật lý</option>
                  <option value="Hóa học">Hóa học</option>
                  <option value="Sinh học">Sinh học</option>
                  <option value="Lịch sử & Địa lý">Lịch sử & Địa lý</option>
                  <option value="Giáo dục công dân">Giáo dục công dân</option>
                  <option value="Mỹ thuật - Âm nhạc">Mỹ thuật - Âm nhạc</option>
                  <option value="Chuyên đề trải nghiệm">Chuyên đề trải nghiệm</option>
                  <option value="Khác">Khác (-Nhập tay bên dưới-)</option>
                </select>

                {subject === 'Khác' && (
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="Nhập tên môn học khác..."
                    className="w-full p-2 mt-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                  />
                )}
              </div>

              {/* Desired Page Count */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Quy mô trang mong muốn:</label>
                <select
                  value={pages}
                  onChange={(e) => setPages(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white font-medium animate-fade-in"
                >
                  <option value="10 trang">10 trang (Tầm Trung bình / Cấp Trường)</option>
                  <option value="20 trang">20 trang (Chuẩn mực / Cấp Quận, Huyện)</option>
                  <option value="30 trang">30 trang (Chuyên sâu / Cấp Tỉnh, Thành phố)</option>
                </select>
              </div>

              {/* Template Type */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Mẫu cấu trúc báo cáo:</label>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white font-medium"
                >
                  {Object.values(SKKNTemplate).map((tmpl, idx) => (
                    <option key={idx} value={tmpl}>
                      {tmpl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="h-[1px] bg-slate-100" />

              {/* Specific Title Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên đề tài đã chọn:</label>
                <textarea
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="Hãy gõ đề tài của bạn, hoặc click chọn các gợi ý đề tài đổi mới đột phá ở mục bên dưới..."
                  className="w-full h-24 p-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans leading-relaxed resize-none"
                />
              </div>

              {/* Extra context description */}
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Mô tả định hướng thêm (tùy chọn):</label>
                <input
                  type="text"
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                  placeholder="Ví dụ: áp dụng cho học sinh lớp 4C, dùng Canva..."
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                />
              </div>
            </div>

            {/* Brainstorming suggestions panel built-in to the side */}
            <TopicSuggester
              level={level}
              grade={grade}
              subject={activeSubject}
              onSelectTopic={handleSelectSuggestedTopic}
            />
          </section>

          {/* Column 2: Document Editor Workspace (5/12 cols) */}
          <section className="lg:col-span-5 flex flex-col h-full">
            <DocumentEditor
              level={level}
              grade={grade}
              subject={activeSubject}
              pages={pages}
              template={template}
              topicTitle={topicTitle}
              topicDescription={topicDescription}
              draftText={draftText}
              onUpdateDraft={setDraftText}
            />
          </section>

          {/* Column 3: Chat Assistant & Plagiarism/Style reviews (3/12 cols) */}
          <section className="lg:col-span-4 space-y-6">
            
            {/* Tab Swapping headers on right column */}
            <div className="flex bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden p-1 gap-1">
              <button
                onClick={() => setRightPanelTab('chat')}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  rightPanelTab === 'chat'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Tham vấn Chuyên gia (Hội đồng)
              </button>
              <button
                onClick={() => setRightPanelTab('tools')}
                className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  rightPanelTab === 'tools'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                Hộp Công cụ (Số liệu, văn phong)
              </button>
            </div>

            {/* Selected panel pane render */}
            {rightPanelTab === 'chat' ? (
              <div className="h-[580px]">
                <AIAssistantChat
                  level={level}
                  grade={grade}
                  subject={activeSubject}
                  topicTitle={topicTitle}
                />
              </div>
            ) : (
              <div className="h-[580px]">
                <Toolbox
                  currentDraft={draftText}
                  onAppendDraft={handleAppendFromTools}
                  level={level}
                  grade={grade}
                  subject={activeSubject}
                  topicTitle={topicTitle}
                />
              </div>
            )}
            
          </section>

        </div>
      </main>

      {/* Footer Area */}
      <footer className="bg-white border-t border-slate-150 py-6 mt-12 bg-linear-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            © 2026 Trợ lý Sáng kiến Kinh nghiệm Sư phạm Giáo dục Việt Nam.
          </p>
          <p className="text-[10px] text-slate-400 font-sans max-w-2xl mx-auto leading-relaxed">
            Hệ thống này được nghiên cứu và thiết lập dựa trên quy chế đánh giá, công nhận sáng kiến ngành giáo dục của Bộ Giáo dục và Đào tạo Việt Nam. Chúc quý thầy cô gặt hái kết quả xuất sắc trong sự nghiệp đổi mới sáng tạo dạy học!
          </p>
        </div>
      </footer>

      {showAdminPanel && session && (
        <AdminPanel
          session={session}
          onClose={() => setShowAdminPanel(false)}
        />
      )}
    </div>
  );
}
