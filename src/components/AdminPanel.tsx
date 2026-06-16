/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, UserPlus, Trash2, Shield, ShieldCheck, Mail, Lock, Plus, RefreshCw, Key, ToggleLeft, ToggleRight
} from 'lucide-react';

interface UserRecord {
  email: string;
  passcode: string;
  role: 'admin' | 'user';
  status: 'approved' | 'blocked';
  createdAt: string;
}

interface AdminPanelProps {
  session: { email: string; role: string; token: string };
  onClose: () => void;
}

export default function AdminPanel({ session, onClose }: AdminPanelProps) {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states for creating a user
  const [newEmail, setNewEmail] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user');

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${session.token}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Không thể tải danh sách tài khoản.');
      }
      setUsers(data.users || []);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi đồng bộ dữ liệu người dùng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newEmail.trim() || !newPasscode.trim()) {
      setError('Vui lòng nhập đầy đủ Email và Mã truy cập.');
      return;
    }

    try {
      const response = await fetch('/api/admin/users/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.token}`
        },
        body: JSON.stringify({
          email: newEmail.trim(),
          passcode: newPasscode.trim(),
          role: newRole
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Không thể thêm email vào danh sách.');
      }

      setSuccess(`Đã phê duyệt và cấp mã truy cập cho: ${newEmail}`);
      setNewEmail('');
      setNewPasscode('');
      setNewRole('user');
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi khi thêm tài khoản.');
    }
  };

  const handleDeleteUser = async (email: string) => {
    if (!confirm(`Bạn chắc chắn muốn hủy phê duyệt và xóa quyền truy cập của email ${email}?`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      const response = await fetch('/api/admin/users/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.token}`
        },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Lỗi khi xóa tài khoản.');
      }
      setSuccess(`Đã xóa phê duyệt và quyền truy cập của: ${email}`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Lỗi khi xóa tài khoản.');
    }
  };

  const handleToggleStatus = async (email: string, currentStatus: 'approved' | 'blocked') => {
    setError(null);
    setSuccess(null);
    const nextStatus = currentStatus === 'approved' ? 'blocked' : 'approved';
    try {
      const response = await fetch('/api/admin/users/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.token}`
        },
        body: JSON.stringify({ email, status: nextStatus })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Lỗi điều chỉnh trạng thái.');
      }
      setSuccess(`Đã ${nextStatus === 'blocked' ? 'Khóa' : 'Mở khóa'} tài khoản ${email}`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Lỗi thay đổi trạng thái.');
    }
  };

  const generateRandomPasscode = () => {
    // Generate a secure, user-friendly 6-digit number passcode
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setNewPasscode(code);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-150 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-sm shadow-indigo-100">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-800 text-sm tracking-tight">BẢNG ĐIỀU KHIỂN QUẢN TRỊ VIÊN</h2>
              <p className="text-[10px] text-slate-500 font-medium">Phê duyệt email, cấp mã khóa và quản lý bản quyền phần mềm hỗ trợ viết SKKN</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-grow p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-4 py-3 rounded-xl font-medium">
              ⚠️ {error}
            </div>
          )}
          {success && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-4 py-3 rounded-xl font-medium">
              🎉 {success}
            </div>
          )}

          {/* Grid Layout: Add User Form + Whitelist Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Column Left: Add User (4 cols) */}
            <form onSubmit={handleAddUser} className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-slate-700 text-xs flex items-center gap-1.5 border-b border-slate-200 pb-2.5">
                <UserPlus className="w-4 h-4 text-indigo-600" />
                Duyệt Email Giáo Viên Mới
              </h3>
              
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">EMAIL GIÁO VIÊN:</label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="giao-vien@school.edu.vn"
                    className="w-full text-xs pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[10px] font-bold text-slate-500">MÃ TRUY CẬP (PASSCODE):</label>
                  <button
                    type="button"
                    onClick={generateRandomPasscode}
                    className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-0.5"
                  >
                    <RefreshCw className="w-2.5 h-2.5 animate-spin-once" />
                    Tạo mã ngẫu nhiên
                  </button>
                </div>
                <div className="relative">
                  <Key className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="Mật khẩu hoặc Mã 6 số"
                    className="w-full text-xs pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans font-semibold tracking-wider"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">VAI TRÒ TRUY CẬP:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewRole('user')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer ${
                      newRole === 'user'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Giáo viên (User)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRole('admin')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer ${
                      newRole === 'admin'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Quản trị (Admin)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm shadow-indigo-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Phê Duyệt & Phát Mã
              </button>
            </form>

            {/* Column Right: User Whitelist Table (8 cols) */}
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between uppercase tracking-wider text-[10px] font-bold text-slate-400">
                <span>Danh sách tài khoản được phê duyệt</span>
                <span>Tổng số: {users.length} tài khoản</span>
              </div>

              <div className="border border-slate-150 rounded-xl overflow-hidden bg-white max-h-[400px] overflow-y-auto shadow-xs">
                {loading && users.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-medium">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-300" />
                    Đang đồng bộ cơ sở dữ liệu...
                  </div>
                ) : users.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-medium">
                    Chưa có email nào trong danh sách.
                  </div>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-150 text-[10px] text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="p-3">Email phê duyệt</th>
                        <th className="p-3">Mã truy cập</th>
                        <th className="p-3">Vai trò</th>
                        <th className="p-3">Trạng thái</th>
                        <th className="p-3 text-center">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {users.map((item) => (
                        <tr key={item.email} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3">
                            <p className="font-semibold text-slate-800 break-all">{item.email}</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Duyệt ngày: {new Date(item.createdAt).toLocaleDateString('vi-VN')}</p>
                          </td>
                          <td className="p-3 font-mono font-bold tracking-wider text-slate-600 bg-slate-50/50">
                            {item.passcode}
                          </td>
                          <td className="p-3">
                            {item.role === 'admin' ? (
                              <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center w-max gap-0.5">
                                <ShieldCheck className="w-2.5 h-2.5" />
                                Admin
                              </span>
                            ) : (
                              <span className="bg-slate-100 text-slate-700 text-[9px] font-semibold px-2 py-0.5 rounded-full inline-block">
                                Giáo viên
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => handleToggleStatus(item.email, item.status)}
                              title={item.status === 'blocked' ? 'Nhấp để kích hoạt lại' : 'Nhấp để tạm khóa'}
                              className="focus:outline-none transition-transform active:scale-95 text-slate-600 flex items-center gap-1.5 cursor-pointer"
                              disabled={item.email.toLowerCase() === 'minhphan2605@gmail.com'}
                            >
                              {item.status === 'blocked' ? (
                                <span className="bg-rose-100 text-rose-800 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                  <ToggleLeft className="w-3.5 h-3.5 text-rose-600" />
                                  Khóa
                                </span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                  <ToggleRight className="w-3.5 h-3.5 text-emerald-600" />
                                  Kích hoạt
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="p-3 text-center">
                            {item.email.toLowerCase() !== 'minhphan2605@gmail.com' ? (
                              <button
                                onClick={() => handleDeleteUser(item.email)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                title="Xóa tài khoản"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-bold italic">Bảo vệ</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <p className="text-[10px] text-slate-400 leading-normal bg-blue-50/50 p-3 rounded-lg border border-blue-100 font-sans">
                💡 <strong>Gợi ý về Mã truy cập:</strong> Hãy phát mã truy cập cho giáo viên để họ sử dụng email của mình kèm mã này để vượt qua lớp bảo mật khi khởi chạy ứng dụng lần đầu. Bạn luôn có quyền kích hoạt, khóa, hoặc rút quyền truy cập của họ bất cứ lúc nào.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
