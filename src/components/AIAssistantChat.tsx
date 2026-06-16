/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, FormEvent } from 'react';
import { Send, GraduationCap, RefreshCw, Sparkles, AlertCircle, Copy, Check } from 'lucide-react';
import { ChatMessage } from '../types';

interface AIAssistantChatProps {
  level: string;
  grade: string;
  subject: string;
  topicTitle: string;
}

export default function AIAssistantChat({ level, grade, subject, topicTitle }: AIAssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Xin chào quý thầy cô! Tôi là Trợ lý phân tích và thẩm định Sáng kiến kinh nghiệm của bạn. Quý thầy cô cần tôi trợ giúp thiết lập phương pháp dạy học, xây dựng hoạt động trải nghiệm hay tinh chỉnh lời văn ở mục nào ạ?'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg: ChatMessage = { role: 'user', text: inputText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputText('');
    setLoading(true);
    setError(null);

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
          action: 'chat',
          chatMessage: userMsg.text,
          level,
          grade,
          subject,
          topicTitle,
          history: updatedMessages.slice(0, -1) // send current history
        }),
      });

      if (!response.ok) {
        throw new Error('Không thể kết nối tới dịch vụ AI.');
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setMessages(p => [...p, { role: 'model', text: data.result || 'Tôi không thể phản hồi vào lúc này.' }]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Đã xảy ra lỗi khi trao đổi thông tin.');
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
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="bg-slate-50 border-b border-slate-150 p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-emerald-600 rounded-lg text-white">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-xs">Tham vấn Chuyên gia độc lập</h3>
            <p className="text-[10px] text-slate-500">Đối thoại trực tiếp thảo luận phương pháp GD và học thuật</p>
          </div>
        </div>
        <button
          onClick={() => {
            setMessages([
              {
                role: 'model',
                text: 'Tôi đã sẵn sàng lắng nghe các câu hỏi hoặc chủ đề mới từ quý thầy cô về Sáng kiến kinh nghiệm của mình.'
              }
            ]);
            setError(null);
          }}
          className="text-[10px] text-slate-400 hover:text-emerald-700 bg-white border border-slate-200 px-2 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-2.5 h-2.5" />
          Xóa lịch sử
        </button>
      </div>

      {/* Messages list */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 max-h-[460px] min-h-[300px]">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col max-w-[85%] ${
              msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
            }`}
          >
            <div className="flex items-center gap-1.5 mb-1 px-1">
              <span className="text-[10px] font-bold text-slate-400">
                {msg.role === 'user' ? 'Quý thầy cô' : 'Chuyên gia hội đồng'}
              </span>
            </div>
            <div
              className={`p-3 rounded-xl text-xs leading-relaxed font-sans relative group ${
                msg.role === 'user'
                  ? 'bg-emerald-600 text-white rounded-tr-none'
                  : 'bg-slate-50 text-slate-700 rounded-tl-none border border-slate-100'
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>
              {msg.role === 'model' && (
                <button
                  onClick={() => copyToClipboard(msg.text, idx)}
                  className="absolute right-2 bottom-2 bg-white text-slate-400 p-1 rounded border border-slate-200 hover:text-slate-600 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                  title="Sao chép nội dung tư vấn"
                >
                  {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex flex-col items-start mr-auto max-w-[85%]">
            <span className="text-[10px] font-bold text-slate-400 mb-1 px-1">Chuyên gia đang trả lời</span>
            <div className="p-3.5 bg-slate-50 border border-slate-100 text-slate-400 rounded-xl rounded-tl-none flex items-center gap-2">
              <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-emerald-500 border-t-transparent rounded-full" />
              <span className="text-xs font-medium">Đang soạn thảo phản hồi sư phạm...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs rounded-lg flex items-start gap-1.5 leading-normal">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-none" />
            <span>{error}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSendMessage} className="border-t border-slate-150 p-3 bg-slate-50 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            !topicTitle
              ? 'Hãy nhập tên đề tài sáng kiến kinh nghiệm để bắt đầu thảo luận chuyên sâu...'
              : 'Đặt câu hỏi: Làm thế nào đổi mới chuyên đề, viết cơ sở lý luận này, v.v.'
          }
          className="flex-1 p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg transition-colors cursor-pointer flex-none"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
