/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import {
  FileText,
  BookOpen,
  Download,
  Printer,
  Copy,
  Trash2,
  PenTool,
  Sparkles,
  ClipboardCheck,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileEdit,
  Wand2,
  ListChecks,
  HelpingHand
} from 'lucide-react';
import { exportToDoc, exportToPdf } from '../utils/exporter';

interface DocumentEditorProps {
  level: string;
  grade: string;
  subject: string;
  pages: string;
  template: string;
  topicTitle: string;
  topicDescription: string;
  draftText: string;
  onUpdateDraft: (text: string) => void;
}

const SECTIONS = [
  { id: 'outline', label: '📋 ĐỀ CƯƠNG CHI TIẾT' },
  { id: 'opening', label: '1. MỞ ĐẦU (Lý do, mục đích, phương pháp...)' },
  { id: 'theory', label: '2. NỘI DUNG - Cơ sở lý luận giáo dục' },
  { id: 'status_quo', label: '2. NỘI DUNG - Thực trạng trước áp dụng' },
  { id: 'solutions', label: '2. NỘI DUNG - Các giải pháp thực hiện' },
  { id: 'effectiveness', label: '2. NỘI DUNG - Hiệu quả đạt được' },
  { id: 'conclusion', label: '3. KẾT LUẬN VÀ KIẾN NGHỊ' }
];

