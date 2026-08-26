import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole, StaffDiscipline } from '../types';
import { exportStoresToCSV, exportBranchSummaryToCSV } from '../utils/exportUtils';
import { 
  Building2, 
  LayoutGrid, 
  BarChart3, 
  Store, 
  ShieldCheck, 
  LogOut, 
  LogIn, 
  User, 
  RotateCcw,
  Sparkles,
  ChevronDown,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  UserPlus,
  Users,
  Database,
  Download,
  FileDown,
  FileSpreadsheet,
  Phone,
  Mail,
  MessageSquare,
  Copy,
  Check,
  Briefcase,
  MapPin,
  Shield,
  X,
  Camera,
  Upload,
  RefreshCw,
  Cloud,
  DoorOpen
} from 'lucide-react';
import { GoogleSheetsSyncModal } from './GoogleSheetsSyncModal';

interface NavbarProps {
  onOpenLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenLogin }) => {
  const { 
    currentUser, 
    users,
    stores,
    documents,
    syncConfig,
    refreshLatestData,
    updateUser,
    logout, 
    switchUser, 
    activeView, 
    setActiveView, 
    branches, 
    selectedBranchId, 
    setSelectedBranchId,
    getBranchAverageProgress,
    resetToInitialData
  } = useApp();

  const [showUserModal, setShowUserModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showGoogleSyncModal, setShowGoogleSyncModal] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [avatarUploadMsg, setAvatarUploadMsg] = useState<string | null>(null);
  const [isRefreshingDb, setIsRefreshingDb] = useState<boolean>(false);
  const [dbNotice, setDbNotice] = useState<string | null>(null);

  const handleManualRefreshDatabase = async () => {
    if (isRefreshingDb) return;
    setIsRefreshingDb(true);
    try {
      const res = await refreshLatestData();
      if (res.success) {
        setDbNotice('✓ อัปเดตข้อมูลล่าสุดจากฐานข้อมูลสำเร็จ');
      } else {
        setDbNotice(res.message);
      }
    } catch {
      setDbNotice('ไม่สามารถเชื่อมต่อฐานข้อมูลได้');
    } finally {
      setIsRefreshingDb(false);
      setTimeout(() => setDbNotice(null), 3000);
    }
  };

  // Profile Photo Upload Handler
  const handleProfilePhotoUpload = (file: File) => {
    if (!currentUser || !file) return;
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedUrl = canvas.toDataURL('image/jpeg', 0.85);
          updateUser(currentUser.id, { avatar: optimizedUrl });
        } else {
          updateUser(currentUser.id, { avatar: rawDataUrl });
        }
        setAvatarUploadMsg('อัปเดตรูปโปรไฟล์สำเร็จ');
        setTimeout(() => setAvatarUploadMsg(null), 3000);
      };
      img.onerror = () => {
        updateUser(currentUser.id, { avatar: rawDataUrl });
        setAvatarUploadMsg('อัปเดตรูปโปรไฟล์สำเร็จ');
        setTimeout(() => setAvatarUploadMsg(null), 3000);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && 'onLine' in navigator) {
      setIsOnline(navigator.onLine);
    }
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const activeBranch = branches.find(b => b.id === selectedBranchId);

  const getBranchTheme = (branchId?: string, role?: string) => {
    if (role === 'admin') {
      return {
        bg: 'bg-purple-600 text-white',
        border: 'border-purple-400',
        ring: 'ring-purple-400/50',
        label: 'สำนักงานใหญ่ (HQ Central Admin)',
        code: 'HQ',
        gradient: 'from-purple-600 to-indigo-700',
        tagBg: 'bg-purple-500/20 text-purple-200 border-purple-400/40'
      };
    }
    switch (branchId) {
      case 'CMA':
        return {
          bg: 'bg-rose-500 text-white',
          border: 'border-rose-400',
          ring: 'ring-rose-400/50',
          label: 'CMA - เซ็นทรัล เชียงใหม่ แอร์พอร์ต',
          code: 'CMA',
          gradient: 'from-rose-500 to-pink-600',
          tagBg: 'bg-rose-500/20 text-rose-200 border-rose-400/40'
        };
      case 'CMI':
        return {
          bg: 'bg-blue-600 text-white',
          border: 'border-blue-400',
          ring: 'ring-blue-400/50',
          label: 'CMI - เซ็นทรัล เชียงใหม่ (เฟสติวัล)',
          code: 'CMI',
          gradient: 'from-blue-600 to-indigo-600',
          tagBg: 'bg-blue-500/20 text-blue-200 border-blue-400/40'
        };
      case 'CRI':
        return {
          bg: 'bg-orange-500 text-white',
          border: 'border-orange-400',
          ring: 'ring-orange-400/50',
          label: 'CRI - เซ็นทรัล เชียงราย',
          code: 'CRI',
          gradient: 'from-orange-500 to-amber-600',
          tagBg: 'bg-orange-500/20 text-orange-200 border-orange-400/40'
        };
      case 'LPG':
        return {
          bg: 'bg-emerald-600 text-white',
          border: 'border-emerald-400',
          ring: 'ring-emerald-400/50',
          label: 'LPG - เซ็นทรัล ลำปาง',
          code: 'LPG',
          gradient: 'from-emerald-600 to-teal-600',
          tagBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
        };
      case 'PNL':
        return {
          bg: 'bg-fuchsia-600 text-white',
          border: 'border-fuchsia-400',
          ring: 'ring-fuchsia-400/50',
          label: 'PNL - เซ็นทรัล พิษณุโลก',
          code: 'PNL',
          gradient: 'from-fuchsia-600 to-pink-600',
          tagBg: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40'
        };
      case 'NKW':
        return {
          bg: 'bg-teal-600 text-white',
          border: 'border-teal-400',
          ring: 'ring-teal-400/50',
          label: 'NKW - เซ็นทรัล นครสวรรค์',
          code: 'NKW',
          gradient: 'from-teal-600 to-cyan-600',
          tagBg: 'bg-teal-500/20 text-teal-200 border-teal-400/40'
        };
      default:
        return {
          bg: 'bg-amber-500 text-slate-950',
          border: 'border-amber-400',
          ring: 'ring-amber-400/50',
          label: branchId || 'ส่วนกลาง',
          code: branchId || 'CPN',
          gradient: 'from-amber-500 to-yellow-500',
          tagBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40'
        };
    }
  };

  const getDisciplineLabel = (discipline?: StaffDiscipline) => {
    switch (discipline) {
      case 'mep':
        return { label: '🔧 งานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)', color: 'text-sky-300 bg-sky-950/60 border-sky-600/40' };
      case 'architectural':
        return { label: '📐 สถาปัตย์ ตกแต่ง & ดีไซน์', color: 'text-amber-300 bg-amber-950/60 border-amber-600/40' };
      case 'civil_structure':
        return { label: '🏗️ งานโยธา & โครงสร้าง', color: 'text-orange-300 bg-orange-950/60 border-orange-600/40' };
      case 'safety':
        return { label: '🧯 ความปลอดภัย & ป้องกันอัคคีภัย', color: 'text-rose-300 bg-rose-950/60 border-rose-600/40' };
      case 'tenant_coordinator':
        return { label: '🤝 ประสานงานผู้เช่า (TCD)', color: 'text-teal-300 bg-teal-950/60 border-teal-600/40' };
      case 'branch_manager':
        return { label: '⭐ ผู้จัดการสาขา / บริหาร', color: 'text-yellow-300 bg-yellow-950/60 border-yellow-600/40' };
      default:
        return { label: '🏢 ประจำสาขา', color: 'text-slate-300 bg-slate-800 border-slate-700' };
    }
  };

  const handleCopy = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const userTheme = getBranchTheme(currentUser?.branchId, currentUser?.role);
  const disciplineInfo = getDisciplineLabel(currentUser?.discipline);
  const assignedStoresCount = currentUser?.branchId
    ? stores.filter(s => s.branchId === currentUser.branchId).length
    : stores.length;

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white shadow-xl border-b-2 border-amber-400/80">
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-1.5">
        <div className="flex items-center justify-between min-h-[4.5rem] gap-2 sm:gap-4">
          
          {/* Logo & Application Title */}
          <div 
            onClick={() => setActiveView('analytics')}
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer select-none shrink-0"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-white bg-blue-950 flex items-center justify-center shadow-lg shrink-0 ring-2 ring-amber-400/50 transition-transform hover:scale-105">
              <span className="font-black text-xs sm:text-sm text-amber-400 tracking-wider font-mono select-none drop-shadow-sm">
                CPN
              </span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-sm sm:text-base text-white tracking-tight leading-tight whitespace-nowrap">
                  Shop Progress Tracking
                </h1>
              </div>
              <p className="text-[10px] text-amber-300/90 font-medium tracking-wide whitespace-nowrap hidden sm:block">
                Design & Fit-Out Compliance Centralized R3
              </p>
            </div>
          </div>

          {/* Navigation Tabs - Modern Floating Capsule Bar (Inspired by Reference) */}
          <div className="hidden lg:flex flex-1 justify-center px-2 min-w-0">
            <nav className="flex items-center space-x-1 sm:space-x-1.5 bg-slate-950/95 p-1.5 rounded-full border border-slate-700/80 shadow-2xl backdrop-blur-md max-w-full">
              {/* Overview */}
              <button
                type="button"
                onClick={() => setActiveView('analytics')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'analytics' || activeView === 'all_in_one'
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
                title="Overview & Analytics - สรุปภาพรวมและวิเคราะห์ข้อมูล"
              >
                <BarChart3 className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Overview</span>
                {(activeView === 'analytics' || activeView === 'all_in_one') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Progress */}
              <button
                type="button"
                onClick={() => setActiveView('progress_input')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'progress_input'
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
                title="Progress Entry - บันทึกเปอร์เซ็นต์ความคืบหน้าร้านค้า"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Progress</span>
                {activeView === 'progress_input' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Matrix */}
              <button
                type="button"
                onClick={() => setActiveView('matrix')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'matrix'
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
                title="Branch Matrix - ตารางเปรียบเทียบทุกสาขา"
              >
                <LayoutGrid className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Matrix</span>
                {activeView === 'matrix' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Branches */}
              <button
                type="button"
                onClick={() => setActiveView('branch')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'branch'
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
                title="Branches - จัดการและดูข้อมูลสาขา"
              >
                <Store className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Branches</span>
                {activeView === 'branch' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Drawings & Docs */}
              <button
                type="button"
                onClick={() => setActiveView('drawing_docs')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'drawing_docs'
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
                title="Drawings & Documents - แบบและเอกสารประกอบ"
              >
                <div className="relative">
                  <FileSpreadsheet className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                  {/* Notification Dot (like Reference) */}
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-950" />
                </div>
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Drawings</span>
                {activeView === 'drawing_docs' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Opened Stores */}
              <button
                type="button"
                onClick={() => setActiveView('opened_stores')}
                className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                  activeView === 'opened_stores'
                    ? 'bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950 shadow-md font-black ring-2 ring-emerald-300/60'
                    : 'text-slate-400 hover:text-emerald-300 hover:bg-slate-900/80'
                }`}
                title="ร้านค้าที่เปิด Partition / เปิดดำเนินการแล้ว"
              >
                <div className="relative">
                  <DoorOpen className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-950 animate-pulse" />
                </div>
                <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">เปิดแล้ว</span>
                {activeView === 'opened_stores' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                )}
              </button>

              {/* Staff (Admin Only) */}
              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setActiveView('staff')}
                  className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                    activeView === 'staff'
                      ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                  }`}
                  title="ระบบจัดการรายชื่อเจ้าหน้าที่ประจำสาขา"
                >
                  <div className="relative">
                    <Users className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-950" />
                  </div>
                  <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Staff</span>
                  {activeView === 'staff' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                  )}
                </button>
              )}

              {/* Admin (Admin Only) */}
              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 min-w-[58px] ${
                    activeView === 'admin'
                      ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 shadow-md font-black ring-2 ring-amber-300/60'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                  }`}
                  title="Admin Settings & Users"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                  <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">Admin</span>
                  {activeView === 'admin' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-950 mt-0.5" />
                  )}
                </button>
              )}
            </nav>
          </div>

          {/* User Controls & OP Staff Info Switcher */}
          <div className="flex items-center space-x-2 shrink-0">
            {/* Database Cloud Sync Status & Quick Check Button (Continuous 24/7 Online Sync) */}
            {currentUser?.role === 'admin' ? (
              <div className="flex items-center space-x-1.5">
                <button
                  id="navbar-google-sheets-sync-btn"
                  onClick={() => setShowGoogleSyncModal(true)}
                  className={`h-9 px-3.5 rounded-full flex items-center space-x-2 text-xs font-semibold border shadow-md select-none shrink-0 transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                    syncConfig.isConnected
                      ? 'bg-gradient-to-r from-emerald-950/95 to-teal-950/90 hover:from-emerald-900/90 hover:to-teal-900/90 border-emerald-500/80 text-emerald-300 shadow-emerald-950/40 ring-1 ring-emerald-500/40'
                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                  title={
                    syncConfig.status === 'syncing' || isRefreshingDb
                      ? 'กำลังเชื่อมต่อและซิงค์ข้อมูลกับฐานข้อมูลแบบเรียลไทม์...'
                      : syncConfig.isConnected
                      ? `ฐานข้อมูลออนไลน์ตลอดเวลา (Online Realtime 🟢) - ซิงค์ล่าสุด: ${syncConfig.lastSyncedAt || 'พร้อมใช้งาน'} • คลิกเพื่อตั้งค่าระบบ`
                      : 'ฐานข้อมูลออฟไลน์ (Database Offline 🔴) • คลิกเพื่อเชื่อมต่อ Google Sheets'
                  }
                >
                  <Database
                    className={`w-3.5 h-3.5 ${
                      syncConfig.status === 'syncing' || isRefreshingDb
                        ? 'text-amber-400 animate-spin'
                        : syncConfig.isConnected
                        ? 'text-emerald-400 drop-shadow'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="relative flex h-2 w-2">
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        syncConfig.status === 'syncing' || isRefreshingDb ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                    />
                    <span
                      className={`relative inline-flex rounded-full h-2 w-2 ${
                        syncConfig.status === 'syncing' || isRefreshingDb
                          ? 'bg-amber-400'
                          : syncConfig.isConnected
                          ? 'bg-emerald-400'
                          : 'bg-rose-500'
                      }`}
                    />
                  </span>
                  <span className="font-mono text-[11px] font-bold tracking-wider hidden sm:inline">
                    {syncConfig.isConnected ? 'DB ONLINE' : 'OFFLINE'}
                  </span>
                </button>

                <button
                  onClick={handleManualRefreshDatabase}
                  disabled={isRefreshingDb}
                  className="w-9 h-9 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 flex items-center justify-center text-slate-300 hover:text-white transition shadow-md active:scale-95 disabled:opacity-50"
                  title={`ดึงข้อมูลล่าสุดจากฐานข้อมูลทันที (ซิงค์ล่าสุด: ${syncConfig.lastSyncedAt || 'ก่อนหน้า'})`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingDb ? 'animate-spin text-amber-400' : ''}`} />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={handleManualRefreshDatabase}
                  disabled={isRefreshingDb}
                  id="navbar-google-sheets-sync-btn"
                  className={`h-9 px-3.5 rounded-full flex items-center space-x-2 text-xs font-semibold border shadow-md select-none shrink-0 transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                    syncConfig.isConnected
                      ? 'bg-gradient-to-r from-emerald-950/90 to-teal-950/80 border-emerald-500/70 text-emerald-300 shadow-emerald-950/30 ring-1 ring-emerald-500/30'
                      : 'bg-slate-900/90 border-slate-700 text-slate-400'
                  }`}
                  title={
                    syncConfig.isConnected
                      ? `ระบบฐานข้อมูลออนไลน์แบบเรียลไทม์ (Live Online 🟢) - ซิงค์ล่าสุด: ${syncConfig.lastSyncedAt || 'เรียลไทม์'} • คลิกเพื่อดึงข้อมูลล่าสุด`
                      : 'สถานะออฟไลน์ (Offline) • คลิกเพื่อตรวจสอบข้อมูลล่าสุด'
                  }
                >
                  <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span className="font-mono text-[11px] font-bold tracking-wider">
                    {syncConfig.isConnected ? 'ONLINE' : 'OFFLINE'}
                  </span>
                  <RefreshCw className={`w-3 h-3 text-slate-400 hover:text-white ml-0.5 ${isRefreshingDb ? 'animate-spin text-amber-400' : ''}`} />
                </button>
              </div>
            )}

            {/* Sync Notification Toast */}
            {dbNotice && (
              <div className="fixed top-16 right-6 z-50 bg-slate-950/95 border border-emerald-500 text-emerald-300 text-xs px-3.5 py-2 rounded-xl shadow-2xl animate-fade-in flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{dbNotice}</span>
              </div>
            )}

            {/* Quick Export for Admin - Distinct File Export Icon & Style */}
            {currentUser?.role === 'admin' && (
              <div className="relative hidden md:block">
                <button
                  id="navbar-export-database-btn"
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-sky-950/90 hover:bg-sky-900 border-2 border-sky-500/80 hover:border-sky-400 flex items-center justify-center text-sky-400 shadow-md hover:shadow-sky-500/30 transition-all shrink-0 ring-2 ring-sky-500/30 hover:scale-105 active:scale-95 focus:outline-hidden"
                  title="ส่งออกฐานข้อมูลความคืบหน้าร้านค้า (Export Database / Excel / CSV)"
                >
                  <FileDown className="w-5 h-5 text-sky-400 drop-shadow" />
                </button>

                {showExportMenu && (
                  <div 
                    className="absolute right-0 mt-2 w-72 bg-slate-950/95 backdrop-blur-md border-2 border-sky-500/80 rounded-2xl shadow-2xl z-50 overflow-hidden py-1 text-white animate-fade-in text-xs"
                    onMouseLeave={() => setShowExportMenu(false)}
                  >
                    <div className="px-3.5 py-2.5 bg-sky-950/90 border-b border-sky-800/80 flex items-center space-x-2">
                      <FileDown className="w-4 h-4 text-sky-400 shrink-0" />
                      <div>
                        <p className="text-[10px] uppercase font-bold text-sky-300 tracking-wider">
                          ส่งออกฐานข้อมูล (Export Database)
                        </p>
                        <p className="text-[9.5px] text-slate-400">ส่งออกข้อมูลเป็นไฟล์ Excel / CSV</p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => {
                        exportStoresToCSV(stores, branches);
                        setShowExportMenu(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-sky-900/40 flex items-center space-x-2.5 transition text-slate-100 font-medium border-b border-slate-800/60"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-100">ข้อมูลร้านค้าทั้งหมด ({stores.length} ร้าน)</p>
                        <p className="text-[10px] text-slate-400">ชื่อร้าน, หมวดงาน %, สถานะ, ผู้รับเหมา</p>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        exportBranchSummaryToCSV(branches, stores, getBranchAverageProgress);
                        setShowExportMenu(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-sky-900/40 flex items-center space-x-2.5 transition text-slate-100 font-medium"
                    >
                      <Download className="w-4 h-4 text-sky-400 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-100">สรุปภาพรวมสาขาทั้ง 6 สาขา</p>
                        <p className="text-[10px] text-slate-400">CMA, CMI, CRI, LPG, PNL, NKW</p>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Current Active User Profile Trigger Icon & Button */}
            {currentUser ? (
              <div className="relative">
                <button
                  id="navbar-user-profile-btn"
                  onClick={() => setShowUserModal(!showUserModal)}
                  className="relative p-0.5 rounded-full border-2 border-amber-400 hover:border-amber-300 transition-all shadow-md hover:shadow-amber-400/30 group ring-2 ring-amber-400/30 hover:scale-105 active:scale-95 focus:outline-hidden"
                  title={`${currentUser.name} (${currentUser.position || currentUser.role}) - คลิกเพื่อเปิด Mini Profile`}
                >
                  {/* Circular User Avatar with Branch Signature Gradient & Status Indicator */}
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br ${userTheme.gradient} border border-white/40 flex items-center justify-center text-white shadow-inner overflow-hidden`}>
                    {currentUser.avatar ? (
                      <img 
                        src={currentUser.avatar} 
                        alt={currentUser.name} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 drop-shadow" />
                    )}
                  </div>
                  {/* Active online beacon indicator */}
                  <span 
                    className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-950 ring-1 ring-emerald-400 shadow-xs" 
                    title="ออนไลน์ (Online / Active)"
                  />
                </button>

                {/* Mini Profile Dropdown anchored directly below the user button */}
                {showUserModal && (
                  <>
                    {/* Invisible backdrop to dismiss on outside click */}
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowUserModal(false)} 
                    />

                    <div 
                      id="navbar-mini-profile-dropdown"
                      className="absolute right-0 top-full mt-2.5 w-80 sm:w-96 bg-slate-950/98 backdrop-blur-md border-2 border-amber-400 rounded-2xl shadow-2xl z-50 overflow-hidden text-white animate-fade-in"
                    >
                      {/* Top Accent Gradient Ribbon */}
                      <div className={`h-1.5 w-full bg-gradient-to-r ${userTheme.gradient}`} />

                      <div className="p-4 space-y-3.5">
                        
                        {/* Mini Profile Header */}
                        <div className="flex items-start justify-between gap-2.5 pb-3 border-b border-slate-800">
                          <div className="flex items-center space-x-3 min-w-0">
                            <div className="relative shrink-0 group/navavatar">
                              <div className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${userTheme.gradient} border-2 border-white/40 flex items-center justify-center text-white text-xl font-black shadow-md overflow-hidden`}>
                                {currentUser.avatar ? (
                                  <img 
                                    src={currentUser.avatar} 
                                    alt={currentUser.name} 
                                    className="w-full h-full object-cover" 
                                  />
                                ) : (
                                  <span className="text-xl font-black">{currentUser.name.slice(0, 1)}</span>
                                )}
                              </div>

                              {/* Interactive Upload Overlay */}
                              <label
                                className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover/navavatar:opacity-100 flex flex-col items-center justify-center cursor-pointer transition text-amber-400 text-[8px] font-bold"
                                title="คลิกเพื่ออัปโหลด/เปลี่ยนรูปโปรไฟล์"
                              >
                                <Camera className="w-4 h-4 text-amber-400" />
                                <span>เปลี่ยนรูป</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleProfilePhotoUpload(file);
                                      e.target.value = '';
                                    }
                                  }}
                                />
                              </label>

                              {/* Tiny Camera Badge */}
                              <label
                                className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-slate-900 border border-amber-400/80 text-amber-400 flex items-center justify-center cursor-pointer hover:bg-amber-400 hover:text-slate-950 transition shadow-sm z-10"
                                title="อัปโหลดรูปโปรไฟล์"
                              >
                                <Camera className="w-2.5 h-2.5" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleProfilePhotoUpload(file);
                                      e.target.value = '';
                                    }
                                  }}
                                />
                              </label>

                              <span 
                                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-950 ring-1 ring-emerald-400 shadow-xs z-10" 
                                title="ออนไลน์ (Online)"
                              />
                            </div>

                            <div className="min-w-0">
                              <h4 className="font-extrabold text-white text-sm truncate leading-tight">
                                {currentUser.name}
                              </h4>
                              <p className="text-[11px] text-amber-300 font-medium truncate mt-0.5">
                                {currentUser.position || (currentUser.role === 'admin' ? 'Central Admin (HQ)' : 'Branch Staff')}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className={`px-1.5 py-0.2 rounded text-[9px] font-black font-mono shadow-2xs ${userTheme.bg}`}>
                                  {userTheme.code}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  @{currentUser.username}
                                </span>
                                {currentUser.employeeId && (
                                  <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                                    ID: {currentUser.employeeId}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => setShowUserModal(false)}
                            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition shrink-0"
                            title="ปิด Mini Profile"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {avatarUploadMsg && (
                          <div className="bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-emerald-300 text-[11px] font-semibold text-center animate-fade-in">
                            ✓ {avatarUploadMsg}
                          </div>
                        )}

                        {/* Details Grid (Branch, Role, Discipline) */}
                        <div className="space-y-2 text-xs">
                          {/* Branch & Assigned Stores */}
                          <div className="flex items-center justify-between bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-800">
                            <div className="flex items-center space-x-2 text-slate-300">
                              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="truncate max-w-[170px] text-[11px] font-medium">
                                {userTheme.label}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30 whitespace-nowrap">
                              {assignedStoresCount} ร้านค้า
                            </span>
                          </div>

                          {/* Discipline / Department */}
                          <div className="bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-800 space-y-1">
                            <div className="flex items-center space-x-1.5 text-slate-400 text-[10px]">
                              <Briefcase className="w-3 h-3 text-sky-400" />
                              <span>สายงาน / แผนก:</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${disciplineInfo.color}`}>
                                {disciplineInfo.label}
                              </span>
                              {currentUser.department && (
                                <span className="text-[10px] text-slate-300 font-medium">
                                  • {currentUser.department}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Contact Info (Phone & Line) */}
                          <div className="bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-800 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center space-x-1.5 text-slate-400">
                                <Phone className="w-3 h-3 text-emerald-400" />
                                <span>เบอร์โทร:</span>
                              </span>
                              <div className="flex items-center space-x-1">
                                <a 
                                  href={`tel:${currentUser.phone ? currentUser.phone.replace(/[^0-9]/g, '') : '0814567890'}`}
                                  className="font-mono font-bold text-emerald-400 hover:underline"
                                >
                                  {currentUser.phone || '081-456-7890'}
                                </a>
                                <button
                                  onClick={() => handleCopy(currentUser.phone || '081-456-7890', 'phone')}
                                  className="p-1 text-slate-400 hover:text-white"
                                  title="คัดลอกเบอร์โทร"
                                >
                                  {copiedField === 'phone' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center space-x-1.5 text-slate-400">
                                <Mail className="w-3 h-3 text-sky-400" />
                                <span>อีเมล:</span>
                              </span>
                              <a 
                                href={`mailto:${currentUser.email || `${currentUser.username}@cpn.co.th`}`}
                                className="font-mono text-sky-300 hover:underline truncate max-w-[160px] text-[10.5px]"
                                title={currentUser.email || `${currentUser.username}@cpn.co.th`}
                              >
                                {currentUser.email || `${currentUser.username}@cpn.co.th`}
                              </a>
                            </div>

                            {currentUser.lineId && (
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="flex items-center space-x-1.5 text-slate-400">
                                  <MessageSquare className="w-3 h-3 text-green-400" />
                                  <span>Line ID:</span>
                                </span>
                                <div className="flex items-center space-x-1">
                                  <span className="font-mono font-bold text-green-400">{currentUser.lineId}</span>
                                  <button
                                    onClick={() => handleCopy(currentUser.lineId || '', 'line')}
                                    className="p-1 text-slate-400 hover:text-white"
                                    title="คัดลอก Line ID"
                                  >
                                    {copiedField === 'line' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Quick Account Switch for Central Admin */}
                        {currentUser.role === 'admin' && (
                          <div className="pt-2 border-t border-slate-800 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase">
                              <span>สลับผู้ใช้งานด่วน (Switch User)</span>
                              <button
                                onClick={() => {
                                  setActiveView('staff');
                                  setShowUserModal(false);
                                }}
                                className="text-amber-400 hover:underline"
                              >
                                ดู Staff ทั้งหมด →
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-1 max-h-24 overflow-y-auto pr-0.5">
                              {users.map((u) => {
                                const uTheme = getBranchTheme(u.branchId, u.role);
                                const isCurrent = u.id === currentUser.id;
                                return (
                                  <button
                                    key={u.id}
                                    onClick={() => {
                                      switchUser(u);
                                      setShowUserModal(false);
                                    }}
                                    className={`p-1.5 rounded-lg border text-[10px] transition text-left ${
                                      isCurrent
                                        ? 'bg-blue-900/90 text-amber-300 font-bold border-amber-400'
                                        : 'bg-slate-900 hover:bg-slate-850 text-slate-300 border-slate-800'
                                    }`}
                                  >
                                    <div className="flex items-center space-x-1">
                                      <span className={`px-1 py-0.1 rounded text-[7.5px] font-black font-mono ${uTheme.bg}`}>
                                        {uTheme.code}
                                      </span>
                                      <span className="truncate font-semibold">{u.name.split(' ')[0]}</span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Actions & Prominent Logout Button */}
                        <div className="pt-2.5 border-t border-slate-800 flex items-center gap-2">
                          {currentUser.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveView('staff');
                                setShowUserModal(false);
                              }}
                              className="px-3 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition border border-slate-800 flex items-center space-x-1.5"
                            >
                              <Users className="w-3.5 h-3.5 text-amber-400" />
                              <span>Staff ทั้งหมด</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              logout();
                              setShowUserModal(false);
                            }}
                            className="flex-1 py-2 px-3 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:via-red-500 hover:to-rose-600 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-950/60 border border-rose-400/50 flex items-center justify-center space-x-1.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
                          >
                            <LogOut className="w-3.5 h-3.5 shrink-0" />
                            <span>ออกจากระบบ</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className="flex items-center space-x-2 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 px-4 py-2 rounded-xl text-xs font-black text-slate-950 shadow-md transition"
              >
                <LogIn className="w-4 h-4" />
                <span>เข้าสู่ระบบ</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile View Navigation Bar - Capsule Style */}
        <div className="lg:hidden py-1.5 border-t border-slate-800">
          <div className="flex items-center space-x-1 overflow-x-auto px-1 no-scrollbar bg-slate-950/90 p-1 rounded-full border border-slate-700/80">
            <button
              onClick={() => setActiveView('analytics')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'analytics' || activeView === 'all_in_one'
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="mt-0.5 leading-tight">Overview</span>
            </button>

            <button
              onClick={() => setActiveView('progress_input')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'progress_input' 
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="mt-0.5 leading-tight">Progress</span>
            </button>

            <button
              onClick={() => setActiveView('matrix')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'matrix' 
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="mt-0.5 leading-tight">Matrix</span>
            </button>

            <button
              onClick={() => setActiveView('branch')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'branch' 
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span className="mt-0.5 leading-tight">Branches</span>
            </button>

            <button
              onClick={() => setActiveView('drawing_docs')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'drawing_docs' 
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="relative">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-amber-400 ring-1 ring-slate-950" />
              </div>
              <span className="mt-0.5 leading-tight">Drawings</span>
            </button>

            <button
              onClick={() => setActiveView('opened_stores')}
              className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                activeView === 'opened_stores' 
                  ? 'bg-gradient-to-b from-emerald-400 to-teal-500 text-slate-950 font-black shadow-sm ring-1 ring-emerald-300/60' 
                  : 'text-slate-400 hover:text-emerald-300'
              }`}
            >
              <div className="relative">
                <DoorOpen className="w-3.5 h-3.5" />
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-1 ring-slate-950 animate-pulse" />
              </div>
              <span className="mt-0.5 leading-tight">เปิดแล้ว</span>
            </button>

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setActiveView('staff')}
                className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                  activeView === 'staff' 
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <div className="relative">
                  <Users className="w-3.5 h-3.5" />
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-amber-400 ring-1 ring-slate-950" />
                </div>
                <span className="mt-0.5 leading-tight">Staff</span>
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setActiveView('admin')}
                className={`flex flex-col items-center justify-center px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                  activeView === 'admin' 
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 font-black shadow-sm ring-1 ring-amber-300/60' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="mt-0.5 leading-tight">Admin</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Google Sheets Sync & Online Cloud DB Modal */}
      <GoogleSheetsSyncModal
        isOpen={showGoogleSyncModal}
        onClose={() => setShowGoogleSyncModal(false)}
      />
    </header>
  );
};
