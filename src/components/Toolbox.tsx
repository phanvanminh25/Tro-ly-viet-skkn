/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { RefreshCw, BarChart2, ShieldAlert, Check, Copy, AlertCircle, FileText, ArrowRight } from 'lucide-react';
import { PlagiarismCheckResult } from '../types';

interface ToolboxProps {
  currentDraft: string;
  onAppendDraft: (text: string) => void;
  level: string;
  grade: string;
  subject: string;
  topicTitle: string;
}

export default function Toolbox({ currentDraft, onAppendDraft, level, grade, subject, topicTitle }: ToolboxProps) {
  const [activeTab, setActiveTab] = useState<'rewrite' | 'stats' | 'plagiarism'>('rewrite');
  const [loading, setLoading] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  // States for Rewrite
  const [textToRewrite, setTextToRewrite] = useState('');
  const [rewriteTone, setRewriteTone] = useState('Văn phong giáo dục truyền thống - Chuẩn mực');
  const [rewriteResult, setRewriteResult] = useState('');

  // States for Stats Table
  const [statsResult, setStatsResult] = useState('');

  // States for Plagiarism Audit
  const [plagiarismText, setPlagiarismText] = useState('');
  const [plagiarismResult, setPlagiarismResult] = useState<PlagiarismCheckResult | null>(null);

  const TONES = [
    'Văn phong giáo dục truyền thống - Chuẩn mực',
    'Văn phong cải tiến - Đổi mới sáng tạo',
    'Văn phong phân tích khoa học - Nhiều số liệu',
    'Văn phong nghị luận - Thuyết phục cao',
    'Văn phong ngắn gọn - Súc tích cô đọng'
  ];

  const handleRewrite = async () => {
    const text = textToRewrite || currentDraft;
    if (!text) {
      alert('Vui lòng nhập đoạn văn bản hoặc chuẩn bị bản thảo trước khi viết lại.');
      return;
    }
    setLoading(true);
    let token = '';
    try {
      const s = localStorage.getItem('skkn_user_session');
      if (s) token = JSON.parse(s).token || '';
    } catch(e){}

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'rewrite',
          textToRewrite: text,
          rewriteTone,
        }),
      });
      const data = await response.json();
      setRewriteResult(data.result || '');
    } catch (err) {
      console.error(err);
      alert('Không thể thực hiện viết lại văn bản.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDataTable = async () => {
    if (!topicTitle) {
      alert('Vui lòng cấu hình tên đề tài ở mục bên trước khi tạo bảng số liệu.');
      return;
    }
    setLoading(true);
    let token = '';
    try {
      const s = localStorage.getItem('skkn_user_session');
      if (s) token = JSON.parse(s).token || '';
    } catch(e){}

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'data_table',
          level,
          grade,
          subject,
          topicTitle,
        }),
      });
      const data = await response.json();
      setStatsResult(data.result || '');
    } catch (err) {
      console.error(err);
      alert('Không thể tạo bảng số liệu.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlagiarismCheck = async () => {
    const text = plagiarismText || currentDraft;
    if (!text) {
      alert('Vui lòng nhập văn bản hoặc chuẩn bị bản thảo trước khi kiểm tra.');
      return;
    }
    setLoading(true);
    setPlagiarismResult(null);
    let token = '';
    try {
      const s = localStorage.getItem('skkn_user_session');
      if (s) token = JSON.parse(s).token || '';
    } catch(e){}

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'plagiarism_check',
          textToRewrite: text,
        }),
      });
      const data = await response.json();
      setPlagiarismResult(data.result || null);
    } catch (err) {
      console.error(err);
      alert('Đã xảy ra lỗi khi phân tích văn phong giáo dục.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 overflow-hidden flex flex-col h-full">
      {/* Tabs list */}
      <div className="flex border-b border-slate-150 bg-slate-50">
        <button
          onClick={() => { setActiveTab('rewrite'); }}
          className={`flex-1 py-3 px-4 font-medium text-xs flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'rewrite'
              ? 'border-emerald-600 text-emerald-700 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Viết lại theo văn phong khác
        </button>
        <button
          onClick={() => { setActiveTab('stats'); }}
          className={`flex-1 py-3 px-4 font-medium text-xs flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'stats'
              ? 'border-emerald-600 text-emerald-700 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          Tạo bảng số liệu minh họa
        </button>
        <button
          onClick={() => { setActiveTab('plagiarism'); }}
          className={`flex-1 py-3 px-4 font-medium text-xs flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'plagiarism'
              ? 'border-emerald-600 text-emerald-700 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Kiểm tra Đạo văn & Sư phạm
        </button>
      </div>

      {/* Pane Content */}
      <div className="p-5 flex-1 overflow-y-auto min-h-[380px]">
        {activeTab === 'rewrite' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Dán văn bản cần viết lại (Hoặc để trống để sử dụng bản thảo hiện tại)
              </label>
              <textarea
                value={textToRewrite}
                onChange={(e) => setTextToRewrite(e.target.value)}
                placeholder="Nhập vào các ý sơ khai, cụm từ thô chưa chuốt... Trợ lý sẽ viết lại hoàn chỉnh theo tầm học thuật."
                className="w-full h-32 p-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans resize-none"
              />
            </div>

            <div className="flex gap-4 items-center">
              <div className="flex-1">
                <label className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                  Chọn định hướng văn phong
                </label>
                <select
                  value={rewriteTone}
                  onChange={(e) => setRewriteTone(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white font-medium"
                >
                  {TONES.map((t, i) => (
                    <option key={i} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleRewrite}
                disabled={loading}
                className="mt-5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm shadow-emerald-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
                    Đang viết lại...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    Chuyển đổi văn phong
                  </>
                )}
              </button>
            </div>

            {rewriteResult && (
              <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-lg animate-fade-in">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-emerald-800">Kết quả văn phong mới:</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleCopy(rewriteResult)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                    >
                      {copiedText ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Chép</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => onAppendDraft(`\n\n${rewriteResult}`)}
                      className="p-1 px-2 text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-md text-[11px] font-medium transition-colors flex items-center gap-0.5 cursor-pointer"
                    >
                      Chèn bản thảo <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line max-h-52 overflow-y-auto pr-1">
                  {rewriteResult}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-100 p-4 rounded-lg">
              <span className="block text-xs font-bold text-slate-700 mb-1">Mô phỏng Số liệu Khoa học thực chứng</span>
              <p className="text-slate-500 text-xs leading-relaxed">
                Các con số thống kê kết quả học tập (Nhóm thực nghiệm đối chứng, khảo sát chuyên đề, chỉ số thực tế sau chuyên đề) giúp Sáng kiến kinh nghiệm của bạn trở nên chuyên nghiệp, thuyết phục hơn, dễ dàng nâng tầm điểm đánh giá từ Hội đồng.
              </p>
            </div>

            <button
              onClick={handleGenerateDataTable}
              disabled={loading || !topicTitle}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-emerald-50"
            >
              {loading ? (
                <>
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                  Đang thiết lập bảng biểu và phân tích số liệu...
                </>
              ) : (
                <>
                  <BarChart2 className="w-4 h-4" />
                  Thiết lập Bảng số liệu đối chứng khoa học
                </>
              )}
            </button>

            {!topicTitle && (
              <p className="text-[10px] text-amber-600 text-center flex items-center justify-center gap-1 font-medium bg-amber-50 p-2 rounded-md">
                <AlertCircle className="w-3 h-3" />
                Vui lòng cấu hình trường 'Tên đề tài' ở bảng bên trái trước.
              </p>
            )}

            {statsResult && (
              <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-lg animate-fade-in space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-800">Bảng số liệu & phân tích đề xuất:</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleCopy(statsResult)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-100 transition-colors flex items-center gap-1 text-[11px] cursor-pointer"
                    >
                      {copiedText ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Chép</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => onAppendDraft(`\n\n${statsResult}`)}
                      className="p-1 px-2 text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-md text-[11px] font-medium transition-colors flex items-center gap-0.5 cursor-pointer"
                    >
                      Chèn bản thảo <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="text-xs text-slate-700 leading-relaxed font-mono whitespace-pre-wrap max-h-64 overflow-y-auto bg-white/60 p-3 rounded-md border border-slate-150">
                  {statsResult}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'plagiarism' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Nhập đoạn văn bản rà soát (Để trống để kiểm tra nội dung bản thảo hiện tại)
              </label>
              <textarea
                value={plagiarismText}
                onChange={(e) => setPlagiarismText(e.target.value)}
                placeholder="Rà soát việc lặp từ sáo rỗng, lỗi hành văn hành chính phổ biến trong giáo dục..."
                className="w-full h-28 p-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans resize-none"
              />
            </div>

            <button
              onClick={handlePlagiarismCheck}
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-emerald-50"
            >
              {loading ? (
                <>
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                  Đang tiến hành rà soát học thuật...
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  Bắt đầu rà soát sư phạm & Độc bản
                </>
              )}
            </button>

            {plagiarismResult && (
              <div className="space-y-4 animate-fade-in">
                {/* Score badge */}
                <div className="flex items-center gap-4 p-4 bg-emerald-50/30 rounded-lg border border-emerald-100">
                  <div className="relative flex-none w-16 h-16 rounded-full border-4 border-emerald-500 flex items-center justify-center bg-white shadow-xs">
                    <span className="text-sm font-bold text-slate-800">{plagiarismResult.score}%</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs">Độ Độc bản & Hàn lâm Sư phạm</h4>
                    <p className="text-slate-500 text-[11px] leading-relaxed mt-0.5">
                      Văn bản của bạn đạt chuẩn {plagiarismResult.score}/100 chỉ số chất lượng học thuật cấp Sở.
                    </p>
                  </div>
                </div>

                {/* Style audit details */}
                <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg space-y-2">
                  <span className="block text-xs font-bold text-slate-700 border-b border-slate-150 pb-1 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    Thống kê Báo cáo thẩm định:
                  </span>
                  <div className="grid grid-cols-1 gap-2 text-[11px] text-slate-600">
                    <p><strong>Văn phong học thuật:</strong> {plagiarismResult.styleAnalysis.academicTone}</p>
                    <p><strong>Tính nhất quán:</strong> {plagiarismResult.styleAnalysis.consistency}</p>
                    <p><strong>Định dạng sư phạm:</strong> {plagiarismResult.styleAnalysis.formattingStatus}</p>
                    <p><strong>Số cụm từ lặp hoặc sáo rỗng:</strong> {plagiarismResult.clichesCount} cụm từ</p>
                  </div>
                </div>

                {/* Overused educational cliches list */}
                {plagiarismResult.clicheList.length > 0 && (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="bg-slate-100 p-2 text-[11px] font-bold text-slate-600 border-b border-slate-200">
                      Gợi ý chỉnh sửa cụm từ sáo rỗng / thô sơ:
                    </div>
                    <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                      {plagiarismResult.clicheList.map((cliche, i) => (
                        <div key={i} className="p-2.5 text-xs bg-slate-50/50 hover:bg-slate-50">
                          <p className="text-slate-700 font-medium mb-1 flex items-center gap-1">
                            <span className="line-through text-red-500 font-mono">"{cliche.phrase}"</span>
                            <span className="text-slate-400">→</span>
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-1 rounded">"{cliche.suggestion}"</span>
                          </p>
                          <p className="text-slate-500 text-[10px] italic">{cliche.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expert recommendations list */}
                <div className="bg-emerald-50/30 border border-emerald-100 p-4 rounded-lg">
                  <span className="block text-xs font-bold text-emerald-800 mb-2">Đề xuất nâng bậc từ chuyên gia:</span>
                  <ul className="list-disc leading-relaxed pl-4 space-y-1 text-xs text-slate-700 font-sans">
                    {plagiarismResult.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
