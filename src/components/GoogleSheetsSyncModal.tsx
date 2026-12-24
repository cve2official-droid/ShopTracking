import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  FileSpreadsheet,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  DownloadCloud,
  Layers,
  Users,
  Store,
  FileText,
  X,
  Lock,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Link2,
} from 'lucide-react';

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleSheetsSyncModal: React.FC<GoogleSheetsSyncModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    syncConfig,
    connectGoogleSheets,
    disconnectGoogleSheets,
    syncWithGoogleSheets,
    toggleAutoSync,
    branches,
    stores,
    users,
    documents,
  } = useApp();

  const [isLoading, setIsLoading] = useState(false);
  const [customSheetInput, setCustomSheetInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | 'push' | 'disconnect'>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Count media files (.pdf, .jpg, .png, .heic) across Documents & Store Site Photos
  const mediaSummary = useMemo(() => {
    const docMedia = documents.filter((d) =>
      /\.(pdf|jpe?g|png|heic|heif|webp)$/i.test(d.fileName)
    );
    const photoStores = stores.filter(
      (s) => s.sitePhotoDriveFileId || s.sitePhotoFileName || s.sitePhotoUrl
    );
    const pdfCount = docMedia.filter((d) => /\.pdf$/i.test(d.fileName)).length;
    const imgCount =
      docMedia.filter((d) => /\.(jpe?g|png|heic|heif|webp)$/i.test(d.fileName)).length +
      photoStores.length;
    const driveBackedCount =
      documents.filter((d) => Boolean(d.driveFileId)).length +
      stores.filter((s) => Boolean(s.sitePhotoDriveFileId)).length;
    return {
      total: docMedia.length + photoStores.length,
      pdfCount,
      imgCount,
      driveBackedCount,
    };
  }, [documents, stores]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await connectGoogleSheets(customSheetInput.trim() || undefined);
      setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
      if (res.success) {
        setCustomSheetInput('');
        setShowCustomInput(false);
      }
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSync = async (direction: 'both' | 'push' | 'pull' = 'both') => {
    setIsLoading(true);
    setConfirmAction(null);
    setFeedback(null);
    try {
      const res = await syncWithGoogleSheets(direction);
      setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'ซิงค์ข้อมูลไม่สำเร็จ' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisconnectConfirmed = () => {
    disconnectGoogleSheets();
    setConfirmAction(null);
    setFeedback({ type: 'success', text: 'ยกเลิกการเชื่อมต่อ Google Sheets & Drive เรียบร้อยแล้ว' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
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
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Google Sheets & Drive Database
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    syncConfig.isConnected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {syncConfig.isConnected ? 'ONLINE' : 'DISCONNECTED'}
                </span>
              </div>
              <p className="text-xs text-emerald-300/85">
                ฐานข้อมูล Google Sheets พร้อมจัดเก็บไฟล์ .pdf, .jpg, .png, .heic บน Google Drive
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
          {/* Feedback / Error / Re-auth Banner */}
          {(feedback || syncConfig.errorMessage) && (
            <div
              className={`p-3.5 rounded-2xl flex items-start space-x-3 text-xs font-semibold animate-fade-in ${
                feedback?.type === 'success'
                  ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/80 border border-rose-500/60 text-rose-200'
              }`}
            >
              {feedback?.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p>{feedback?.text || syncConfig.errorMessage}</p>
              </div>
            </div>
          )}

          {/* Confirmation Dialog for Destructive/Mutating Actions */}
          {confirmAction && (
            <div className="p-4 rounded-2xl bg-amber-950/70 border border-amber-400/70 space-y-3 animate-fade-in">
              <div className="flex items-start space-x-2.5">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-amber-200">
                    {confirmAction === 'push'
                      ? 'ยืนยันการเขียนทับข้อมูลใน Google Sheets หรือไม่?'
                      : 'ยืนยันการยกเลิกการเชื่อมต่อ Google Sheets & Drive หรือไม่?'}
                  </p>
                  <p className="text-amber-100/80">
                    {confirmAction === 'push'
                      ? `ระบบจะอัปเดตตาราง Users (${users.length}), Stores (${stores.length}), Branches (${branches.length}), Documents (${documents.length}) และ MediaFiles (${mediaSummary.total}) ทับข้อมูลเดิมบน Google Sheet`
                      : 'ข้อมูลในเครื่องและไฟล์บน Google Drive/Sheets จะไม่ถูกลบ แต่การซิงค์อัตโนมัติจะหยุดลงจนกว่าจะเข้าสู่ระบบใหม่'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    confirmAction === 'push' ? handleSync('push') : handleDisconnectConfirmed()
                  }
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black text-white shadow ${
                    confirmAction === 'push'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  {confirmAction === 'push' ? 'ยืนยันบันทึกขึ้น Google Sheet' : 'ยืนยันยกเลิกเชื่อมต่อ'}
                </button>
              </div>
            </div>
          )}

          {/* Connection Status Card */}
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  สถานะการเชื่อมต่อบัญชี Google
                </p>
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
                        {syncConfig.needsReauth
                          ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบด้วย Google ใหม่'
                          : 'ยังไม่ได้เชื่อมต่อ Google Sheets & Google Drive'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {syncConfig.isConnected ? (
                  <>
                    {syncConfig.spreadsheetUrl && (
                      <a
                        href={syncConfig.spreadsheetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>เปิด Sheet</span>
                      </a>
                    )}
                    {syncConfig.driveFolderUrl && (
                      <a
                        href={syncConfig.driveFolderUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow transition"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>เปิด Drive</span>
                      </a>
                    )}
                    <button
                      onClick={() => setConfirmAction('disconnect')}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-300 text-slate-300 rounded-xl text-xs transition border border-slate-700 hover:border-rose-700"
                    >
                      ตัดเชื่อมต่อ
                    </button>
                  </>
                ) : (
                  <GoogleSignInButton
                    onClick={handleConnect}
                    disabled={isLoading}
                    label={isLoading ? 'กำลังเชื่อมต่อ...' : 'Sign in with Google'}
                  />
                )}
              </div>
            </div>

            {/* Optional link existing spreadsheet */}
            {!syncConfig.isConnected && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCustomInput((v) => !v)}
                  className="text-[11px] text-emerald-300 hover:text-emerald-200 flex items-center gap-1.5 font-semibold"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>
                    {showCustomInput
                      ? 'ซ่อนช่องระบุลิงก์ Google Sheet เดิม'
                      : 'มีไฟล์ Google Sheet อยู่แล้ว? วางลิงก์หรือ ID เพื่อเชื่อมต่อ'}
                  </span>
                </button>
                {showCustomInput && (
                  <input
                    type="text"
                    value={customSheetInput}
                    onChange={(e) => setCustomSheetInput(e.target.value)}
                    placeholder="วาง URL หรือ Spreadsheet ID (เว้นว่างเพื่อให้ระบบสร้างไฟล์ใหม่ให้อัตโนมัติ)"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-mono"
                  />
                )}
              </div>
            )}

            {/* Sync Metadata Details */}
            {syncConfig.isConnected && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] block font-bold uppercase">
                    Spreadsheet ID:
                  </span>
                  <span className="font-mono text-emerald-400 text-[11px] truncate block">
                    {syncConfig.spreadsheetId || '-'}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 text-[10px] block font-bold uppercase">
                    ซิงค์ล่าสุดเมื่อ:
                  </span>
                  <span className="font-bold text-white text-[11px]">
                    {syncConfig.lastSyncedAt ? `${syncConfig.lastSyncedAt} น.` : 'พร้อมซิงค์'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Cloud Database Tables Status */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>ตารางฐานข้อมูลใน Google Sheet (6 แท็บ)</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Users className="w-4 h-4 text-amber-400" />
                  <span className="text-[9.5px] font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
                    Users
                  </span>
                </div>
                <p className="text-lg font-black text-white font-mono">{users.length}</p>
                <p className="text-[10px] text-slate-400">บัญชีผู้ใช้</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Store className="w-4 h-4 text-sky-400" />
                  <span className="text-[9.5px] font-bold text-sky-400 bg-sky-400/10 px-1.5 py-0.5 rounded">
                    Stores
                  </span>
                </div>
                <p className="text-lg font-black text-white font-mono">{stores.length}</p>
                <p className="text-[10px] text-slate-400">ร้านค้า & %</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span className="text-[9.5px] font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">
                    Branches
                  </span>
                </div>
                <p className="text-lg font-black text-white font-mono">{branches.length}</p>
                <p className="text-[10px] text-slate-400">สาขาหลัก</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl space-y-1">
                <div className="flex items-center justify-between">
                  <FileText className="w-4 h-4 text-purple-400" />
                  <span className="text-[9.5px] font-bold text-purple-400 bg-purple-400/10 px-1.5 py-0.5 rounded">
                    Docs
                  </span>
                </div>
                <p className="text-lg font-black text-white font-mono">{documents.length}</p>
                <p className="text-[10px] text-slate-400">เอกสารแบบ</p>
              </div>

              <div className="bg-slate-950/80 border border-pink-500/30 p-3 rounded-2xl space-y-1 col-span-2 sm:col-span-1">
                <div className="flex items-center justify-between">
                  <ImageIcon className="w-4 h-4 text-pink-400" />
                  <span className="text-[9.5px] font-bold text-pink-400 bg-pink-400/10 px-1.5 py-0.5 rounded">
                    Media
                  </span>
                </div>
                <p className="text-lg font-black text-white font-mono">{mediaSummary.total}</p>
                <p className="text-[10px] text-slate-400">
                  PDF {mediaSummary.pdfCount} / รูป {mediaSummary.imgCount}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span>
                รูปแบบไฟล์ที่รองรับ:{' '}
                <span className="font-mono font-bold text-amber-300">.pdf .jpg .png .heic</span>
              </span>
              <span className="text-emerald-300 font-semibold">
                จัดเก็บบน Google Drive แล้ว {mediaSummary.driveBackedCount} ไฟล์
              </span>
            </div>
          </div>

          {/* Sync Operations Controls */}
          {syncConfig.isConnected && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-white">การซิงค์อัตโนมัติ (Auto-Sync)</p>
                  <p className="text-[11px] text-slate-400">
                    บันทึกข้อมูลและลิงก์ไฟล์ขึ้น Google Sheets อัตโนมัติเมื่อมีการอัปเดต
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleAutoSync}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 border shrink-0 ${
                    syncConfig.autoSync
                      ? 'bg-emerald-500 border-emerald-400'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      syncConfig.autoSync ? 'translate-x-6' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-emerald-900/60">
                <button
                  onClick={() => setConfirmAction('push')}
                  disabled={isLoading}
                  className="px-3 py-2 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 border border-emerald-600/50 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  ) : (
                    <UploadCloud className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>ส่งข้อมูลขึ้น Google Sheet (Push)</span>
                </button>

                <button
                  onClick={() => handleSync('pull')}
                  disabled={isLoading}
                  className="px-3 py-2 bg-teal-900/60 hover:bg-teal-800/80 text-teal-200 border border-teal-600/50 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                  ) : (
                    <DownloadCloud className="w-4 h-4 text-teal-400" />
                  )}
                  <span>ดึงข้อมูลล่าสุดจาก Sheet (Pull)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400 flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>ไฟล์เอกสารและรูปภาพจะถูกเก็บอย่างปลอดภัยในโฟลเดอร์ Google Drive ของคุณ</span>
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
