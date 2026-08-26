import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { BranchLogo } from './BranchLogo';
import { GoogleSheetsSyncModal } from './GoogleSheetsSyncModal';
import { 
  Building2, 
  Lock, 
  ArrowRight, 
  Info, 
  Eye, 
  EyeOff,
  ShieldCheck,
  Store,
  CheckCircle2,
  KeyRound,
  FileSpreadsheet,
  Cloud,
  CloudOff,
  RefreshCw,
  ExternalLink,
  Database,
  Wifi,
  WifiOff
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { login, branches, users, syncConfig } = useApp();
  
  // Selected user target: default to admin or first branch
  const [selectedUserId, setSelectedUserId] = useState<string>('usr-admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  
  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Find admin user and branch users
  const adminUser = users.find((u) => u.role === 'admin') || {
    id: 'usr-admin',
    username: 'admin',
    name: 'ผู้ดูแลระบบส่วนกลาง (Central Admin)',
    role: 'admin',
  };

  // Find active selected user
  const activeSelectedUser = users.find((u) => u.id === selectedUserId) || adminUser;
  const activeBranch = activeSelectedUser.branchId 
    ? branches.find((b) => b.id === activeSelectedUser.branchId) 
    : undefined;

  // Auto focus password input on change
  const handleSelectRole = (userId: string) => {
    setSelectedUserId(userId);
    setError('');
    setPassword('');
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 50);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('กรุณาป้อนรหัสผ่านเพื่อเข้าสู่ระบบ');
      passwordInputRef.current?.focus();
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await login(activeSelectedUser.username, password);
      if (!result.success) {
        setError(result.message || 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans selection:bg-amber-400 selection:text-slate-950">
      {/* Dynamic Background Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[450px] bg-gradient-to-b from-blue-600/20 via-blue-900/10 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-amber-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 left-10 w-[300px] h-[300px] bg-indigo-600/10 blur-3xl pointer-events-none" />

      {/* Top Header Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-full border-2 border-white bg-blue-950 flex items-center justify-center shadow-lg shadow-blue-950/40 ring-2 ring-amber-400/50 shrink-0">
            <span className="font-black text-xs sm:text-sm text-amber-400 tracking-wider font-mono select-none drop-shadow-sm">
              CPN
            </span>
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center space-x-2">
              <span>CPN FIT OUT TRACKER</span>
              <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-full font-bold uppercase">
                Secure Portal
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">
              ระบบบริหารและติดตามความก้าวหน้างานตกแต่งร้านค้าสาขา CPN
            </p>
          </div>
        </div>

        {/* System Online / Offline Database Status Badge */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setShowSyncModal(true)}
            id="login-header-database-status-btn"
            className={`h-9 px-3.5 rounded-full flex items-center space-x-2 text-xs font-semibold border shadow-md select-none transition-all hover:scale-105 active:scale-95 cursor-pointer ${
              syncConfig.isConnected
                ? 'bg-emerald-950/90 border-emerald-500/80 text-emerald-300 shadow-emerald-950/40 ring-1 ring-emerald-500/40'
                : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:border-slate-600'
            }`}
            title={
              syncConfig.isConnected
                ? `ฐานข้อมูลออนไลน์ (Database Online 🟢) - ซิงค์ล่าสุด: ${syncConfig.lastSyncedAt || 'พร้อมใช้งาน'} • คลิกเพื่อดูรายละเอียด`
                : 'ระบบอยู่ในโหมดออฟไลน์ (Offline 🔴) • คลิกเพื่อเชื่อมต่อ Google Sheets'
            }
          >
            <Database className={`w-3.5 h-3.5 ${syncConfig.isConnected ? 'text-emerald-400' : 'text-slate-400'}`} />
            <span
              className={`w-2 h-2 rounded-full ${
                syncConfig.isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className="font-mono text-[11px] font-bold tracking-wider">
              {syncConfig.isConnected ? 'DB ONLINE' : 'OFFLINE'}
            </span>
          </button>
        </div>
      </header>

      {/* Center Auth Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-2">
        <div className="w-full max-w-lg bg-slate-900/95 border border-amber-400/30 backdrop-blur-xl rounded-3xl p-5 sm:p-7 shadow-2xl relative">
          
          {/* Header Title */}
          <div className="text-center mb-4">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center justify-center space-x-2">
              <KeyRound className="w-6 h-6 text-amber-400" />
              <span>เลือกระดับผู้ใช้งาน / สาขา เพื่อเข้าระบบ</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              คลิกเลือกบทบาทหรือสาขาของคุณด้านล่าง แล้วป้อนรหัสผ่าน
            </p>
            <div className="mt-2 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-800/60 text-[10.5px] text-blue-200">
              <RefreshCw className="w-3 h-3 text-amber-400 shrink-0" />
              <span>ระบบจะเชื่อมต่อฐานข้อมูลและดึงข้อมูลร้านค้าล่าสุดทุกครั้งที่เข้าสู่ระบบ</span>
            </div>
          </div>

          {/* Google Sheets Live Database Connection Status Banner */}
          {syncConfig.isConnected ? (
            <div className="mb-4 px-3.5 py-2 bg-emerald-950/70 border border-emerald-500/50 rounded-2xl flex items-center justify-between text-xs text-emerald-200">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate text-[11px] font-bold">
                  ฐานข้อมูล Google Sheets ออนไลน์เชื่อมต่อแล้ว ({users.length} ผู้ใช้ในระบบ)
                </span>
              </div>
              <button
                onClick={() => setShowSyncModal(true)}
                className="text-[11px] text-emerald-300 font-bold underline hover:text-white shrink-0 ml-2"
              >
                ดูรายละเอียด
              </button>
            </div>
          ) : (
            <div className="mb-4 px-3.5 py-2 bg-blue-950/60 border border-blue-800/70 rounded-2xl flex items-center justify-between text-xs text-slate-300">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-[11px]">ต้องการเชื่อมต่อ Google Sheets เพื่อซิงค์ออนไลน์?</span>
              </div>
              <button
                onClick={() => setShowSyncModal(true)}
                className="text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-lg transition"
              >
                เชื่อมต่อ
              </button>
            </div>
          )}

          {/* Section 1: Admin Selection Button */}
          <div className="mb-4">
            <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ผู้ดูแลระบบส่วนกลาง (Central Management)</span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectRole(adminUser.id)}
              className={`w-full p-3 rounded-2xl flex items-center justify-between transition-all border ${
                selectedUserId === adminUser.id
                  ? 'bg-gradient-to-r from-blue-900/90 to-slate-900 border-amber-400 ring-2 ring-amber-400/50 text-white shadow-lg'
                  : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700/80 text-slate-300'
              }`}
            >
              <div className="flex items-center space-x-3 text-left">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black shrink-0 shadow-md border-2 ${
                  selectedUserId === adminUser.id 
                    ? 'bg-amber-400 text-slate-950 border-white/40' 
                    : 'bg-slate-700 text-amber-300 border-slate-600'
                }`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-sm text-white">Central Admin</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
                      ดูแลทุกสาขา (All Branches)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ดูภาพรวม 6 สาขา, บันทึกแก้ไข, ส่งออกข้อมูล Excel, จัดการสิทธิ์
                  </p>
                </div>
              </div>
              {selectedUserId === adminUser.id && (
                <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0 mr-1" />
              )}
            </button>
          </div>

          {/* Section 2: 6 Branches Selection Group */}
          <div className="mb-5 bg-slate-950/70 border border-slate-800/90 rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center space-x-1.5">
                <Store className="w-4 h-4 text-amber-400" />
                <span>เลือกสาขาประจำ (6 Branches)</span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                คลิกเลือกสาขาของท่าน
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {branches.map((b) => {
                // Match with branch user
                const branchUser = users.find((u) => u.branchId === b.id) || {
                  id: `usr-${b.id.toLowerCase()}`,
                  username: `${b.id.toLowerCase()}_staff`,
                  name: `เจ้าหน้าที่สาขา ${b.code}`,
                  role: 'branch_staff' as const,
                  branchId: b.id,
                };

                const isSelected = selectedUserId === branchUser.id;

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectRole(branchUser.id)}
                    className={`p-2.5 sm:p-3 rounded-2xl text-left border transition-all flex items-center space-x-3 relative group ${
                      isSelected
                        ? 'bg-gradient-to-br from-blue-900/95 to-slate-900 border-amber-400 ring-2 ring-amber-400/60 shadow-lg text-white'
                        : 'bg-slate-850/90 hover:bg-slate-800 hover:border-slate-600 border-slate-750 text-slate-200 shadow-sm'
                    }`}
                  >
                    {/* Circular Logo Avatar */}
                    <div className="relative shrink-0">
                      <BranchLogo branchCode={b.code} size="sm" variant="circle" />
                      {isSelected && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center text-slate-950 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Branch Info */}
                    <div className="min-w-0 flex-1">
                      <div>
                        <span className={`text-xs font-black tracking-wide ${isSelected ? 'text-amber-300' : 'text-white'}`}>
                          {b.code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-medium truncate mt-0.5 leading-snug">
                        {b.nameTh}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Password Entry & Submit */}
          <div className="bg-slate-950/80 border border-amber-400/40 rounded-2xl p-4 sm:p-5">
            {/* Selected Profile Indicator */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-xs text-slate-400">เข้าสู่ระบบในฐานะ:</span>
                <span className="text-xs font-black text-amber-300 bg-amber-400/10 px-2 py-0.5 rounded-lg border border-amber-400/20">
                  {activeSelectedUser.role === 'admin' 
                    ? '🛡️ Central Admin' 
                    : `🏬 ${activeBranch?.code || activeSelectedUser.branchId} - ${activeBranch?.nameTh || 'สาขา'}`}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-3.5 p-2.5 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-200 text-xs font-semibold flex items-center space-x-2 animate-fade-in">
                <Info className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                  <span>ป้อนรหัสเข้าระบบ (Enter Password)</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    เฉพาะรหัสผ่าน
                  </span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กรุณาป้อนรหัสผ่าน..."
                    autoFocus
                    className="w-full bg-slate-900 border-2 border-slate-700 focus:border-amber-400 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 font-mono transition shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black py-3 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition flex items-center justify-center space-x-2 disabled:opacity-50 active:scale-[0.99]"
              >
                {isLoading ? (
                  <span className="flex items-center space-x-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>กำลังเชื่อมต่อฐานข้อมูล & ตรวจสอบข้อมูลล่าสุด...</span>
                  </span>
                ) : (
                  <>
                    <span>เข้าสู่ระบบ & เช็คข้อมูลล่าสุด (Sign In)</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Security Note */}
          <div className="mt-4 text-center">
            <p className="text-[11px] text-slate-400">
              * ข้อมูลโครงการถูกเข้ารหัสและจำกัดสิทธิ์การเข้าถึงตามสาขาของเจ้าหน้าที่
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 py-4 text-center text-xs text-slate-500 border-t border-slate-900">
        <p className="text-[11px]">
          Central Retail & Property Management &copy; 2026 • Fit Out Management Portal
        </p>
      </footer>

      {/* Google Sheets Sync & Online Cloud DB Modal */}
      <GoogleSheetsSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
      />
    </div>
  );
};

