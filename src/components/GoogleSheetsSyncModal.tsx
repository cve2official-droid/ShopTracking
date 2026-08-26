import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileSpreadsheet, 
  RefreshCw, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  Cloud, 
  CloudOff, 
  UploadCloud, 
  DownloadCloud, 
  Layers, 
  Users, 
  Store, 
  FileText, 
  X,
  Sparkles,
  Lock,
  History
} from 'lucide-react';

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleSheetsSyncModal: React.FC<GoogleSheetsSyncModalProps> = ({ isOpen, onClose }) => {
  const { 
    syncConfig, 
    connectGoogleSheets, 
    disconnectGoogleSheets, 
    syncWithGoogleSheets, 
    toggleAutoSync,
    branches,
    stores,
    users,
    documents
  } = useApp();

  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await connectGoogleSheets();
      if (res.success) {
        setFeedback({ type: 'success', text: res.message });
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSync = async (direction: 'both' | 'push' | 'pull' = 'both') => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await syncWithGoogleSheets(direction);
      if (res.success) {
        setFeedback({ type: 'success', text: res.message });
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'ซิงค์ข้อมูลไม่สำเร็จ' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border-2 border-emerald-500/80 rounded-3xl shadow-2xl shadow-emerald-950/50 overflow-hidden text-white flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 p-5 border-b border-emerald-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400 shadow-inner">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Google Sheets Cloud Database
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  syncConfig.isConnected 
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}>
                  {syncConfig.isConnected ? 'ONLINE 🟢' : 'OFFLINE 🔴'}
                </span>
              </div>
              <p className="text-xs text-emerald-300/80">
                เชื่อมต่อฐานข้อมูล Google Sheets เพื่อใช้งานออนไลน์ & ล็อกอินตาม Username/Password
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
          
          {/* Alert / Feedback message */}
          {feedback && (
            <div className={`p-3.5 rounded-2xl flex items-center space-x-3 text-xs font-semibold animate-fade-in ${
              feedback.type === 'success' 
                ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200' 
                : 'bg-rose-950/80 border border-rose-500/60 text-rose-200'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Connection Status Card */}
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">สถานะการเชื่อมต่อบัญชี Google</p>
                <div className="flex items-center space-x-2">
                  {syncConfig.isConnected ? (
                    <>
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-sm font-bold text-white">
                        {syncConfig.userEmail || 'เชื่อมต่อบัญชี Google เรียบร้อยแล้ว'}
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                      <span className="text-sm font-medium text-slate-400">
                        ยังไม่ได้เชื่อมต่อ Google Sheets Database
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons: Connect / Disconnect */}
              <div>
                {syncConfig.isConnected ? (
                  <div className="flex items-center space-x-2">
                    {syncConfig.spreadsheetUrl && (
                      <a
                        href={syncConfig.spreadsheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>เปิด Google Sheet</span>
                      </a>
                    )}
                    <button
                      onClick={disconnectGoogleSheets}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-300 rounded-xl text-xs transition border border-slate-700 hover:border-rose-700"
                    >
                      ยกเลิกการเชื่อมต่อ
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleConnect}
                    disabled={isLoading}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition transform active:scale-95 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{isLoading ? 'กำลังเชื่อมต่อ Google...' : 'เชื่อมต่อ Google Sheets Database'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Sync Metadata Details */}
            {syncConfig.isConnected && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] block font-bold uppercase">Spreadsheet ID:</span>
                  <span className="font-mono text-emerald-400 text-[11px] truncate block">
                    {syncConfig.spreadsheetId || '-'}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] block font-bold uppercase">ซิงค์ล่าสุดเมื่อ:</span>
                  <span className="font-bold text-white text-[11px]">
                    {syncConfig.lastSyncedAt ? `${syncConfig.lastSyncedAt} น.` : 'เพิ่งเชื่อมต่อ'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Cloud Database Tables Status */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>ตารางฐานข้อมูลใน Google Sheet (Database Sheets)</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Users className="w-4 h-4 text-amber-400" />
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">Users</span>
                </div>
                <p className="text-lg font-black text-white font-mono">{users.length}</p>
                <p className="text-[10px] text-slate-400">บัญชีผู้ใช้ & รหัสผ่าน</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Store className="w-4 h-4 text-sky-400" />
                  <span className="text-[10px] font-bold text-sky-400 bg-sky-400/10 px-1.5 py-0.5 rounded">Stores</span>
                </div>
                <p className="text-lg font-black text-white font-mono">{stores.length}</p>
                <p className="text-[10px] text-slate-400">ร้านค้า & ความก้าวหน้า %</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">Branches</span>
                </div>
                <p className="text-lg font-black text-white font-mono">{branches.length}</p>
                <p className="text-[10px] text-slate-400">ข้อมูล 6 สาขาหลัก</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <FileText className="w-4 h-4 text-purple-400" />
                  <span className="text-[10px] font-bold text-purple-400 bg-purple-400/10 px-1.5 py-0.5 rounded">Docs</span>
                </div>
                <p className="text-lg font-black text-white font-mono">{documents.length}</p>
                <p className="text-[10px] text-slate-400">เอกสารแบบ & ตรวจรับ</p>
              </div>
            </div>
          </div>

          {/* Sync Operations Controls */}
          {syncConfig.isConnected && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">การซิงค์อัตโนมัติ (Auto-Sync to Cloud)</p>
                  <p className="text-[11px] text-slate-400">
                    บันทึกข้อมูลขึ้น Google Sheets ทันทีเมื่อมีการอัปเดตเปอร์เซ็นต์งานหรือแก้ไขผู้ใช้งาน
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleAutoSync}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 border ${
                    syncConfig.autoSync ? 'bg-emerald-500 border-emerald-400' : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      syncConfig.autoSync ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {/* Push / Pull manual buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-emerald-900/60">
                <button
                  onClick={() => handleSync('push')}
                  disabled={isLoading}
                  className="px-3 py-2 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 border border-emerald-600/50 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50"
                >
                  <UploadCloud className="w-4 h-4 text-emerald-400" />
                  <span>ส่งข้อมูลปัจจุบันขึ้น Google Sheet (Push)</span>
                </button>

                <button
                  onClick={() => handleSync('pull')}
                  disabled={isLoading}
                  className="px-3 py-2 bg-teal-900/60 hover:bg-teal-800/80 text-teal-200 border border-teal-600/50 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50"
                >
                  <DownloadCloud className="w-4 h-4 text-teal-400" />
                  <span>ดึงข้อมูลล่าสุดจาก Google Sheet (Pull)</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>เข้าสู่ระบบออนไลน์ด้วย Username & Password ที่บันทึกในชีต</span>
          </span>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
