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
  const { login, branches, users, syncConfig, connectGoogleSheets, refreshLatestData } = useApp();
  
  // Selected user target: default to admin or first branch
  const [selectedUserId, setSelectedUserId] = useState<string>('usr-admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnectingDb, setIsConnectingDb] = useState(false);
  const [dbFeedback, setDbFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);
  
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const hasPulledOnLoginRef = useRef(false);

  // Pull latest Google Sheet data once whenever entering the app with an active session
  useEffect(() => {
    if (syncConfig.isConnected && !hasPulledOnLoginRef.current) {
      hasPulledOnLoginRef.current = true;
      void refreshLatestData();
    } else if (!syncConfig.isConnected) {
      hasPulledOnLoginRef.current = false;
    }
  }, [syncConfig.isConnected, refreshLatestData]);

  const handleHeaderDbClick = async () => {
    if (syncConfig.isConnected) {
      setShowSyncModal(true);
      return;
    }
    if (isConnectingDb) return;
    setIsConnectingDb(true);
    setDbFeedback(null);
    try {
      const res = await connectGoogleSheets();
      setDbFeedback({
        type: res.success ? 'ok' : 'error',
        text: res.message,
      });
      if (res.success) {
        setTimeout(() => setDbFeedback(null), 4000);
      }
    } catch (err: any) {
      setDbFeedback({
        type: 'error',
        text: err?.message || 'ไม่สามารถเชื่อมต่อ Google Sheets ได้',
      });
    } finally {
      setIsConnectingDb(false);
    }
  };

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
        setError(result.message || 'รหัสผ่านไม่ถูกต้อง');
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans selection:bg-amber-200 selection:text-slate-900">
      {/* Subtle Minimal Background Layers (preserved for layout structure) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[450px] bg-transparent pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-transparent pointer-events-none" />
      <div className="absolute top-1/3 left-10 w-[300px] h-[300px] bg-transparent pointer-events-none" />

      {/* Top Header Bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between border-b border-slate-200 bg-white">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-full border-2 border-white bg-blue-950 flex items-center justify-center shadow-md shadow-slate-300/60 ring-2 ring-amber-400/60 shrink-0">
            <span className="font-black text-xs sm:text-sm text-amber-400 tracking-wider font-mono select-none drop-shadow-sm">
              CPN
            </span>
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 flex items-center space-x-2">
              <span>CPN FIT OUT TRACKER</span>
              <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold uppercase">
                Secure Portal
              </span>
            </h1>
            <p className="text-[11px] text-slate-500">
              ระบบบริหารและติดตามความก้าวหน้างานตกแต่งร้านค้าสาขา CPN
            </p>
          </div>
        </div>

        {/* Google Sheet Database Live Connection Status Button */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => void handleHeaderDbClick()}
            disabled={isConnectingDb || syncConfig.status === 'syncing'}
            id="login-header-database-status-btn"
            className={`h-9 px-3.5 rounded-full flex items-center space-x-2 text-xs font-semibold border shadow-sm select-none transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-75 disabled:cursor-wait ${
              isConnectingDb || syncConfig.status === 'syncing'
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : syncConfig.isConnected
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/70'
                : syncConfig.status === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/70'
                : syncConfig.needsReauth
                ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/70'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700'
            }`}
            title={
              isConnectingDb || syncConfig.status === 'syncing'
                ? 'กำลังเชื่อมต่อฐานข้อมูล Google Sheets...'
                : syncConfig.isConnected
                ? `เชื่อมต่อฐานข้อมูล Google Sheet แล้ว${syncConfig.lastSyncedAt ? ` • ซิงค์ล่าสุด: ${syncConfig.lastSyncedAt}` : ''} • คลิกเพื่อดูรายละเอียด`
                : syncConfig.status === 'error'
                ? `${syncConfig.errorMessage || 'เชื่อมต่อ Google Sheets ไม่สำเร็จ'} • คลิกเพื่อลองใหม่`
                : syncConfig.needsReauth
                ? 'พบฐานข้อมูล Google Sheet เดิมแล้ว กรุณาคลิกเพื่อยืนยันตัวตนและเชื่อมต่อใหม่ในหน้านี้'
                : 'ยังไม่ได้เชื่อมต่อฐานข้อมูล Google Sheets • คลิกเพื่อสร้างหรือเชื่อมต่อ'
            }
          >
            {isConnectingDb || syncConfig.status === 'syncing' ? (
              <RefreshCw className="w-3.5 h-3.5 text-amber-600 animate-spin shrink-0" />
            ) : syncConfig.isConnected ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <WifiOff
                className={`w-3.5 h-3.5 shrink-0 ${
                  syncConfig.needsReauth && syncConfig.status !== 'error'
                    ? 'text-amber-600'
                    : 'text-rose-500'
                }`}
              />
            )}
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isConnectingDb || syncConfig.status === 'syncing'
                  ? 'bg-amber-500 animate-pulse'
                  : syncConfig.isConnected
                  ? 'bg-emerald-500 animate-pulse'
                  : syncConfig.needsReauth && syncConfig.status !== 'error'
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
              {isConnectingDb || syncConfig.status === 'syncing'
                ? 'กำลังเชื่อมต่อ...'
                : syncConfig.isConnected
                ? `เชื่อมต่อแล้ว${syncConfig.lastSyncedAt ? ` (${syncConfig.lastSyncedAt})` : ''}`
                : syncConfig.status === 'error'
                ? 'เชื่อมต่อไม่สำเร็จ'
                : syncConfig.needsReauth
                ? 'รอเชื่อมต่อใหม่'
                : 'ยังไม่ได้เชื่อมต่อ'}
            </span>
          </button>
        </div>
      </header>

      {/* Center Auth Card */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 bg-white">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-lg shadow-slate-200/60 relative">
          
          {/* Header Title */}
          <div className="text-center mb-4">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center justify-center space-x-2">
              <KeyRound className="w-6 h-6 text-amber-500" />
              <span>เลือกระดับผู้ใช้งาน / สาขา เพื่อเข้าระบบ</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              คลิกเลือกบทบาทหรือสาขาของคุณด้านล่าง แล้วป้อนรหัสผ่าน
            </p>
            <div className="mt-2 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-[10.5px] text-slate-600">
              <KeyRound className="w-3 h-3 text-amber-500 shrink-0" />
              <span>เข้าสู่ระบบด้วยรหัสผ่านที่กำหนดไว้ได้ทันที ไม่ติดหน้าขอสิทธิ์เพิ่มเติม</span>
            </div>
          </div>

          {dbFeedback && (
            <div
              className={`mb-4 px-3.5 py-2 rounded-2xl text-[11px] font-bold border animate-fade-in ${
                dbFeedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {dbFeedback.text}
            </div>
          )}

          {/* Section 1: Admin Selection Button */}
          <div className="mb-4">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
              <span>ผู้ดูแลระบบส่วนกลาง (Central Management)</span>
            </div>
            <button
              type="button"
              onClick={() => handleSelectRole(adminUser.id)}
              className={`w-full p-3 rounded-2xl flex items-center justify-between transition-all border ${
                selectedUserId === adminUser.id
                  ? 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-400/30 text-slate-900 shadow-sm'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center space-x-3 text-left">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black shrink-0 shadow-sm border ${
                  selectedUserId === adminUser.id 
                    ? 'bg-amber-400 text-slate-950 border-white' 
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-sm text-slate-900">Central Admin</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] bg-amber-100 text-amber-800 font-bold border border-amber-200">
                      ดูแลทุกสาขา (All Branches)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ดูภาพรวม 6 สาขา, บันทึกแก้ไข, ส่งออกข้อมูล Excel, จัดการสิทธิ์
                  </p>
                </div>
              </div>
              {selectedUserId === adminUser.id && (
                <CheckCircle2 className="w-5 h-5 text-amber-500 shrink-0 mr-1" />
              )}
            </button>
          </div>

          {/* Section 2: 6 Branches Selection Group */}
          <div className="mb-5 bg-slate-50/70 border border-slate-200 rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                <Store className="w-4 h-4 text-amber-500" />
                <span>เลือกสาขาประจำ (6 Branches)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">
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
                    className={`min-h-[56px] px-3.5 py-2.5 sm:p-3 rounded-2xl text-left border transition-all flex flex-row items-center justify-start gap-3 relative group touch-manipulation active:scale-[0.98] ${
                      isSelected
                        ? 'bg-white border-amber-400 ring-2 ring-amber-400/40 shadow-sm text-slate-900'
                        : 'bg-white hover:bg-slate-50 hover:border-slate-300 border-slate-200 text-slate-700 shadow-2xs'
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
                    <div className="min-w-0 flex-1 text-left">
                      <div>
                        <span className={`text-sm sm:text-xs font-black tracking-wide leading-tight ${isSelected ? 'text-amber-700' : 'text-slate-900'}`}>
                          {b.code}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[11px] text-slate-500 font-medium truncate mt-0.5 leading-snug">
                        {b.nameTh}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Password Entry & Submit */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-5">
            {/* Selected Profile Indicator */}
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-xs text-slate-500">เข้าสู่ระบบในฐานะ:</span>
                <span className="text-xs font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                  {activeSelectedUser.role === 'admin' 
                    ? '🛡️ Central Admin' 
                    : `🏬 ${activeBranch?.code || activeSelectedUser.branchId} - ${activeBranch?.nameTh || 'สาขา'}`}
                </span>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-3.5 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center space-x-2 animate-fade-in">
                <Info className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>ป้อนรหัสเข้าระบบ (Enter Password)</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    เฉพาะรหัสผ่าน
                  </span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กรุณาป้อนรหัสผ่าน..."
                    autoFocus
                    className="w-full bg-white border border-slate-300 focus:border-amber-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25 font-mono transition shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black py-3 rounded-xl text-xs shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50 active:scale-[0.99]"
              >
                {isLoading ? (
                  <span className="flex items-center space-x-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>กำลังตรวจสอบรหัสผ่าน...</span>
                  </span>
                ) : (
                  <>
                    <span>เข้าสู่ระบบ (Sign In)</span>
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
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 py-4 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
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

