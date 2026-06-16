/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Sparkles, ArrowRight, ClipboardCopy, Check, BookOpen } from 'lucide-react';
import { TopicSuggestion } from '../types';

interface TopicSuggesterProps {
  level: string;
  grade: string;
  subject: string;
  onSelectTopic: (topicTitle: string, topicDescription: string) => void;
}

export default function TopicSuggester({ level, grade, subject, onSelectTopic }: TopicSuggesterProps) {
  const [suggestions, setSuggestions] = useState<TopicSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getSuggestions = async () => {
    setLoading(true);
    setError(null);
    setSuggestions([]);
    
    // Retrieve Authorization token from localStorage to satisfy server-side security gate
    let token = '';
    try {
      const sessionStr = localStorage.getItem('skkn_user_session');
      if (sessionStr) {
        const parsed = JSON.parse(sessionStr);
        token = parsed.token || '';
      }
    } catch (e) {
      console.error(e);
    }

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: 'topic_suggestions',
          level,
          grade,
          subject,
        }),
      });

      if (!response.ok) {
        throw new Error('Không thể lấy gợi ý từ máy chủ GenAI.');
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      // result contains array list
      setSuggestions(data.result || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Đã xảy ra lỗi khi tạo gợi ý đề tài.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-base">Gợi ý Đề tài SKKN Sáng tạo mới</h3>
            <p className="text-xs text-slate-500">Tìm ý tưởng đổi mới sư phạm hợp xu thế</p>
          </div>
        </div>
        <button
          onClick={getSuggestions}
          disabled={loading || !level || !subject}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
        >
          {loading ? (
            <span className="flex items-center gap-1">
              <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-1" />
              Đang phân tích...
            </span>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Gợi ý Đề tài mới
            </>
          )}
        </button>
      </div>

      {!level || !subject ? (
        <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-lg text-slate-400 text-sm">
          Vui lòng chọn Cấp học và nhập Môn học ở phần cấu hình bên để bắt đầu nhận gợi ý sáng tạo.
        </div>
      ) : suggestions.length === 0 && !loading ? (
        <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-lg bg-slate-50/50">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600 mb-1">Thiết kế tiêu đề SKKN phù hợp</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Hệ thống sẽ gợi ý các tên đề tài đột phá tích hợp phương pháp dạy học số, stem, đổi mới bài giảng riêng cho cấp học {level} {grade ? `(${grade})` : ''} môn {subject}.
          </p>
        </div>
      ) : null}

      {error && (
        <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100 mb-4 animate-fade-in">
          {error}
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
          {suggestions.map((topic, idx) => (
            <div
              key={idx}
              className="group p-4 bg-slate-50 hover:bg-emerald-50/30 border border-slate-100 hover:border-emerald-100 rounded-lg transition-all"
            >
              <div className="flex justify-between items-start gap-4 mb-2">
                <span className="inline-block text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                  Đề xuất {idx + 1}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => copyToClipboard(topic.title, idx)}
                    className="p-1 hover:bg-white text-slate-400 hover:text-slate-600 rounded-md border border-transparent hover:border-slate-150 transition-all cursor-pointer"
                    title="Sao chép tên đề tài"
                  >
                    {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => onSelectTopic(topic.title, topic.description)}
                    className="p-1 hover:bg-white text-emerald-600 hover:text-emerald-700 rounded-md border border-transparent hover:border-emerald-150 transition-all flex items-center gap-0.5 text-xs font-medium cursor-pointer"
                    title="Chọn đề tài này để viết"
                  >
                    Sử dụng <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <h4 className="font-bold text-slate-800 text-sm mb-1 leading-snug group-hover:text-emerald-900 transition-colors">
                {topic.title}
              </h4>
              <p className="text-emerald-700 text-xs mb-2 italic font-medium">-{topic.subtitle}</p>
              <p className="text-slate-600 text-xs leading-relaxed mb-3">{topic.description}</p>
              <div className="bg-white/80 border border-slate-100 p-2.5 rounded-md">
                <span className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                  Hướng giải quyết gợi ý:
                </span>
                <p className="text-slate-600 text-xs font-mono whitespace-pre-line leading-relaxed">
                  {topic.outlineBrief}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