export default function DocumentEditor({
  level,
  grade,
  subject,
  pages,
  template,
  topicTitle,
  topicDescription,
  draftText,
  onUpdateDraft
}: DocumentEditorProps) {
  const [selectedSection, setSelectedSection] = useState('outline');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'wizard'>('editor');
  
  // Custom focus direction prompts for each section if needed
  const [sectionPrompts, setSectionPrompts] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('skkn_section_prompts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Track which section's preview in the wizard tab is collapsed/expanded
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  // Save section prompts to localStorage
  useEffect(() => {
    localStorage.setItem('skkn_section_prompts', JSON.stringify(sectionPrompts));
  }, [sectionPrompts]);

  const handleUpdatePrompt = (secId: string, txt: string) => {
    setSectionPrompts(prev => ({
      ...prev,
      [secId]: txt
    }));
  };

  // Load section-specific text from unified drafts dictionary or local state if we want,
  // but to keep it simple and powerful, let's keep a local map of chapters
  // so the user can switch sections without losing what they wrote! This is incredibly professional!
  const [chapters, setChapters] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('skkn_chapters');
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => {
    localStorage.setItem('skkn_chapters', JSON.stringify(chapters));
    // Synced to parent draft state whenever chapter updates
    if (chapters[selectedSection]) {
      onUpdateDraft(chapters[selectedSection]);
    } else {
      onUpdateDraft('');
    }
  }, [chapters, selectedSection]);

  const handleEditorChange = (text: string) => {
    setChapters(prev => ({
      ...prev,
      [selectedSection]: text
    }));
  };

  const handleGenerateOutline = async () => {
    if (!topicTitle) {
      alert('Vui lòng điền tên đề tài sáng kiến ở cột thiết lập.');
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
          action: 'outline',
          level,
          grade,
          subject,
          pages,
          template,
          topicTitle,
          topicDescription
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setChapters(prev => ({
        ...prev,
        outline: data.result || ''
      }));
      setSelectedSection('outline');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi tạo đề cương.');
    } finally {
      setLoading(false);
    }
  };

  // Generalized method to write any section, called from both the editor and the wizard tabs
  const handleGenerateSectionById = async (sectionId: string) => {
    if (!topicTitle) {
      alert('Vui lòng điền tên đề tài sáng kiến ở cột thiết lập.');
      return;
    }
    const currentSectionLabel = SECTIONS.find(s => s.id === sectionId)?.label || sectionId;
    setLoading(true);
    let token = '';
    try {
      const s = localStorage.getItem('skkn_user_session');
      if (s) token = JSON.parse(s).token || '';
    } catch(e){}

    try {
      const customFocus = sectionPrompts[sectionId] || '';
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'chapter',
          currentSection: currentSectionLabel,
          level,
          grade,
          subject,
          pages,
          template,
          topicTitle,
          topicDescription: topicDescription + (customFocus ? `\nĐịnh hướng riêng của giáo viên cho phần này: ${customFocus}` : ''),
          outlineContext: chapters['outline'] || ''
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setChapters(prev => ({
        ...prev,
        [sectionId]: data.result || ''
      }));
      
      // Auto expand to review results
      setExpandedSection(sectionId);
    } catch (err: any) {
      alert(err.message || `Lỗi khi tự động viết ${currentSectionLabel}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSection = async () => {
    await handleGenerateSectionById(selectedSection);
  };

  const handleCopy = () => {
    const textToCopy = chapters[selectedSection] || '';
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    if (confirm('Bạn có chắc chắn muốn xóa bản thảo của mục này không?')) {
      handleEditorChange('');
    }
  };

  const handleExportWord = () => {
    const text = chapters[selectedSection];
    if (!text) {
      alert('Chưa có nội dung bản thảo để xuất.');
      return;
    }
    const secLabel = SECTIONS.find(s => s.id === selectedSection)?.label || 'Bản_Thảo';
    exportToDoc(`${topicTitle || 'Sáng_Kiến_Kinh_Nghiệm'}_${secLabel.substring(0, 15)}`, text);
  };

  const handleExportPdf = () => {
    const text = chapters[selectedSection];
    if (!text) {
      alert('Chưa có nội dung bản thảo để xuất.');
      return;
    }
    exportToPdf(topicTitle || 'BẢN THẢO SÁNG KIẾN KINH NGHIỆM', text);
  };

  const compiledFullInitiative = () => {
    let result = `# SÁNG KIẾN KINH NGHIỆM GIÁO DỤC\n`;
    result += `**Đề tài:** ${topicTitle || '(Chưa điền đề tài)'}\n`;
    result += `**Môn học:** ${subject || '(Chưa điền)'} | **Cấp học:** ${level || '(Chưa điền)'}\n`;
    result += `**Mẫu cấu trúc:** ${template} | **Số trang mong muốn:** ${pages}\n\n`;
    result += `--- \n\n`;

    SECTIONS.forEach(sec => {
      if (sec.id !== 'outline' && chapters[sec.id]) {
        result += `## ${sec.label}\n\n`;
        result += `${chapters[sec.id]}\n\n`;
        result += `---\n\n`;
      }
    });

    return result;
  };

  const handleExportFullWord = () => {
    const fullText = compiledFullInitiative();
    exportToDoc(`${topicTitle || 'Sang_Kien_Kinh_Nghiem_Day_Du'}`, fullText);
  };

  const handleExportFullPdf = () => {
    const fullText = compiledFullInitiative();
    exportToPdf(`${topicTitle || 'SÁNG KIẾN KINH NGHIỆM ĐẦY ĐỦ'}`, fullText);
  };

  // Completion calculations for wizard status
  const wizardSections = SECTIONS.filter(s => s.id !== 'outline');
  const finishedCount = wizardSections.filter(sec => (chapters[sec.id] || '').trim().length > 100).length;
  const totalSections = wizardSections.length;
  const progressPercent = Math.round((finishedCount / totalSections) * 100);

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 flex flex-col h-full overflow-hidden">
      {/* Upper Tab Switcher */}
      <div className="flex bg-slate-100/60 p-2 border-b border-slate-150 gap-2">
        <button
          onClick={() => setActiveTab('editor')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'editor'
              ? 'bg-white text-slate-800 shadow-xs border border-slate-200'
              : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
          }`}
        >
          <FileText className="w-4 h-4 text-emerald-600" />
          <span>Editor & Bản thảo</span>
        </button>

        <button
          onClick={() => setActiveTab('wizard')}
          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer relative ${
            activeTab === 'wizard'
              ? 'bg-white text-emerald-700 shadow-xs border border-emerald-100'
              : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Viết từng phần Sáng kiến</span>
          {chapters['outline'] && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          )}
        </button>
      </div>

      {activeTab === 'editor' ? (
        <>
          {/* Chapter Selection Header */}
          <div className="bg-slate-50 border-b border-slate-150 p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">Mục Soạn thảo:</label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="p-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-semibold text-slate-700 min-w-[200px]"
              >
                {SECTIONS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Top actions */}
            <div className="flex flex-wrap gap-2">
              {selectedSection === 'outline' ? (
                <button
                  onClick={handleGenerateOutline}
                  disabled={loading || !topicTitle}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Lập đề cương SKKN
                </button>
              ) : (
                <button
                  onClick={handleGenerateSection}
                  disabled={loading || !topicTitle}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Viết chương này
                </button>
              )}

              <div className="h-6 w-[1px] bg-slate-200 hidden sm:block mx-1" />

              {/* Group Export Actions */}
              <button
                onClick={handleExportWord}
                disabled={!chapters[selectedSection]}
                className="p-1.5 px-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-indigo-700 text-xs font-semibold rounded-lg transition-all flex items-center gap-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="Xuất nội dung chương đang chọn ra Microsoft Word"
              >
                <Download className="w-3.5 h-3.5" />
                Văn bản (.doc)
              </button>
              <button
                onClick={handleExportPdf}
                disabled={!chapters[selectedSection]}
                className="p-1.5 px-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-rose-700 text-xs font-semibold rounded-lg transition-all flex items-center gap-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="In chương này ra tệp PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>

          {/* Editor Space */}
          <div className="flex-1 relative p-4 flex flex-col justify-between">
            {loading ? (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex flex-col items-center justify-center z-10 space-y-3">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
                <p className="text-xs font-bold text-slate-700 animate-pulse">
                  Hệ thống đang hội ý sư phạm & tạo nội dung chất lượng cao...
                </p>
                <p className="text-[10px] text-slate-400">Có thể mất 15-30 giây để hoàn thành văn phong học thuật chuẩn Bộ GD&ĐT.</p>
              </div>
            ) : null}

            <textarea
              value={chapters[selectedSection] || ''}
              onChange={(e) => handleEditorChange(e.target.value)}
              placeholder={`Nội dung hiển thị ở đây. Nhấp "${selectedSection === 'outline' ? 'Lập đề cương SKKN' : 'Viết chương này'}" phía trên để tự động đề xuất, hoặc tự do nhập bản thảo, chỉnh sửa tệp tin...`}
              className="w-full flex-grow p-4 min-h-[400px] text-sm border border-slate-150 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono resize-none leading-relaxed text-slate-800"
            />

            {/* Toolbar Footer actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center mt-3 border-t border-slate-100 pt-3">
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  disabled={!chapters[selectedSection]}
                  className="p-1.5 px-3 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg border border-slate-200 text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleClear}
                  disabled={!chapters[selectedSection]}
                  className="p-1.5 px-3 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg border border-transparent hover:border-rose-100 text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  title="Xóa nội dung mục soạn thảo này"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa mục</span>
                </button>
              </div>

              {/* Unified Draft Exporter */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Xuất toàn bộ:</span>
                <button
                  onClick={handleExportFullWord}
                  className="p-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                  title="Ghép tất cả các chương hiện tại và xuất thành file Word"
                >
                  📄 Nhất thể hóa (.doc)
                </button>
                <button
                  onClick={handleExportFullPdf}
                  className="p-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                  title="Ghép tất cả bài viết của bạn để xuất thành một tệp PDF đầy đủ"
                >
                  📑 In toàn bộ PDF
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Wizard Tab: Write Section-by-Section after detailed outline exists */
        <div className="p-4 sm:p-5 flex-1 overflow-y-auto max-h-[640px] space-y-6">
          {loading ? (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center z-10 space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent" />
              <p className="text-sm font-bold text-slate-700 animate-pulse">
                AI đang xử lý yêu cầu viết phần của sáng kiến...
              </p>
              <p className="text-xs text-slate-400">Đang thẩm định đề tài và lập luận cấu trúc lý thuyết khoa học chi tiết.</p>
            </div>
          ) : null}

          {/* Non-generated Outline Callout */}
          {!chapters['outline'] ? (
            <div className="text-center py-10 px-4 max-w-md mx-auto space-y-4">
              <ClipboardCheck className="w-12 h-12 text-amber-500 mx-auto opacity-75" />
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-sm">Chưa có đề cương chi tiết</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Để viết từng phần một cách nhất quán và xuất sắc, bạn cần thiết lập đề cương chi tiết cho tổng thể sáng kiến kinh nghiệm sư phạm trước.
                </p>
              </div>
              <button
                onClick={() => {
                  setActiveTab('editor');
                  setSelectedSection('outline');
                }}
                className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Lập đề cương chi tiết ngay
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Progress Callout */}
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-700">Tiến độ hoàn thành SKKN:</span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-full">
                    {finishedCount}/{totalSections} Phần đạt chuẩn
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-600 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${progressPercent}%` }} 
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
                  <HelpingHand className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                  Bạn có thể viết tất cả các phần tự động bằng AI hoặc thêm ghi chú định hướng sư phạm riêng cho từng mục con!
                </p>
              </div>

              {/* Wizard sections map */}
              <div className="space-y-4">
                {wizardSections.map((sec, idx) => {
                  const content = chapters[sec.id] || '';
                  const length = content.trim().length;
                  const isWritten = length > 100;
                  const wordCount = length ? Math.round(length / 6) : 0;
                  const isExpanded = expandedSection === sec.id;

                  return (
                    <div 
                      key={sec.id} 
                      className={`border rounded-xl transition-all overflow-hidden ${
                        isWritten 
                          ? 'border-slate-200 bg-white/95 shadow-2xs' 
                          : 'border-slate-150 bg-slate-50/40 hover:bg-white'
                      }`}
                    >
                      {/* Section Summary Row */}
                      <div className="p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-400 font-mono">#{idx + 1}</span>
                            <h4 className="font-bold text-xs text-slate-800 leading-tight">{sec.label.replace('2. NỘI DUNG - ', '').replace('3. ', '').replace('1. ', '')}</h4>
                            
                            {isWritten ? (
                              <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-md border border-emerald-100 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Đã nháp (~{wordCount} chữ)
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-md border border-amber-100 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                Đang chờ viết
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 max-w-md">
                            Dựa hoàn toàn vào đề cương đã dựng để viết chi tiết đồng bộ văn phong chuẩn.
                          </p>
                        </div>

                        {/* Action buttons on selection row */}
                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
                          {isWritten && (
                            <button
                              onClick={() => {
                                setExpandedSection(isExpanded ? null : sec.id);
                              }}
                              className="p-1 px-2.5 text-[11px] text-slate-500 font-semibold hover:bg-slate-100 rounded-md flex items-center gap-1 transition-colors cursor-pointer"
                              title="Xem thử nhanh nội dung"
                            >
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              {isExpanded ? 'Đóng' : 'Xem thử'}
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSelectedSection(sec.id);
                              setActiveTab('editor');
                            }}
                            className="p-1 px-2 text-[11px] text-indigo-700 font-bold hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                            title="Chỉnh sửa nội dung này trong ô Editor chuyên sâu"
                          >
                            <FileEdit className="w-3 h-3" />
                            Soạn thảo
                          </button>
                        </div>
                      </div>

                      {/* Prompt & Customisation Accordion Block */}
                      <div className="p-3 bg-slate-50/50 border-b border-slate-100 space-y-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
                            <PenTool className="w-2.5 h-2.5 text-amber-500" />
                            Định hướng ý tưởng riêng cho chương này (tùy chọn):
                          </label>
                          <input
                            type="text"
                            value={sectionPrompts[sec.id] || ''}
                            onChange={(e) => handleUpdatePrompt(sec.id, e.target.value)}
                            placeholder="Ví dụ: mô tả cách cải tiến bảng Excel, cách khảo sát 25 học sinh..."
                            className="w-full p-2 py-1 text-[11px] border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="text-[9px] text-slate-400 leading-none">
                            *Gợi ý: Càng nhập thêm ý tưởng thực tế, bài viết càng đạt điểm cấp Tỉnh cao.
                          </p>
                          <button
                            onClick={() => handleGenerateSectionById(sec.id)}
                            className="py-1 px-3 bg-emerald-600 hover:bg-emerald-700 font-bold text-[11px] text-white rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <Wand2 className="w-3 h-3" />
                            {isWritten ? 'Viết lại mục này bằng AI' : 'Tự động viết mục này'}
                          </button>
                        </div>
                      </div>

                      {/* Collapsible View Area */}
                      {isExpanded && isWritten && (
                        <div className="p-4 bg-slate-50/35 max-h-[220px] overflow-y-auto border-t border-slate-100 text-xs text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">
                          {content}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Complete Export Footer panel */}
              <div className="bg-slate-900 text-slate-100 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <h5 className="text-xs font-bold text-white flex items-center gap-1.5 justify-center sm:justify-start">
                    <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                    Bản thảo Nhất Thể Hóa SKKN
                  </h5>
                  <p className="text-[10px] text-slate-400">
                    Sau khi hoàn thiện các chương ở trên, bạn có thể tự động ghép nối và xuất ra văn bản Word tuyệt hảo.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportFullWord}
                    className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    📄 Nhất thể hóa (.doc)
                  </button>
                  <button
                    onClick={handleExportFullPdf}
                    className="py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    📑 In PDF
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

