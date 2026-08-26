import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, WorkProgress, StoreStatus } from '../types';
import { DatePickerInput } from './DatePickerInput';
import { BranchLogo } from './BranchLogo';
import { SitePhotoUploader } from './SitePhotoUploader';
import { SubmissionSuccessModal, SubmissionData } from './SubmissionSuccessModal';
import { StoreModal } from './StoreModal';
import { getStorePartitionStatus, getFullCompletionProgress } from '../utils/partitionHelper';
import { 
  Zap, 
  Wind, 
  Droplet, 
  Cpu, 
  Building2, 
  Save, 
  CheckCircle2, 
  SlidersHorizontal, 
  ChevronRight, 
  ChevronLeft, 
  Store as StoreIcon, 
  Calendar, 
  UserCheck, 
  Calculator, 
  Sparkles, 
  FileText,
  AlertCircle,
  RefreshCw,
  Plus,
  User,
  TrendingUp,
  Search,
  Check,
  HardHat,
  Clock,
  Sparkle,
  Filter,
  DoorOpen,
  Lock,
  Unlock,
  CheckSquare,
  Square,
  Edit3,
  Tag,
  MapPin,
  Layers
} from 'lucide-react';

export const ProgressInputView: React.FC = () => {
  const { 
    currentUser, 
    branches, 
    stores, 
    updateStoreProgress, 
    updateStore, 
    selectedBranchId, 
    setSelectedBranchId,
    setActiveView
  } = useApp();

  // Branch selection
  const currentBranchCode = currentUser?.role === 'branch_staff' && currentUser.branchId 
    ? currentUser.branchId 
    : (selectedBranchId === 'ALL' ? 'CMA' : selectedBranchId);

  const [activeBranchId, setActiveBranchId] = useState<string>(currentBranchCode);
  const currentBranchObj = branches.find((b) => b.id === activeBranchId);

  useEffect(() => {
    if (currentUser?.role === 'branch_staff' && currentUser.branchId) {
      setActiveBranchId(currentUser.branchId);
    } else if (selectedBranchId !== 'ALL') {
      setActiveBranchId(selectedBranchId);
    }
  }, [currentUser, selectedBranchId]);

  // Stores in selected branch
  const branchStores = stores.filter((s) => s.branchId === activeBranchId);

  // Search & Filter in Left Store List
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredBranchStores = branchStores.filter((s) => {
    const matchQuery = 
      s.storeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.unitNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.zone && s.zone.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchQuery) return false;
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'opened_partition') return s.isPartitionOpened === true;
    if (statusFilter === 'closed_partition') return !s.isPartitionOpened;
    return s.status === statusFilter;
  });

  // Currently selected store ID
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  // Mobile active tab: 'list' (store selector) vs 'form' (progress editor)
  const [mobileTab, setMobileTab] = useState<'list' | 'form'>('list');

  useEffect(() => {
    if (branchStores.length > 0) {
      if (!branchStores.some((s) => s.id === selectedStoreId)) {
        setSelectedStoreId(branchStores[0].id);
      }
    } else {
      setSelectedStoreId('');
    }
  }, [activeBranchId, branchStores]);

  const selectedStore = stores.find((s) => s.id === selectedStoreId);

  // Form State
  const [reporterName, setReporterName] = useState(currentUser?.name || 'สมชาย (เจ้าหน้าที่ OP)');
  const [reporterNameError, setReporterNameError] = useState(false);
  const [sitePhotoUrl, setSitePhotoUrl] = useState<string | undefined>(undefined);

  // Store Basic Metadata Edit States (ชื่อร้านค้า, โซน, หมวดหมู่, เลขที่ Unit)
  const [storeNameEdit, setStoreNameEdit] = useState('');
  const [unitNoEdit, setUnitNoEdit] = useState('');
  const [zoneEdit, setZoneEdit] = useState('');
  const [categoryEdit, setCategoryEdit] = useState('');
  const [isBasicInfoExpanded, setIsBasicInfoExpanded] = useState(true);

  const [progress, setProgress] = useState<WorkProgress>({
    electrical: 0,
    hvac: 0,
    sanitary: 0,
    overallSystems: 0,
    architectural: 0,
  });

  const [status, setStatus] = useState<StoreStatus>('under_construction');
  const [grandOpeningDate, setGrandOpeningDate] = useState('');
  const [notes, setNotes] = useState('');
  const [contractorName, setContractorName] = useState('');
  const [contractorPhone, setContractorPhone] = useState('');
  const [isPartitionOpened, setIsPartitionOpened] = useState<boolean>(false);
  const [partitionOpenedAt, setPartitionOpenedAt] = useState<string>('');
  const [partitionOpenedBy, setPartitionOpenedBy] = useState<string>('');
  const [partitionNotice, setPartitionNotice] = useState<string | null>(null);

  // Submission Modal & Add/Edit Store Modal State
  const [submissionModalData, setSubmissionModalData] = useState<SubmissionData | null>(null);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);
  const [isAddStoreModalOpen, setIsAddStoreModalOpen] = useState(false);
  const [editingStoreForModal, setEditingStoreForModal] = useState<StoreFitting | null>(null);
  const [isEditStoreModalOpen, setIsEditStoreModalOpen] = useState(false);

  // Sync state when selectedStore changes
  useEffect(() => {
    if (selectedStore) {
      setStoreNameEdit(selectedStore.storeName || '');
      setUnitNoEdit(selectedStore.unitNo || '');
      setZoneEdit(selectedStore.zone || '');
      setCategoryEdit(selectedStore.category || '');
      setProgress({ ...selectedStore.progress });
      setStatus(selectedStore.status);
      setGrandOpeningDate(selectedStore.grandOpeningDate);
      setNotes(selectedStore.notes || '');
      setContractorName(selectedStore.contractorName || '');
      setContractorPhone(selectedStore.contractorPhone || '');
      setSitePhotoUrl(selectedStore.sitePhotoUrl);
      setIsPartitionOpened(!!selectedStore.isPartitionOpened);
      setPartitionOpenedAt(selectedStore.partitionOpenedAt || '');
      setPartitionOpenedBy(selectedStore.partitionOpenedBy || '');
      if (selectedStore.reporterName) {
        setReporterName(selectedStore.reporterName);
      }
    }
  }, [selectedStoreId, stores]);

  const handleProgressChange = (field: keyof WorkProgress, value: number | string) => {
    const parsed = typeof value === 'string' ? (value === '' ? 0 : parseInt(value, 10)) : value;
    const clamped = Math.min(100, Math.max(0, isNaN(parsed) ? 0 : parsed));
    setProgress((prev) => {
      const updated = {
        ...prev,
        [field]: clamped,
      };
      // Auto-compute overall systems as the average of electrical, hvac, and sanitary
      if (field === 'electrical' || field === 'hvac' || field === 'sanitary') {
        updated.overallSystems = Math.round((updated.electrical + updated.hvac + updated.sanitary) / 3);
      }
      return updated;
    });
  };

  // Toggle Partition Opened state & Auto-set all 5 progress categories to 100%
  const handleTogglePartitionOpened = (targetStore?: StoreFitting) => {
    const st = targetStore || selectedStore;
    if (!st) return;
    const nextVal = !st.isPartitionOpened;
    const now = Date.now();
    const nowFormatted = new Date().toLocaleString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' น.';
    const todayStr = new Date().toISOString().split('T')[0];
    const openedByStr = reporterName.trim() || currentUser?.name || 'เจ้าหน้าที่ OP';

    if (nextVal) {
      // 1. Automatically set all decoration progress (electrical, hvac, sanitary, overall, architectural) to 100%
      const fullProgress = getFullCompletionProgress();
      
      // 2. Update local form states
      setProgress(fullProgress);
      setStatus('opened');
      setIsPartitionOpened(true);
      setPartitionOpenedAt(nowFormatted);
      setPartitionOpenedBy(openedByStr);

      // 3. Immediately persist 100% progress and partition status
      updateStoreProgress(st.id, fullProgress);
      updateStore(st.id, {
        progress: fullProgress,
        status: 'opened',
        isPartitionOpened: true,
        partitionOpenedAt: nowFormatted,
        partitionOpenedTimestamp: now,
        partitionOpenedDate: todayStr,
        partitionOpenedBy: openedByStr,
        isArchivedFromDashboard: false,
      });

      setPartitionNotice(`🎉 บันทึกเปิด Partition และปรับความก้าวหน้างานทั้งหมดเป็น 100% เรียบร้อยแล้ว! (แสดงบน Dashboard เป็นเวลา 1 วัน และถัดไปอีก 1 วันจะย้ายไปเมนูร้านค้าที่เปิดทำการแล้ว)`);
    } else {
      // Revert / Close Partition
      setIsPartitionOpened(false);
      setPartitionOpenedAt('');
      setPartitionOpenedBy('');
      setStatus('under_construction');

      updateStore(st.id, {
        isPartitionOpened: false,
        status: 'under_construction',
        partitionOpenedAt: undefined,
        partitionOpenedTimestamp: undefined,
        partitionOpenedDate: undefined,
        partitionOpenedBy: undefined,
        isArchivedFromDashboard: false,
      });

      setPartitionNotice('🔒 สลับเป็นปิด Partition เรียบร้อย');
    }

    setTimeout(() => {
      setPartitionNotice(null);
    }, 6000);
  };

  // Test Helper: Simulate day advance (Day 1 vs Day 2 / Archived)
  const handleSimulateDayToggle = (targetStore?: StoreFitting) => {
    const st = targetStore || selectedStore;
    if (!st || !st.isPartitionOpened) return;
    const info = getStorePartitionStatus(st);

    if (info.isDay1) {
      // Simulate that 2 days have passed
      const twoDaysAgo = Date.now() - (2 * 24 * 60 * 60 * 1000 + 1000);
      updateStore(st.id, {
        partitionOpenedTimestamp: twoDaysAgo,
        isArchivedFromDashboard: true,
      });
      setPartitionNotice(`🕒 จำลองเวลา: พ้นกำหนด 1 วันแล้ว -> ย้ายร้าน "${st.storeName}" ออกจาก Dashboard ไปยัง "เมนูร้านค้าที่เปิดทำการแล้ว" เรียบร้อย`);
    } else {
      // Reset back to Day 1 (today)
      updateStore(st.id, {
        partitionOpenedTimestamp: Date.now(),
        isArchivedFromDashboard: false,
      });
      setPartitionNotice(`⏪ จำลองเวลา: ตั้งค่าเป็นวันแรก -> ร้าน "${st.storeName}" แสดงบน Dashboard (วันที่ 1) เรียบร้อย`);
    }
    setTimeout(() => setPartitionNotice(null), 6000);
  };

  // Extract floor display helper (e.g., "3", "G", "1", "2")
  const getFloorDisplay = (s: StoreFitting) => {
    if (s.zone) {
      const match = s.zone.match(/ชั้น\s*([A-Za-z0-9/]+)/i);
      if (match) return match[1];
      if (/ชั้น\s*G/i.test(s.zone)) return 'G';
      if (s.zone.includes('G') || s.zone.includes('GF')) return 'G';
      if (s.zone.includes('1')) return '1';
      if (s.zone.includes('2')) return '2';
      if (s.zone.includes('3')) return '3';
      if (s.zone.includes('4')) return '4';
      if (s.zone.includes('5')) return '5';
    }
    if (s.unitNo) {
      const unitMatch = s.unitNo.match(/^([A-Za-z]|\d)/);
      if (unitMatch) return unitMatch[1].toUpperCase();
    }
    return '1';
  };

  // Helper for step presets (optimized for row fitting, neat button group style)
  const renderStepButtons = (
    field: keyof WorkProgress, 
    currentValue: number, 
    activeBadgeClass: string
  ) => {
    const steps = [0, 25, 50, 75, 100];
    return (
      <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/80 rounded-lg shrink-0 shadow-2xs">
        {steps.map((step) => {
          const isActive = currentValue === step;
          return (
            <button
              key={step}
              type="button"
              onClick={() => handleProgressChange(field, step)}
              className={`h-6 sm:h-6.5 px-1.5 sm:px-2 rounded-md text-[10px] sm:text-[11px] font-bold font-mono transition-all flex items-center justify-center touch-manipulation leading-none ${
                isActive
                  ? `${activeBadgeClass} shadow-xs font-black scale-[1.02] ring-1 ring-black/10`
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/90'
              }`}
            >
              {step}%
            </button>
          );
        })}
      </div>
    );
  };

  // Auto-calculate overall systems from elec + hvac + sanitary
  const handleAutoCalcOverall = () => {
    const avg = Math.round((progress.electrical + progress.hvac + progress.sanitary) / 3);
    handleProgressChange('overallSystems', avg);
  };

  // Save changes
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;

    if (!reporterName.trim()) {
      setReporterNameError(true);
      const el = document.getElementById('reporterNameInput');
      if (el) el.focus();
      return;
    }

    setReporterNameError(false);

    const nowFormatted = new Date().toLocaleString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' น.';

    const finalStoreName = storeNameEdit.trim() || selectedStore.storeName;
    const finalUnitNo = unitNoEdit.trim() || selectedStore.unitNo;
    const finalZone = zoneEdit.trim() || selectedStore.zone;
    const finalCategory = categoryEdit.trim() || selectedStore.category;

    updateStoreProgress(selectedStore.id, progress);
    updateStore(selectedStore.id, {
      storeName: finalStoreName,
      unitNo: finalUnitNo,
      zone: finalZone,
      category: finalCategory,
      status,
      grandOpeningDate,
      notes,
      contractorName,
      contractorPhone,
      reporterName: reporterName.trim(),
      sitePhotoUrl,
      lastSubmittedAt: nowFormatted,
      isPartitionOpened,
      partitionOpenedAt: isPartitionOpened ? (partitionOpenedAt || nowFormatted) : undefined,
      partitionOpenedBy: isPartitionOpened ? (partitionOpenedBy || reporterName.trim() || currentUser?.name) : undefined,
    });

    setSubmissionModalData({
      submittedAt: nowFormatted,
      reporterName: reporterName.trim(),
      storeName: finalStoreName,
      unitNo: finalUnitNo,
      branchCode: activeBranchId,
      branchNameTh: currentBranchObj?.nameTh,
      grandOpeningDate,
      electricalProgress: progress.electrical,
      hvacProgress: progress.hvac,
      sanitaryProgress: progress.sanitary,
      overallSystemsProgress: progress.overallSystems,
      architecturalProgress: progress.architectural,
      sitePhotoUrl,
    });
    setIsSubmissionModalOpen(true);
  };

  // Navigation between stores
  const currentIndex = branchStores.findIndex((s) => s.id === selectedStoreId);
  const handlePrevStore = () => {
    if (currentIndex > 0) {
      setSelectedStoreId(branchStores[currentIndex - 1].id);
    }
  };
  const handleNextStore = () => {
    if (currentIndex < branchStores.length - 1) {
      setSelectedStoreId(branchStores[currentIndex + 1].id);
    }
  };

  // Calculate current average
  const storeAverage = Math.round(
    (progress.electrical + progress.hvac + progress.sanitary + progress.overallSystems + progress.architectural) / 5
  );

  // Status badge styling helper
  const getStatusBadge = (st: StoreStatus) => {
    switch (st) {
      case 'opened':
        return { label: 'เปิดแล้ว', full: 'เปิดบริการแล้ว', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: '#10b981' };
      case 'ready_for_opening':
        return { label: 'พร้อมเปิด', full: 'พร้อมเปิดบริการ', bg: 'bg-teal-100 text-teal-800 border-teal-300', dot: '#0d9488' };
      case 'delayed':
        return { label: 'ล่าช้า', full: 'ล่าช้ากว่าแผน', bg: 'bg-rose-100 text-rose-800 border-rose-300', dot: '#ef4444' };
      case 'drawing_review':
        return { label: 'ตรวจแบบ', full: 'ตรวจและอนุมัติแบบ', bg: 'bg-blue-100 text-blue-800 border-blue-300', dot: '#3b82f6' };
      default:
        return { label: 'กำลังตกแต่ง', full: 'กำลังตกแต่ง', bg: 'bg-amber-100 text-amber-800 border-amber-300', dot: '#f59e0b' };
    }
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Submission Success Confirmation Modal */}
      <SubmissionSuccessModal
        isOpen={isSubmissionModalOpen}
        onClose={() => setIsSubmissionModalOpen(false)}
        data={submissionModalData}
      />

      {/* Add New Store Modal */}
      <StoreModal
        isOpen={isAddStoreModalOpen}
        onClose={() => setIsAddStoreModalOpen(false)}
        branchId={activeBranchId}
      />

      {/* Top Compact Control Bar: Branch Selector + Quick Actions */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:px-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-slate-700 whitespace-nowrap">สาขา:</span>
          <div className="flex items-center space-x-1.5">
            {currentUser?.role === 'admin' ? (
              branches.map((b) => {
                const isSelected = activeBranchId === b.id;
                const count = stores.filter((s) => s.branchId === b.id).length;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setActiveBranchId(b.id);
                      setSelectedBranchId(b.id);
                    }}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-blue-900 text-amber-300 shadow-sm border border-blue-950 font-black'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200'
                    }`}
                  >
                    <BranchLogo branchCode={b.code} size="xs" variant="badge" />
                    <span>{b.code}</span>
                    <span className="text-[10px] opacity-75">({count})</span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-1 rounded-xl text-xs font-black bg-blue-900 text-amber-300 border border-amber-400/40 flex items-center space-x-1.5">
                <BranchLogo branchCode={currentBranchObj?.code || 'CMA'} size="xs" variant="badge" />
                <span>{currentBranchObj?.code} - {currentBranchObj?.nameTh}</span>
                <span className="text-[10px] opacity-75">({branchStores.length} ร้านค้า)</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 self-end md:self-auto">
          <div className="text-xs text-slate-500 font-medium hidden lg:flex items-center space-x-1.5 mr-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>สาขา <strong>{currentBranchObj?.nameTh}</strong> ({branchStores.length} ร้านค้า)</span>
          </div>

          <button
            type="button"
            onClick={() => setIsAddStoreModalOpen(true)}
            className="px-3 py-1.5 bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 text-amber-300 font-bold text-xs rounded-xl shadow-xs border border-amber-400/40 flex items-center space-x-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มร้านค้า</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher (Visible on Mobile screens only) */}
      <div className="lg:hidden flex items-center p-1 bg-slate-200/90 rounded-2xl border border-slate-300 shadow-inner">
        <button
          type="button"
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
            mobileTab === 'list'
              ? 'bg-blue-950 text-amber-300 shadow-sm font-black ring-1 ring-amber-400/40'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <StoreIcon className="w-3.5 h-3.5" />
          <span>รายชื่อร้านค้า ({filteredBranchStores.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('form')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
            mobileTab === 'form'
              ? 'bg-blue-950 text-amber-300 shadow-sm font-black ring-1 ring-amber-400/40'
              : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="truncate max-w-[140px]">
            {selectedStore ? `กรอก %: ${selectedStore.storeName}` : 'ฟอร์มกรอก %'}
          </span>
        </button>
      </div>

      {/* Main Single-Screen 2-Column Layout (50/50 Equal Width on Desktop, Tabbed on Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        
        {/* ================= LEFT COLUMN: STORE DIRECTORY LIST (50% width) ================= */}
        <div className={`bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm flex-col space-y-3 ${
          mobileTab === 'list' ? 'flex' : 'hidden lg:flex'
        }`}>
          
          {/* Top Minimal Selected Branch Header */}
          <div className="pb-2.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2.5 min-w-0">
              <BranchLogo branchCode={currentBranchObj?.code || 'CMA'} size="sm" variant="badge" />
              <div className="flex items-center space-x-2 min-w-0">
                <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                  สาขา {currentBranchObj?.code}
                </span>
                <span className="text-slate-300 text-xs font-bold">•</span>
                <span className="text-xs text-slate-600 font-bold truncate">
                  {currentBranchObj?.nameTh}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 bg-slate-100/90 px-2.5 py-1 rounded-xl border border-slate-200/80 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>{branchStores.length} ร้านค้า</span>
            </div>
          </div>

          {/* Store List Header & Search */}
          <div className="space-y-2">
            <div className="flex items-center justify-between pb-1.5">
              <div className="flex items-center space-x-1.5">
                <StoreIcon className="w-4 h-4 text-blue-900" />
                <h3 className="text-xs sm:text-sm font-black text-slate-800">
                  รายชื่อร้านค้า ({filteredBranchStores.length}/{branchStores.length})
                </h3>
              </div>
              
              <button
                type="button"
                onClick={() => setIsAddStoreModalOpen(true)}
                className="px-2 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg text-[11px] font-black flex items-center space-x-1 shadow-2xs transition"
                title="เพิ่มร้านค้าใหม่ในสาขานี้"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มร้านค้าใหม่</span>
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="relative mt-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาร้านค้า, Unit, โซน..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-slate-600 font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Quick Status Filter Pills */}
            <div className="flex items-center space-x-1 mt-2 overflow-x-auto no-scrollbar pb-0.5">
              {[
                { id: 'ALL', label: 'ทั้งหมด' },
                { id: 'opened_partition', label: '🔓 เปิด Partition แล้ว' },
                { id: 'under_construction', label: 'กำลังตกแต่ง' },
                { id: 'ready_for_opening', label: 'พร้อมเปิด' },
                { id: 'drawing_review', label: 'ตรวจแบบ' },
                { id: 'delayed', label: 'ล่าช้า' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Store Directory Cards List - No forced max-h overflow scrollbar */}
          <div className="space-y-2 pr-0">
            {filteredBranchStores.length === 0 ? (
              <div className="p-6 text-center text-slate-400 space-y-1">
                <AlertCircle className="w-6 h-6 mx-auto text-amber-500/70" />
                <p className="text-xs font-bold text-slate-600">ไม่พบร้านค้าที่ตรงกับเงื่อนไข</p>
                <p className="text-[11px]">ลองเปลี่ยนคำค้นหา หรือกดล้างตัวกรอง</p>
              </div>
            ) : (
              filteredBranchStores.map((s) => {
                const isSelected = s.id === selectedStoreId;
                const avg = Math.round(
                  (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5
                );
                const statusBadge = getStatusBadge(s.status);
                const storeFloor = getFloorDisplay(s);

                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedStoreId(s.id);
                      setMobileTab('form');
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer select-none text-left relative flex flex-col justify-between space-y-2 ${
                      isSelected
                        ? 'bg-blue-950 text-white border-amber-400 shadow-md ring-2 ring-amber-400/20'
                        : 'bg-slate-50/70 hover:bg-white text-slate-800 border-slate-200/90 hover:border-amber-300'
                    }`}
                  >
                    {/* Top Row: Store Name, Quick Edit Button right beside name, Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                          <span 
                            className="w-2 h-2 rounded-full shrink-0" 
                            style={{ backgroundColor: statusBadge.dot }} 
                          />
                          <h4 className={`text-xs font-black truncate max-w-[140px] sm:max-w-[200px] ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                            {s.storeName}
                          </h4>

                          {/* Quick Edit Button - Located right beside store name */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingStoreForModal(s);
                              setIsEditStoreModalOpen(true);
                            }}
                            className={`h-5 px-1.5 rounded transition inline-flex items-center space-x-0.5 text-[9px] font-bold border shrink-0 ${
                              isSelected
                                ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                            }`}
                            title="แก้ไขข้อมูลร้านค้านี้"
                          >
                            <Edit3 className="w-2.5 h-2.5" />
                            <span>แก้ไข</span>
                          </button>
                        </div>
                        <p className={`text-[10px] mt-0.5 truncate ${isSelected ? 'text-amber-200/80' : 'text-slate-500'}`}>
                          Unit {s.unitNo || '-'} • ชั้น {storeFloor} • {s.category || 'ทั่วไป'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end shrink-0 min-w-[44px]">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold leading-none ${
                          isSelected 
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40' 
                            : statusBadge.bg
                        }`}>
                          {statusBadge.label}
                        </span>
                        <span className={`text-xs font-black font-mono mt-0.5 leading-none ${isSelected ? 'text-amber-300' : 'text-slate-900'}`}>
                          {avg}%
                        </span>
                      </div>
                    </div>

                    {/* Partition Status Badge & Quick Action */}
                    <div className="flex items-center justify-between pt-0.5 border-t border-slate-200/60 dark:border-slate-800">
                      <div className="flex items-center space-x-1 min-w-0">
                        {s.isPartitionOpened ? (
                          <>
                            {getStorePartitionStatus(s).isDay1 ? (
                              <span className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-black ${
                                isSelected 
                                  ? 'bg-emerald-400/30 text-emerald-300 border border-emerald-400/50' 
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              }`}>
                                <DoorOpen className="w-3 h-3 text-emerald-500 shrink-0" />
                                <span className="truncate">เปิดแล้ว (วันที่ 1)</span>
                              </span>
                            ) : (
                              <span className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-black ${
                                isSelected 
                                  ? 'bg-teal-400/30 text-teal-300 border border-teal-400/50' 
                                  : 'bg-teal-50 text-teal-800 border border-teal-300'
                              }`}>
                                <DoorOpen className="w-3 h-3 text-teal-600 shrink-0" />
                                <span className="truncate">เปิดแล้ว (ในเมนู)</span>
                              </span>
                            )}
                          </>
                        ) : (
                          <span className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold ${
                            isSelected 
                              ? 'bg-slate-900/60 text-slate-400 border border-slate-700' 
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                            <span className="truncate">ปิด Partition</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTogglePartitionOpened(s);
                        }}
                        className={`text-[9.5px] font-bold px-2 py-0.5 rounded-md transition flex items-center space-x-1 shadow-2xs ${
                          s.isPartitionOpened
                            ? isSelected
                              ? 'bg-emerald-800/60 text-emerald-200 hover:bg-emerald-700 border border-emerald-500/40'
                              : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                            : isSelected
                            ? 'bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 border border-amber-400/40'
                            : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                        }`}
                        title={s.isPartitionOpened ? 'คลิกเพื่อเปลี่ยนเป็นปิด Partition' : 'คลิกเพื่อบันทึกร้านค้าเปิด Partition เรียบร้อยและตั้งค่างาน 100%'}
                      >
                        <DoorOpen className="w-3 h-3" />
                        <span>{s.isPartitionOpened ? '✓ 100% เปิดแล้ว' : 'เปิด Partition'}</span>
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className={`w-full h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-slate-800' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full rounded-full transition-all ${
                            avg >= 100 
                              ? 'bg-emerald-400' 
                              : avg >= 60 
                              ? 'bg-amber-400' 
                              : 'bg-blue-400'
                          }`}
                          style={{ width: `${avg}%` }}
                        />
                      </div>

                      {/* 5 Discipline Mini Badges with larger icons and high contrast */}
                      <div className="grid grid-cols-5 gap-1.5 pt-1">
                        <div 
                          className={`flex items-center justify-center space-x-1 py-1 px-1 rounded-lg border text-[11px] font-mono font-black transition-all ${
                            isSelected 
                              ? 'bg-amber-950/80 border-amber-500/60 text-amber-300 shadow-xs' 
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                          title={`ระบบไฟฟ้า: ${s.progress.electrical}%`}
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>{s.progress.electrical}%</span>
                        </div>

                        <div 
                          className={`flex items-center justify-center space-x-1 py-1 px-1 rounded-lg border text-[11px] font-mono font-black transition-all ${
                            isSelected 
                              ? 'bg-cyan-950/80 border-cyan-500/60 text-cyan-300 shadow-xs' 
                              : 'bg-cyan-50 border-cyan-200 text-cyan-800'
                          }`}
                          title={`ระบบปรับอากาศ (HVAC): ${s.progress.hvac}%`}
                        >
                          <Wind className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                          <span>{s.progress.hvac}%</span>
                        </div>

                        <div 
                          className={`flex items-center justify-center space-x-1 py-1 px-1 rounded-lg border text-[11px] font-mono font-black transition-all ${
                            isSelected 
                              ? 'bg-teal-950/80 border-teal-500/60 text-teal-300 shadow-xs' 
                              : 'bg-teal-50 border-teal-200 text-teal-800'
                          }`}
                          title={`ระบบสุขาภิบาล: ${s.progress.sanitary}%`}
                        >
                          <Droplet className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                          <span>{s.progress.sanitary}%</span>
                        </div>

                        <div 
                          className={`flex items-center justify-center space-x-1 py-1 px-1 rounded-lg border text-[11px] font-mono font-black transition-all ${
                            isSelected 
                              ? 'bg-indigo-950/80 border-indigo-500/60 text-indigo-300 shadow-xs' 
                              : 'bg-indigo-50 border-indigo-200 text-indigo-800'
                          }`}
                          title={`งานระบบรวม: ${s.progress.overallSystems}%`}
                        >
                          <Cpu className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span>{s.progress.overallSystems}%</span>
                        </div>

                        <div 
                          className={`flex items-center justify-center space-x-1 py-1 px-1 rounded-lg border text-[11px] font-mono font-black transition-all ${
                            isSelected 
                              ? 'bg-rose-950/80 border-rose-500/60 text-rose-300 shadow-xs' 
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                          title={`งานอาคาร/สถาปัตย์: ${s.progress.architectural}%`}
                        >
                          <Building2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{s.progress.architectural}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Right active indicator chevron */}
                    {isSelected && (
                      <div className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md hidden lg:flex">
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= RIGHT COLUMN: COMPACT % PROGRESS INPUT EDITOR (50% width) ================= */}
        <div className={`bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-3.5 shadow-sm space-y-2.5 ${
          mobileTab === 'form' ? 'block' : 'hidden lg:block'
        }`}>
          
          {/* Mobile Return to List Button (Visible on Mobile only) */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setMobileTab('list')}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-bold border border-slate-300 shadow-xs transition"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-blue-900" />
              <span>← กลับไปรายการร้านค้า</span>
            </button>
            <span className="text-[11px] text-slate-500 font-medium">
              ร้านที่ {currentIndex + 1} / {branchStores.length}
            </span>
          </div>
          
          {selectedStore ? (
            <form onSubmit={handleSave} className="space-y-2.5">
              
              {/* Active Store Banner & Quick Store Navigator (Row 1) */}
              <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-xl p-2.5 sm:p-3 border border-amber-400/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5 overflow-hidden">
                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                  {/* Floor Badge */}
                  <div className="min-w-[44px] px-1.5 py-1 rounded-lg bg-gradient-to-tr from-amber-400 to-yellow-500 text-slate-950 flex flex-col items-center justify-center font-black shadow-xs shrink-0 border border-amber-300 text-center">
                    <span className="text-[8.5px] uppercase font-black text-slate-800 tracking-wider leading-none">ชั้น</span>
                    <span className="text-xs sm:text-sm font-black text-slate-950 leading-tight">
                      {getFloorDisplay(selectedStore)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                      <h3 className="font-black text-xs sm:text-sm text-white truncate max-w-[180px] sm:max-w-none">
                        {storeNameEdit || selectedStore.storeName}
                      </h3>
                      <span className="px-1.5 py-0.2 rounded bg-blue-900/90 text-amber-300 text-[10px] font-mono font-bold border border-amber-400/40 shrink-0">
                        {unitNoEdit || selectedStore.unitNo || 'ไม่ระบุห้อง'}
                      </span>
                      
                      {/* Edit button placed right beside store name */}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStoreForModal(selectedStore);
                          setIsEditStoreModalOpen(true);
                        }}
                        className="h-5.5 px-2 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] transition inline-flex items-center space-x-1 shadow-2xs shrink-0 border border-amber-300 active:scale-95 whitespace-nowrap"
                        title="แก้ไขข้อมูลร้านค้านี้"
                      >
                        <Edit3 className="w-2.5 h-2.5 text-slate-950" />
                        <span>แก้ไข</span>
                      </button>
                    </div>
                    <p className="text-[10.5px] text-amber-200/80 truncate mt-0.5">
                      ชั้น {getFloorDisplay(selectedStore)} • โซน {zoneEdit || selectedStore.zone || '-'} • {categoryEdit || selectedStore.category || '-'} • เปิด: <strong className="text-amber-300">{grandOpeningDate || selectedStore.grandOpeningDate || '-'}</strong>
                    </p>
                  </div>
                </div>

                {/* Overall Score Badge + Store Cycler */}
                <div className="flex items-center space-x-1.5 shrink-0 flex-wrap gap-y-1.5 justify-end">
                  <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-lg bg-slate-900/90 border border-slate-700/80">
                    <div className="text-right">
                      <span className="text-[8.5px] text-slate-400 font-bold uppercase block leading-none">เฉลี่ยรวม</span>
                      <span className="text-xs sm:text-sm font-black font-mono text-amber-300 leading-none">
                        {storeAverage}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-0.5 bg-slate-900/90 p-0.5 rounded-lg border border-slate-700/80">
                    <button
                      type="button"
                      onClick={handlePrevStore}
                      disabled={currentIndex <= 0}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-300 transition"
                      title="ร้านก่อนหน้า"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span className="text-[9.5px] text-slate-300 font-mono font-bold px-1 whitespace-nowrap">
                      {currentIndex + 1}/{branchStores.length}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextStore}
                      disabled={currentIndex >= branchStores.length - 1}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-300 transition"
                      title="ร้านถัดไป"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* DEDICATED STORE BASIC INFO EDIT SECTION (Row 2) */}
              <div className="bg-slate-50/70 border border-slate-200/90 rounded-xl p-2 sm:p-2.5 shadow-2xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-5 h-5 rounded-md bg-amber-500/15 text-amber-700 flex items-center justify-center font-bold">
                      <StoreIcon className="w-3 h-3" />
                    </div>
                    <span className="text-[11px] font-black text-slate-800">
                      ข้อมูลร้านค้า (ชื่อร้านค้า, โซน, ประเภท, Unit)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingStoreForModal(selectedStore);
                      setIsEditStoreModalOpen(true);
                    }}
                    className="text-[10px] font-bold text-blue-700 hover:text-blue-900 flex items-center space-x-1 hover:underline"
                  >
                    <Edit3 className="w-2.5 h-2.5 text-amber-500" />
                    <span>เปิดฟอร์มแก้ไขละเอียด</span>
                  </button>
                </div>

                {/* 4 Editable Inputs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {/* 1. ชื่อร้านค้า */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                      ชื่อร้านค้า (Store Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={storeNameEdit}
                      onChange={(e) => setStoreNameEdit(e.target.value)}
                      placeholder="เช่น Starbucks"
                      className="w-full bg-white border border-slate-200 focus:border-amber-400 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-900 focus:ring-1 focus:ring-amber-400 focus:outline-none h-7"
                    />
                  </div>

                  {/* 2. เลขที่ห้อง Unit */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                      เลขที่ห้อง (Unit No.)
                    </label>
                    <input
                      type="text"
                      value={unitNoEdit}
                      onChange={(e) => setUnitNoEdit(e.target.value)}
                      placeholder="เช่น 101-102"
                      className="w-full bg-white border border-slate-200 focus:border-blue-400 rounded-lg px-2 py-1 text-[11px] font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-400 focus:outline-none h-7"
                    />
                  </div>

                  {/* 3. โซน / ชั้น */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                      ชั้น / โซน (Zone)
                    </label>
                    <input
                      type="text"
                      list="zone-edit-suggestions"
                      value={zoneEdit}
                      onChange={(e) => setZoneEdit(e.target.value)}
                      placeholder="เช่น ชั้น 1, Fashion"
                      className="w-full bg-white border border-slate-200 focus:border-emerald-400 rounded-lg px-2 py-1 text-[11px] text-slate-900 focus:ring-1 focus:ring-emerald-400 focus:outline-none h-7"
                    />
                    <datalist id="zone-edit-suggestions">
                      <option value="ชั้น G" />
                      <option value="ชั้น 1" />
                      <option value="ชั้น 2" />
                      <option value="ชั้น 3" />
                      <option value="โซน Fashion" />
                      <option value="โซน Food Court" />
                      <option value="โซน IT" />
                    </datalist>
                  </div>

                  {/* 4. ประเภท / หมวดหมู่ */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5 truncate">
                      ประเภท (Category)
                    </label>
                    <input
                      type="text"
                      list="category-edit-suggestions"
                      value={categoryEdit}
                      onChange={(e) => setCategoryEdit(e.target.value)}
                      placeholder="เช่น F&B, Fashion"
                      className="w-full bg-white border border-slate-200 focus:border-purple-400 rounded-lg px-2 py-1 text-[11px] text-slate-900 focus:ring-1 focus:ring-purple-400 focus:outline-none h-7"
                    />
                    <datalist id="category-edit-suggestions">
                      <option value="อาหารและเครื่องดื่ม (Food & Beverage)" />
                      <option value="แฟชั่นและเครื่องแต่งกาย (Fashion & Apparel)" />
                      <option value="ไอทีและสมาร์ทโฟน (IT & Gadgets)" />
                      <option value="สุขภาพและความงาม (Health & Beauty)" />
                      <option value="ธนาคารและบริการ (Bank & Financial Services)" />
                      <option value="ของตกแต่งบ้านและเฟอร์นิเจอร์ (Home & Living)" />
                      <option value="สินค้าทั่วไป (General Retail)" />
                    </datalist>
                  </div>
                </div>
              </div>

              {/* Notification Banner when action performed */}
              {partitionNotice && (
                <div className="p-3 bg-gradient-to-r from-emerald-900 to-teal-900 text-white border border-emerald-400/80 rounded-xl text-xs font-semibold shadow-md flex items-start justify-between gap-2 animate-fade-in">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                    <span>{partitionNotice}</span>
                  </div>
                  <button 
                    onClick={() => setPartitionNotice(null)}
                    className="text-emerald-200 hover:text-white text-xs font-bold px-1"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* DEDICATED PARTITION ACTION CARD (Row 3 - Clear, High Legibility Design) */}
              <div 
                id="partition-action-card"
                className={`rounded-2xl border-2 transition-all p-3.5 sm:p-4 shadow-sm ${
                  isPartitionOpened
                    ? 'bg-emerald-50/80 border-emerald-400/90 text-slate-900'
                    : 'bg-amber-50/60 border-amber-300/90 text-slate-900'
                }`}
              >
                {/* Header & Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700/50">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold border shadow-xs ${
                      isPartitionOpened
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-600/20'
                        : 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/20'
                    }`}>
                      {isPartitionOpened ? <DoorOpen className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2 flex-wrap">
                        <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                          {isPartitionOpened ? 'ร้านค้าเปิด Partition เรียบร้อยแล้ว' : 'สถานะหน้างาน: ปิด Partition (กั้นผนังชั่วคราว)'}
                        </span>
                        
                        {isPartitionOpened ? (
                          <>
                            {selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-600 text-white shadow-2xs">
                                🟢 แสดงบน Dashboard (วันที่ 1/1)
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-teal-700 text-white shadow-2xs">
                                🏪 ย้ายเข้าเมนูร้านค้าเปิดแล้ว
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                            อยู่ระหว่างตกแต่ง
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 mt-0.5 font-medium">
                        {isPartitionOpened
                          ? 'งานระบบและตกแต่งทั้งหมดถูกบันทึก 100% สมบูรณ์'
                          : 'เมื่อหน้างานพร้อมเปิด ให้กดปุ่ม "เปิด Partition" เพื่อบันทึกงานทุกหมวดเป็น 100% อัตโนมัติ'}
                      </p>
                    </div>
                  </div>

                  {/* Primary Action Button */}
                  <div className="flex items-center space-x-2 shrink-0 self-start sm:self-center">
                    <button
                      id="btn-toggle-partition"
                      type="button"
                      onClick={() => handleTogglePartitionOpened()}
                      className={`px-4 py-2 rounded-xl text-xs font-black flex items-center space-x-2 shadow-sm transition transform active:scale-95 ${
                        isPartitionOpened
                          ? 'bg-rose-600 hover:bg-rose-700 text-white border border-rose-500 shadow-rose-600/20'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500 shadow-emerald-600/25'
                      }`}
                    >
                      <DoorOpen className="w-4 h-4" />
                      <span>{isPartitionOpened ? 'สลับกลับเป็นปิด Partition' : 'เปิด Partition (บันทึกงาน 100%)'}</span>
                    </button>
                  </div>
                </div>

                {/* Details Section when Opened */}
                {isPartitionOpened && (
                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5 shadow-2xs flex flex-col justify-center">
                      <span className="text-[10.5px] font-bold text-slate-500 block mb-0.5">📅 วันที่ & เวลาเปิด Partition:</span>
                      <span className="text-xs font-black text-emerald-950 font-mono">
                        {partitionOpenedAt || 'ระบุแล้ว'}
                      </span>
                    </div>

                    <div className="bg-white/90 border border-emerald-200 rounded-xl p-2.5 shadow-2xs flex flex-col justify-center">
                      <span className="text-[10.5px] font-bold text-slate-500 block mb-0.5">👤 ผู้บันทึก / รับแจ้ง:</span>
                      <span className="text-xs font-black text-slate-800 truncate">
                        {partitionOpenedBy || reporterName || 'เจ้าหน้าที่ OP'}
                      </span>
                    </div>

                    <div className="bg-white/90 border border-emerald-200 rounded-xl p-2 flex items-center justify-between gap-2 shadow-2xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-slate-500 block">⏱️ ทดสอบการแสดงผล:</span>
                        <span className="text-[11px] font-black text-emerald-900 truncate block">
                          {selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? 'แสดงบนบอร์ด (วันที่ 1)' : 'ในเมนูร้านค้าเปิดแล้ว'}
                        </span>
                      </div>

                      <button
                        id="btn-simulate-day"
                        type="button"
                        onClick={() => handleSimulateDayToggle()}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 flex items-center space-x-1 shrink-0 transition"
                        title="คลิกเพื่อสลับจำลองแสดงผล วันที่ 1 หรือ วันถัดไป"
                      >
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>{selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? 'จำลองวันถัดไป' : 'จำลองวันแรก'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 COMPACT PROGRESS INPUT TOPICS (Row 4 - Clean Single Line Rows Without Sliders) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-[11px] font-black text-slate-800 flex items-center space-x-1">
                    <SlidersHorizontal className="w-3 h-3 text-blue-900" />
                    <span>ป้อน % ความก้าวหน้า 5 หมวดงานระบบ</span>
                  </h4>

                  <button
                    type="button"
                    onClick={handleAutoCalcOverall}
                    className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md text-[10px] font-bold flex items-center space-x-1 transition shadow-2xs"
                  >
                    <Calculator className="w-2.5 h-2.5" />
                    <span>คำนวณ Auto รวมระบบ</span>
                  </button>
                </div>

                {/* 1. ไฟฟ้า (Electrical) */}
                <div className="bg-slate-50/80 hover:bg-slate-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-2xs transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-black text-slate-900 truncate">1. ไฟฟ้า (Electrical)</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('electrical', progress.electrical, 'bg-amber-500 text-slate-950')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.electrical === 0 ? '' : progress.electrical}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('electrical', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-amber-400/80 rounded-md px-1 text-center font-black text-xs font-mono text-amber-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-amber-500 shadow-2xs"
                      />
                      <span className="text-[10px] font-black text-amber-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 2. ปรับอากาศ (HVAC) */}
                <div className="bg-slate-50/80 hover:bg-slate-50 border border-cyan-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-2xs transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
                      <Wind className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-black text-slate-900 truncate">2. ปรับอากาศ (HVAC)</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('hvac', progress.hvac, 'bg-cyan-500 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.hvac === 0 ? '' : progress.hvac}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('hvac', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-cyan-400/80 rounded-md px-1 text-center font-black text-xs font-mono text-cyan-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-cyan-500 shadow-2xs"
                      />
                      <span className="text-[10px] font-black text-cyan-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 3. สุขาภิบาล (Sanitary) */}
                <div className="bg-slate-50/80 hover:bg-slate-50 border border-teal-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-2xs transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-teal-100 text-teal-600 flex items-center justify-center shrink-0">
                      <Droplet className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-black text-slate-900 truncate">3. สุขาภิบาล (Sanitary)</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('sanitary', progress.sanitary, 'bg-teal-600 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.sanitary === 0 ? '' : progress.sanitary}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('sanitary', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-teal-400/80 rounded-md px-1 text-center font-black text-xs font-mono text-teal-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-teal-500 shadow-2xs"
                      />
                      <span className="text-[10px] font-black text-teal-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 4. รวมระบบ (Overall Systems) */}
                <div className="bg-slate-50/80 hover:bg-slate-50 border border-indigo-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-2xs transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <Cpu className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 truncate block">4. รวมระบบ (Overall)</span>
                      <span className="text-[9px] text-indigo-600 font-medium block truncate">
                        * เฉลี่ยไฟฟ้า+แอร์+สุขาภิบาล
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('overallSystems', progress.overallSystems, 'bg-indigo-600 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.overallSystems === 0 ? '' : progress.overallSystems}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('overallSystems', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-indigo-400/80 rounded-md px-1 text-center font-black text-xs font-mono text-indigo-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-indigo-500 shadow-2xs"
                      />
                      <span className="text-[10px] font-black text-indigo-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 5. อาคาร/สถาปัตย์ (Architectural) */}
                <div className="bg-slate-50/80 hover:bg-slate-50 border border-rose-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 shadow-2xs transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-black text-slate-900 truncate">5. อาคาร/สถาปัตย์ (Arch)</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('architectural', progress.architectural, 'bg-rose-600 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.architectural === 0 ? '' : progress.architectural}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('architectural', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-rose-400/80 rounded-md px-1 text-center font-black text-xs font-mono text-rose-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-rose-500 shadow-2xs"
                      />
                      <span className="text-[10px] font-black text-rose-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* COMPACT METADATA GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 text-xs">
                
                {/* Reporter Staff Name Field */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5 flex items-center justify-between">
                    <span>
                      ผู้รายงาน <span className="text-rose-500 font-black">*</span>
                    </span>
                    {reporterNameError && (
                      <span className="text-[9px] text-rose-600 font-bold">
                        ⚠️ ระบุชื่อ
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="reporterNameInput"
                      type="text"
                      value={reporterName}
                      onChange={(e) => {
                        setReporterName(e.target.value);
                        if (e.target.value.trim()) setReporterNameError(false);
                      }}
                      placeholder="ชื่อเจ้าหน้าที่ OP..."
                      className={`w-full bg-slate-50 rounded-lg px-2.5 py-1 text-xs font-medium focus:outline-none transition h-7.5 ${
                        reporterNameError
                          ? 'border-2 border-rose-500 bg-rose-50 text-rose-900'
                          : 'border border-slate-200 focus:ring-1 focus:ring-amber-500 focus:bg-white'
                      }`}
                    />
                    <User className="w-3 h-3 text-slate-400 absolute right-2 top-2 pointer-events-none" />
                  </div>
                </div>

                {/* Status Dropdown */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    สถานะโครงการ
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StoreStatus)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none h-7.5"
                  >
                    <option value="drawing_review">📄 ตรวจแบบ (Review)</option>
                    <option value="under_construction">👷 กำลังตกแต่ง (Const.)</option>
                    <option value="ready_for_opening">✨ พร้อมเปิด (Ready)</option>
                    <option value="opened">✅ เปิดแล้ว (Opened)</option>
                    <option value="delayed">⚠️ ล่าช้า (Delayed)</option>
                  </select>
                </div>

                {/* Grand Opening Date Picker */}
                <div>
                  <DatePickerInput
                    label="วัน Grand Opening"
                    value={grandOpeningDate}
                    onChange={setGrandOpeningDate}
                  />
                </div>
              </div>

              {/* Contractor & Notes Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    ผู้รับเหมา / เบอร์ติดต่อ
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={contractorName}
                      onChange={(e) => setContractorName(e.target.value)}
                      placeholder="ชื่อผู้รับเหมา..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none h-7"
                    />
                    <input
                      type="text"
                      value={contractorPhone}
                      onChange={(e) => setContractorPhone(e.target.value)}
                      placeholder="081-xxx-xxxx"
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-800 focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none h-7"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                    หมายเหตุหน้างาน
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ระบุความคืบหน้า ปัญหา หรือข้อสังเกต..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] text-slate-800 focus:ring-1 focus:ring-amber-500 focus:bg-white focus:outline-none h-7"
                  />
                </div>
              </div>

              {/* Site Photo & Upload */}
              <div className="pt-0.5">
                <SitePhotoUploader
                  value={sitePhotoUrl}
                  onChange={setSitePhotoUrl}
                  label="แนบรูปถ่ายหน้างานล่าสุด"
                />
              </div>

              {/* COMPACT STICKY SAVE BAR */}
              <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2.5">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[11px] font-bold text-slate-600">ความก้าวหน้าเฉลี่ย:</span>
                  <span className="text-sm font-black font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    {storeAverage}%
                  </span>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 hover:from-blue-900 hover:to-indigo-900 text-amber-300 font-black rounded-xl shadow-xs border border-amber-400/50 transition flex items-center space-x-1.5 text-xs h-8"
                >
                  <Save className="w-3.5 h-3.5 text-amber-400" />
                  <span>บันทึกความก้าวหน้าร้านนี้ (% Save)</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <StoreIcon className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700 text-sm">กรุณาเลือกร้านค้าจากรายชื่อด้านซ้าย</p>
              <p className="text-xs">คลิกร้านค้าที่ต้องการเพื่อเริ่มป้อน % ความคืบหน้า</p>
            </div>
          )}
        </div>

      </div>

      {/* Submission Success Modal */}
      <SubmissionSuccessModal
        isOpen={isSubmissionModalOpen}
        onClose={() => setIsSubmissionModalOpen(false)}
        data={submissionModalData}
      />

      {/* Edit Store Modal (Pre-populated with selected store) */}
      {isEditStoreModalOpen && editingStoreForModal && (
        <StoreModal
          isOpen={isEditStoreModalOpen}
          onClose={() => {
            setIsEditStoreModalOpen(false);
            setEditingStoreForModal(null);
          }}
          branchId={editingStoreForModal.branchId || activeBranchId}
          initialStore={editingStoreForModal}
        />
      )}

      {/* Add New Store Modal */}
      {isAddStoreModalOpen && (
        <StoreModal
          isOpen={isAddStoreModalOpen}
          onClose={() => setIsAddStoreModalOpen(false)}
          branchId={activeBranchId}
        />
      )}
    </div>
  );
};
