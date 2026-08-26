import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { User, Lock, Store, ShieldCheck, X, ArrowRight, KeyRound, Info, Eye, EyeOff } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { login, users, switchUser } = useApp();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('fitout1234');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('กรุณากรอกชื่อผู้ใช้ (Username)');
      return;
    }
    if (!password.trim()) {
      setError('กรุณากรอกรหัสผ่าน (Password)');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await login(username, password);
      if (result.success) {
        setError('');
        onClose();
      } else {
        setError(result.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectQuickUser = (u: typeof users[0]) => {
    setUsername(u.username);
    setPassword(u.password || (u.role === 'admin' ? 'fitout1234' : '1234'));
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-amber-400/40 text-slate-100 rounded-3xl shadow-2xl max-w-md w-full p-6 relative overflow-hidden">
        
        {/* Background Accent Gradient */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 bg-gradient-to-tr from-amber-400 to-yellow-500 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-950 shadow-md">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">เข้าสู่ระบบติดตามงานตกแต่ง</h2>
          <p className="text-xs text-slate-400 mt-1">
            Fit Out Tracker Authentication
          </p>
        </div>

        {/* Credentials Info Helper Box */}
        <div className="mb-4 p-3 bg-blue-950/70 border border-amber-400/30 rounded-2xl text-xs space-y-1.5 text-slate-200">
          <div className="flex items-center space-x-1.5 text-amber-400 font-bold">
            <KeyRound className="w-4 h-4" />
            <span>รหัสผ่านเข้าสู่ระบบตามที่กำหนด:</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-700">
              <span className="text-amber-300 font-bold block">🛡️ Admin:</span>
              <span className="text-slate-400">Password: </span>
              <code className="font-mono font-bold text-amber-300 bg-slate-950 px-1 py-0.5 rounded">fitout1234</code>
            </div>
            <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-700">
              <span className="text-blue-300 font-bold block">🏬 User / Staff:</span>
              <span className="text-slate-400">Password: </span>
              <code className="font-mono font-bold text-blue-300 bg-slate-950 px-1 py-0.5 rounded">1234</code>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-200 text-xs font-semibold flex items-center space-x-2">
            <Info className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              ชื่อผู้ใช้ (Username)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="เช่น admin หรือ cma_staff"
                className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black py-2.5 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition flex items-center justify-center space-x-2 mt-1"
          >
            <span>เข้าสู่ระบบ (Login)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick User Autofill Selector */}
        <div className="mt-5 border-t border-slate-800 pt-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">
            เลือกบัญชีเพื่อกรอกข้อมูลด่วน (Quick Select)
          </p>
          <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleSelectQuickUser(u)}
                className={`flex items-center space-x-2 p-2 rounded-xl text-left border transition ${
                  username === u.username
                    ? 'bg-blue-900/80 border-amber-400 text-white'
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 text-slate-200'
                }`}
              >
                <div className="p-1 rounded-lg bg-slate-700 text-amber-400 shrink-0">
                  {u.role === 'admin' ? <ShieldCheck className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold truncate leading-tight">{u.username}</p>
                  <p className="text-[9px] text-slate-400 truncate">
                    {u.role === 'admin' ? 'Admin' : `${u.branchId || 'User'}`}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

