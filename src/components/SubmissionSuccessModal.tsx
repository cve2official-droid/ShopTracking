import React, { useEffect, useRef, useState } from 'react';
import { X, CheckCircle, Calendar, UserCheck, Store, Clock, Image as ImageIcon, Zap, Wind, Droplet, Cpu, Building2 } from 'lucide-react';
import { BranchLogo } from './BranchLogo';

export interface SubmissionData {
  submittedAt: string;
  reporterName: string;
  storeName: string;
  unitNo?: string;
  branchCode: string;
  branchNameTh?: string;
  grandOpeningDate?: string;
  electricalProgress: number;
  hvacProgress: number;
  sanitaryProgress: number;
  overallSystemsProgress: number;
  architecturalProgress: number;
  sitePhotoUrl?: string;
}

interface SubmissionSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: SubmissionData | null;
  title?: string;
  autoCloseSeconds?: number;
  autoCloseLabel?: string;
}

export const SubmissionSuccessModal: React.FC<SubmissionSuccessModalProps> = ({
  isOpen,
  onClose,
  data,
  title = 'บันทึกและส่งรายงานเรียบร้อยแล้ว!',
  autoCloseSeconds = 0,
  autoCloseLabel = 'กลับไปหน้า Progress',
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [secondsLeft, setSecondsLeft] = useState<number>(autoCloseSeconds);
  const [barStarted, setBarStarted] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !data || !autoCloseSeconds || autoCloseSeconds <= 0) {
      setSecondsLeft(0);
      setBarStarted(false);
      return;
    }

    setSecondsLeft(autoCloseSeconds);
    setBarStarted(false);

    const rafId = window.requestAnimationFrame(() => {
      setBarStarted(true);
    });

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    const timeoutId = window.setTimeout(() => {
      onCloseRef.current();
    }, autoCloseSeconds * 1000);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [isOpen, data, autoCloseSeconds]);

  if (!isOpen || !data) return null;

  const getProgressWidthClass = () => {
    if (!barStarted || autoCloseSeconds <= 0) return 'w-full';
    const ratio = (secondsLeft - 1) / autoCloseSeconds;
    if (ratio >= 0.78) return 'w-4/5';
    if (ratio >= 0.6) return 'w-2/3';
    if (ratio >= 0.5) return 'w-3/5';
    if (ratio >= 0.36) return 'w-2/5';
    if (ratio >= 0.28) return 'w-1/3';
    if (ratio >= 0.14) return 'w-1/5';
    return 'w-0';
  };

  const progressWidthClass = getProgressWidthClass();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 text-slate-100 rounded-3xl shadow-2xl max-w-md w-full p-6 relative overflow-hidden">
        {/* Background glow decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-emerald-500/10 blur-3xl pointer-events-none rounded-full" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-800 transition z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon */}
        <div className="flex flex-col items-center text-center mb-5 relative z-10">
          <div className="w-16 h-16 bg-emerald-500/15 border-2 border-emerald-500/40 rounded-2xl flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/20 mb-3 animate-bounce-short">
            <CheckCircle className="w-9 h-9" />
          </div>
          <h3 className="text-xl font-extrabold text-white tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-emerald-400 font-semibold mt-1 flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>วันที่และเวลาที่กดส่ง: {data.submittedAt}</span>
          </p>
        </div>

        {/* Submission Details */}
        <div className="space-y-3 text-xs relative z-10">
          {/* Staff Info */}
          <div className="p-3 bg-slate-800/80 border border-slate-700/80 rounded-2xl flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0 font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] text-slate-400 font-medium block">เจ้าหน้าที่ OP ผู้แจ้งส่งข้อมูล</span>
              <p className="font-extrabold text-white text-sm truncate">{data.reporterName || 'เจ้าหน้าที่ OP'}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <BranchLogo branchCode={data.branchCode} size="xs" variant="badge" />
                <span className="text-[10px] text-slate-300 font-medium">
                  สาขา {data.branchNameTh || data.branchCode}
                </span>
              </div>
            </div>
          </div>

          {/* Store Info */}
          <div className="p-3 bg-slate-800/80 border border-slate-700/80 rounded-2xl flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 font-bold">
              <Store className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] text-slate-400 font-medium block">ร้านค้าตกแต่ง</span>
              <p className="font-bold text-white text-sm truncate">{data.storeName} {data.unitNo ? `(ห้อง ${data.unitNo})` : ''}</p>
              {data.grandOpeningDate && (
                <div className="flex items-center space-x-1 text-[11px] text-rose-400 font-semibold mt-0.5">
                  <Calendar className="w-3 h-3" />
                  <span>Grand Opening: {data.grandOpeningDate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Progress Breakdown */}
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-2">
            <span className="text-[11px] font-bold text-slate-300 block mb-1">
              สรุปเปอร์เซ็นต์ความก้าวหน้า (% Work Progress)
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-900 p-2 rounded-xl border border-emerald-500/30 text-center">
                <span className="text-[9px] text-emerald-400 font-semibold flex items-center justify-center gap-1">
                  <Zap className="w-2.5 h-2.5" /> ไฟฟ้า
                </span>
                <p className="font-black text-white text-sm mt-0.5">{data.electricalProgress}%</p>
              </div>

              <div className="bg-slate-900 p-2 rounded-xl border border-cyan-500/30 text-center">
                <span className="text-[9px] text-cyan-400 font-semibold flex items-center justify-center gap-1">
                  <Wind className="w-2.5 h-2.5" /> ปรับอากาศ
                </span>
                <p className="font-black text-white text-sm mt-0.5">{data.hvacProgress}%</p>
              </div>

              <div className="bg-slate-900 p-2 rounded-xl border border-blue-500/30 text-center">
                <span className="text-[9px] text-blue-400 font-semibold flex items-center justify-center gap-1">
                  <Droplet className="w-2.5 h-2.5" /> สุขาภิบาล
                </span>
                <p className="font-black text-white text-sm mt-0.5">{data.sanitaryProgress}%</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 p-2.5 rounded-xl border border-amber-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-xs font-bold text-amber-300">งานระบบรวม</span>
                </div>
                <span className="text-base font-black text-white">{data.overallSystemsProgress}%</span>
              </div>

              <div className="bg-gradient-to-r from-pink-500/10 to-rose-500/10 p-2.5 rounded-xl border border-pink-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <Building2 className="w-3.5 h-3.5 text-pink-400" />
                  <span className="text-xs font-bold text-pink-300">งานอาคารรวม</span>
                </div>
                <span className="text-base font-black text-white">{data.architecturalProgress}%</span>
              </div>
            </div>
          </div>

          {/* Attached Site Photo Preview if present */}
          {data.sitePhotoUrl && (
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-2xl">
              <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mb-1.5">
                <ImageIcon className="w-3 h-3 text-sky-400" /> รูปภาพหน้างานแนบส่ง:
              </span>
              <img
                src={data.sitePhotoUrl}
                alt="รูปถ่ายหน้างาน"
                className="w-full h-36 object-cover rounded-xl border border-slate-700/80 shadow-md"
              />
            </div>
          )}
        </div>

        {/* Auto-close countdown strip */}
        {autoCloseSeconds > 0 && (
          <div className="mt-4 relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-300/90 px-0.5">
              <span>กำลัง{autoCloseLabel}อัตโนมัติ</span>
              <span className="font-mono font-bold text-emerald-300">
                {Math.max(secondsLeft, 0)} วินาที
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700/70">
              <div
                className={`h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full transition-all duration-1000 ease-linear ${progressWidthClass}`}
              />
            </div>
          </div>
        )}

        {/* Action button */}
        <div className={`${autoCloseSeconds > 0 ? 'mt-3' : 'mt-5'} relative z-10`}>
          <button
            onClick={onClose}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-500/20 transition text-sm flex items-center justify-center space-x-2 cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            <span>ตกลง / ปิดหน้าต่าง</span>
          </button>
        </div>
      </div>
    </div>
  );
};
