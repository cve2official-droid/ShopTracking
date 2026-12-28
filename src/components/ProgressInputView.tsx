import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, WorkProgress, StoreStatus, SitePhotoItem } from '../types';
import { DatePickerInput } from './DatePickerInput';
import { BranchLogo } from './BranchLogo';
import { SitePhotoUploader, SitePhotoUploaderHandle } from './SitePhotoUploader';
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
  Layers,
  History,
  Database,
  ArrowUpRight,
  ArrowDownRight,
  X,
  AlertTriangle,
  Loader2
} from 'lucide-react';

export const ProgressInputView: React.FC = () => {
  const { 
    currentUser, 
    branches, 
    stores, 
    syncConfig,
    refreshLatestData,
    updateStoreProgress, 
    updateStore, 
    selectedBranchId, 
    setSelectedBranchId,
    setActiveView
  } = useApp();

  const [isPullingSheet, setIsPullingSheet] = useState(false);
  const [sheetPullNotice, setSheetPullNotice] = useState<{ type: 'ok' | 'info'; text: string } | null>(null);
  const hasAutoPulledRef = useRef(false);

  const handlePullLatestFromSheet = async (silent = false) => {
    if (isPullingSheet) return;
    setIsPullingSheet(true);
    try {
      const res = await refreshLatestData();
      if (!silent) {
        setSheetPullNotice({
          type: res.success ? 'ok' : 'info',
          text: res.success
            ? 'ดึงความคืบหน้าก่อนหน้าล่าสุดจาก Google Sheet แล้ว'
            : res.message,
        });
        setTimeout(() => setSheetPullNotice(null), 3500);
      }
    } catch {
      if (!silent) {
        setSheetPullNotice({
          type: 'info',
          text: 'ไม่สามารถดึงข้อมูลจาก Google Sheet ได้ในขณะนี้',
        });
        setTimeout(() => setSheetPullNotice(null), 3500);
      }
    } finally {
      setIsPullingSheet(false);
    }
  };

  useEffect(() => {
    if (syncConfig.isConnected && !hasAutoPulledRef.current) {
      hasAutoPulledRef.current = true;
      void handlePullLatestFromSheet(true);
    }
  }, [syncConfig.isConnected]);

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

  // Form State — Reporter is always the currently logged-in user
  const loggedInReporterName = currentUser?.name || currentUser?.username || '';
  const [reporterName, setReporterName] = useState(loggedInReporterName);
  const [reporterNameError, setReporterNameError] = useState(false);

  useEffect(() => {
    setReporterName(currentUser?.name || currentUser?.username || '');
    setReporterNameError(false);
  }, [currentUser?.name, currentUser?.username]);
  const [sitePhotoUrl, setSitePhotoUrl] = useState<string | undefined>(undefined);
  const [sitePhotoDriveFileId, setSitePhotoDriveFileId] = useState<string | undefined>(undefined);
  const [sitePhotoDriveViewLink, setSitePhotoDriveViewLink] = useState<string | undefined>(undefined);
  const [sitePhotoFileName, setSitePhotoFileName] = useState<string | undefined>(undefined);
  const [sitePhotoMimeType, setSitePhotoMimeType] = useState<string | undefined>(undefined);
  const [sitePhotos, setSitePhotos] = useState<SitePhotoItem[]>([]);
  const [photoResetSignal, setPhotoResetSignal] = useState(0);
  const [pendingPhotoCount, setPendingPhotoCount] = useState(0);
  const [isSavingWithPhotos, setIsSavingWithPhotos] = useState(false);
  const [driveUploadFeedback, setDriveUploadFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const photoUploaderRef = useRef<SitePhotoUploaderHandle | null>(null);
  const skipNextStoreSyncRef = useRef(false);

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

  // Open Partition 2-Step Modal (Step 1: Select Day/Month/Year -> Step 2: Confirm Notification)
  const todayInit = new Date();
  const [partitionModalStore, setPartitionModalStore] = useState<StoreFitting | null>(null);
  const [partitionModalStep, setPartitionModalStep] = useState<'date' | 'confirm'>('date');
  const [openDay, setOpenDay] = useState<number>(todayInit.getDate());
  const [openMonth, setOpenMonth] = useState<number>(todayInit.getMonth() + 1);
  const [openYear, setOpenYear] = useState<number>(todayInit.getFullYear());

  // Submission Modal & Add/Edit Store Modal State
  const [submissionModalData, setSubmissionModalData] = useState<SubmissionData | null>(null);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);
  const [isAddStoreModalOpen, setIsAddStoreModalOpen] = useState(false);
  const [editingStoreForModal, setEditingStoreForModal] = useState<StoreFitting | null>(null);
  const [isEditStoreModalOpen, setIsEditStoreModalOpen] = useState(false);
  const progressOverviewRef = useRef<HTMLDivElement>(null);
  const savedNoticeTimerRef = useRef<number | null>(null);
  const [justSavedNotice, setJustSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (savedNoticeTimerRef.current !== null) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
    };
  }, []);

  const focusProgressOverview = () => {
    setMobileTab('list');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.requestAnimationFrame(() => {
      progressOverviewRef.current?.focus({ preventScroll: true });
    });
  };

  const handleCloseSubmissionModal = () => {
    setIsSubmissionModalOpen(false);
    focusProgressOverview();
    if (submissionModalData?.storeName) {
      setJustSavedNotice(`บันทึกความก้าวหน้า "${submissionModalData.storeName}" เรียบร้อยแล้ว`);
      if (savedNoticeTimerRef.current !== null) {
        window.clearTimeout(savedNoticeTimerRef.current);
      }
      savedNoticeTimerRef.current = window.setTimeout(() => {
        setJustSavedNotice(null);
        savedNoticeTimerRef.current = null;
      }, 4500);
    }
  };

  // Sync state when selectedStore changes
  useEffect(() => {
    if (skipNextStoreSyncRef.current) {
      skipNextStoreSyncRef.current = false;
      return;
    }
    if (selectedStore) {
      setStoreNameEdit(selectedStore.storeName || '');
      setUnitNoEdit(selectedStore.unitNo || '');
      setZoneEdit(selectedStore.zone || '');
      setCategoryEdit(selectedStore.category || '');
      setProgress({ ...selectedStore.progress });
      setStatus(selectedStore.status);
      setGrandOpeningDate(selectedStore.grandOpeningDate);
      setContractorName(selectedStore.contractorName || '');
      setContractorPhone(selectedStore.contractorPhone || '');
      setIsPartitionOpened(!!selectedStore.isPartitionOpened);
      setPartitionOpenedAt(selectedStore.partitionOpenedAt || '');
      setPartitionOpenedBy(selectedStore.partitionOpenedBy || '');
    }
  }, [selectedStoreId, stores]);

  // Always start with an empty notes box and empty photo uploader when selecting a store
  // (do not display previous saved comments or previously uploaded photos)
  useEffect(() => {
    setNotes('');
    setSitePhotos([]);
    setPendingPhotoCount(0);
    setSitePhotoUrl(undefined);
    setSitePhotoDriveFileId(undefined);
    setSitePhotoDriveViewLink(undefined);
    setSitePhotoFileName(undefined);
    setSitePhotoMimeType(undefined);
    setDriveUploadFeedback(null);
  }, [selectedStoreId]);

  const handleProgressChange = (field: keyof WorkProgress, value: number | string) => {
    const parsed = typeof value === 'string' ? (value === '' ? 0 : parseInt(value, 10)) : Number(value);
    const clamped = Math.min(100, Math.max(0, Number.isFinite(parsed) ? parsed : 0));
    setProgress((prev) => {
      const updated = {
        ...prev,
        [field]: clamped,
      };
      // Auto-compute overall systems strictly as the numeric average of electrical, hvac, and sanitary
      if (field === 'electrical' || field === 'hvac' || field === 'sanitary') {
        const elec = Number(updated.electrical) || 0;
        const hvac = Number(updated.hvac) || 0;
        const sani = Number(updated.sanitary) || 0;
        updated.overallSystems = Math.round((elec + hvac + sani) / 3);
      }
      return updated;
    });
  };

  const THAI_MONTHS = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
  ];

  const getDaysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate();

  const formatSelectedThaiDate = (d: number, m: number, y: number) =>
    `${d} ${THAI_MONTHS[m - 1] || ''} ${y + 543}`;

  const closePartitionModal = () => {
    setPartitionModalStore(null);
    setPartitionModalStep('date');
  };

  // Trigger 2-step date + confirmation modal when opening Partition; revert immediately when closing
  const handleTogglePartitionOpened = (targetStore?: StoreFitting) => {
    const st = targetStore || selectedStore;
    if (!st) return;
    const nextVal = !st.isPartitionOpened;

    if (nextVal) {
      // Pre-fill Day / Month / Year from today (or existing date if set)
      const nowDate = new Date();
      let initD = nowDate.getDate();
      let initM = nowDate.getMonth() + 1;
      let initY = nowDate.getFullYear();

      if (st.partitionOpenedDate) {
        const parts = st.partitionOpenedDate.split('-').map((p) => parseInt(p, 10));
        if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
          initY = parts[0];
          initM = parts[1];
          initD = parts[2];
        }
      }

      setOpenYear(initY);
      setOpenMonth(initM);
      setOpenDay(Math.min(initD, getDaysInMonth(initY, initM)));
      setPartitionModalStep('date');
      setPartitionModalStore(st);
      return;
    }

    // Revert / Close Partition
    if (st.id === selectedStoreId) {
      setIsPartitionOpened(false);
      setPartitionOpenedAt('');
      setPartitionOpenedBy('');
      setStatus('under_construction');
    }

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
    setTimeout(() => {
      setPartitionNotice(null);
    }, 6000);
  };

  // Confirmed save: store chosen Day/Month/Year and set all 5 progress categories to 100%
  const handleConfirmOpenPartition = () => {
    const st = partitionModalStore;
    if (!st) return;

    const maxDay = getDaysInMonth(openYear, openMonth);
    const safeDay = Math.min(Math.max(1, openDay), maxDay);
    const dayStr = String(safeDay).padStart(2, '0');
    const monthStr = String(openMonth).padStart(2, '0');
    const isoDateStr = `${openYear}-${monthStr}-${dayStr}`;

    const nowDate = new Date();
    const isToday =
      nowDate.getFullYear() === openYear &&
      nowDate.getMonth() + 1 === openMonth &&
      nowDate.getDate() === safeDay;

    const chosenDateObj = isToday
      ? nowDate
      : new Date(openYear, openMonth - 1, safeDay, 9, 0, 0);

    const timePart = chosenDateObj.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const formattedOpenedAt = `${dayStr}/${monthStr}/${openYear + 543} ${timePart} น.`;
    const nowSubmittedAt = nowDate.toLocaleString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' น.';
    const openedByStr = loggedInReporterName || reporterName.trim() || 'เจ้าหน้าที่ OP';

    // 1. Set all 5 decoration progress categories to 100%
    const fullProgress = getFullCompletionProgress();

    // 2. Sync local form states if viewing this store
    if (st.id === selectedStoreId) {
      setProgress(fullProgress);
      setStatus('opened');
      setIsPartitionOpened(true);
      setPartitionOpenedAt(formattedOpenedAt);
      setPartitionOpenedBy(openedByStr);
    }

    // 3. Persist 100% progress, opening date, reporter, and timestamp
    updateStoreProgress(st.id, fullProgress);
    updateStore(st.id, {
      status: 'opened',
      isPartitionOpened: true,
      partitionOpenedAt: formattedOpenedAt,
      partitionOpenedTimestamp: chosenDateObj.getTime(),
      partitionOpenedDate: isoDateStr,
      partitionOpenedBy: openedByStr,
      reporterName: openedByStr,
      lastSubmittedAt: nowSubmittedAt,
      isArchivedFromDashboard: false,
    });

    closePartitionModal();
    setPartitionNotice(
      `🎉 บันทึกเปิด Partition "${st.storeName}" วันที่ ${formatSelectedThaiDate(safeDay, openMonth, openYear)} และปรับ % งานทั้งหมดเป็น 100% เรียบร้อยแล้ว!`
    );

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
      <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0 shadow-2xs">
        {steps.map((step) => {
          const isActive = currentValue === step;
          return (
            <button
              key={step}
              type="button"
              onClick={() => handleProgressChange(field, step)}
              className={`h-6 sm:h-6.5 px-1.5 sm:px-2 rounded-md text-[10px] sm:text-[11px] font-bold font-mono transition-all flex items-center justify-center touch-manipulation leading-none ${
                isActive
                  ? `${activeBadgeClass} shadow-xs font-black scale-[1.02]`
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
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
    const elec = Number(progress.electrical) || 0;
    const hvac = Number(progress.hvac) || 0;
    const sani = Number(progress.sanitary) || 0;
    const avg = Math.round((elec + hvac + sani) / 3);
    handleProgressChange('overallSystems', avg);
  };

  // Save changes (uploads any staged photos to Google Drive together with saving progress)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore || isSavingWithPhotos) return;

    const finalReporterName = (loggedInReporterName || reporterName).trim();

    if (!finalReporterName) {
      setReporterNameError(true);
      const el = document.getElementById('reporterNameInput');
      if (el) el.focus();
      return;
    }

    setReporterNameError(false);

    const hasPendingUpload = (photoUploaderRef.current?.getPendingCount() || 0) > 0;
    let resolvedPhotosList = sitePhotos;
    setDriveUploadFeedback(null);

    if (hasPendingUpload && photoUploaderRef.current) {
      setIsSavingWithPhotos(true);
      try {
        const result = await photoUploaderRef.current.uploadPendingPhotosDetailed();
        resolvedPhotosList = result.photos;

        if (result.errorMessage || result.driveUploadedCount < result.totalAttempted) {
          setDriveUploadFeedback({
            type: result.needsGoogleAuth ? 'warning' : 'error',
            message:
              result.errorMessage ||
              `อัปโหลดรูปเข้า Google Drive ได้ ${result.driveUploadedCount}/${result.totalAttempted} รูป (กรุณาตรวจสอบการเชื่อมต่อ Google แล้วลองใหม่)`,
          });
        } else if (result.driveUploadedCount > 0) {
          setDriveUploadFeedback({
            type: result.usedFallbackFolder ? 'warning' : 'success',
            message: result.usedFallbackFolder
              ? `อัปโหลดรูปเข้า Google Drive สำเร็จ ${result.driveUploadedCount} รูป แต่บัญชีนี้ไม่มีสิทธิ์เข้าถึงโฟลเดอร์ SitePhotos ที่ระบุ จึงจัดเก็บในโฟลเดอร์สำรอง ${result.folderPath || ''}`
              : `อัปโหลดรูปเข้า Google Drive สำเร็จ ${result.driveUploadedCount} รูป (${result.folderPath || 'CPN Fit Out Tracker - Files / SitePhotos'})`,
          });
        }
      } catch (err: any) {
        console.error('Upload pending photos on save error:', err);
        setDriveUploadFeedback({
          type: 'error',
          message: err?.message || 'อัปโหลดรูปภาพไปยัง Google Drive ไม่สำเร็จ',
        });
      } finally {
        setIsSavingWithPhotos(false);
      }
    }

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

    const trimmedNotes = notes.trim();
    const newlyUploadedPhotos = resolvedPhotosList.slice(0, 6);
    const existingStorePhotos = selectedStore.sitePhotos || [];
    const mergedPhotos =
      newlyUploadedPhotos.length > 0
        ? [...newlyUploadedPhotos, ...existingStorePhotos].slice(0, 6)
        : existingStorePhotos;
    const primaryNewPhoto = newlyUploadedPhotos[0];
    const hasNewAttachedPhotos = newlyUploadedPhotos.length > 0 || Boolean(sitePhotoUrl);

    const elecNum = Math.min(100, Math.max(0, Number(progress.electrical) || 0));
    const hvacNum = Math.min(100, Math.max(0, Number(progress.hvac) || 0));
    const saniNum = Math.min(100, Math.max(0, Number(progress.sanitary) || 0));
    const computedOverallSystems = Math.round((elecNum + hvacNum + saniNum) / 3);
    const finalProgress: WorkProgress = {
      ...progress,
      electrical: elecNum,
      hvac: hvacNum,
      sanitary: saniNum,
      overallSystems: computedOverallSystems,
    };

    skipNextStoreSyncRef.current = true;
    updateStoreProgress(selectedStore.id, finalProgress);
    updateStore(selectedStore.id, {
      storeName: finalStoreName,
      unitNo: finalUnitNo,
      zone: finalZone,
      category: finalCategory,
      status,
      grandOpeningDate,
      ...(trimmedNotes.length > 0 ? { notes: trimmedNotes } : {}),
      contractorName,
      contractorPhone,
      reporterName: finalReporterName,
      ...(hasNewAttachedPhotos
        ? {
            sitePhotoUrl: primaryNewPhoto?.url || sitePhotoUrl,
            sitePhotoDriveFileId: primaryNewPhoto?.driveFileId || sitePhotoDriveFileId,
            sitePhotoDriveViewLink: primaryNewPhoto?.driveViewLink || sitePhotoDriveViewLink,
            sitePhotoFileName: primaryNewPhoto?.fileName || sitePhotoFileName,
            sitePhotoMimeType: primaryNewPhoto?.mimeType || sitePhotoMimeType,
            sitePhotos: mergedPhotos,
          }
        : {}),
      lastSubmittedAt: nowFormatted,
      isPartitionOpened,
      partitionOpenedAt: isPartitionOpened ? (partitionOpenedAt || nowFormatted) : undefined,
      partitionOpenedBy: isPartitionOpened ? (partitionOpenedBy || finalReporterName) : undefined,
    });

    setSubmissionModalData({
      submittedAt: nowFormatted,
      reporterName: finalReporterName,
      storeName: finalStoreName,
      unitNo: finalUnitNo,
      branchCode: activeBranchId,
      branchNameTh: currentBranchObj?.nameTh,
      grandOpeningDate,
      electricalProgress: progress.electrical,
      hvacProgress: progress.hvac,
      sanitaryProgress: progress.sanitary,
      overallSystemsProgress: computedOverallSystems,
      architecturalProgress: progress.architectural,
      sitePhotoUrl: primaryNewPhoto?.url || sitePhotoUrl,
    });

    // Clear site notes & photo attachment fields after saving so the form is reset and ready
    setNotes('');
    setSitePhotos([]);
    setPendingPhotoCount(0);
    setSitePhotoUrl(undefined);
    setSitePhotoDriveFileId(undefined);
    setSitePhotoDriveViewLink(undefined);
    setSitePhotoFileName(undefined);
    setSitePhotoMimeType(undefined);
    setPhotoResetSignal((prev) => prev + 1);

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

  // Saved baseline average from Google Sheet / prior record for currently selected store
  const getAverageProgress = (p: WorkProgress) =>
    Math.round((p.electrical + p.hvac + p.sanitary + p.overallSystems + p.architectural) / 5);

  const selectedSavedProgress: WorkProgress = selectedStore?.progress || {
    electrical: 0,
    hvac: 0,
    sanitary: 0,
    overallSystems: 0,
    architectural: 0,
  };
  const selectedSavedAverage = getAverageProgress(selectedSavedProgress);
  const selectedPrevRecord = selectedStore?.previousProgress;
  const selectedPrevAverage = selectedPrevRecord ? getAverageProgress(selectedPrevRecord) : null;

  const progressCategories: Array<{
    key: keyof WorkProgress;
    shortLabel: string;
    label: string;
    colorText: string;
    colorBg: string;
    colorBorder: string;
  }> = [
    { key: 'electrical', shortLabel: 'ไฟฟ้า', label: 'ไฟฟ้า', colorText: 'text-amber-800', colorBg: 'bg-amber-50', colorBorder: 'border-amber-200' },
    { key: 'hvac', shortLabel: 'แอร์', label: 'ปรับอากาศ', colorText: 'text-cyan-800', colorBg: 'bg-cyan-50', colorBorder: 'border-cyan-200' },
    { key: 'sanitary', shortLabel: 'สุขาฯ', label: 'สุขาภิบาล', colorText: 'text-teal-800', colorBg: 'bg-teal-50', colorBorder: 'border-teal-200' },
    { key: 'overallSystems', shortLabel: 'ระบบ', label: 'รวมระบบ', colorText: 'text-indigo-800', colorBg: 'bg-indigo-50', colorBorder: 'border-indigo-200' },
    { key: 'architectural', shortLabel: 'อาคาร', label: 'สถาปัตย์', colorText: 'text-rose-800', colorBg: 'bg-rose-50', colorBorder: 'border-rose-200' },
  ];

  // Compact inline badge showing the latest saved % (from user's last Save) and live delta while editing
  const renderBaselineTag = (field: keyof WorkProgress) => {
    const savedVal = selectedSavedProgress[field] ?? 0;
    const editedVal = progress[field] ?? 0;
    const diff = editedVal - savedVal;
    const earlierVal = selectedPrevRecord?.[field];
    const hasSavedTimestamp = Boolean(selectedStore?.lastSubmittedAt);
    const savedAtLabel = selectedStore?.lastSubmittedAt || selectedStore?.updatedAt;
    const tooltipParts = [
      `บันทึกล่าสุด: ${savedVal}%`,
      savedAtLabel ? `เมื่อ ${savedAtLabel}` : '',
      earlierVal !== undefined && earlierVal !== savedVal ? `ก่อนหน้านี้: ${earlierVal}%` : '',
      syncConfig.isConnected ? 'แหล่งข้อมูล: Google Sheet' : 'แหล่งข้อมูล: ในเครื่อง',
    ].filter(Boolean);

    return (
      <div className="flex items-center flex-wrap gap-1 mt-0.5">
        <span
          className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold rounded px-1.5 py-0.5 leading-none font-mono border ${
            hasSavedTimestamp
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
          title={tooltipParts.join(' • ')}
        >
          {hasSavedTimestamp ? (
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
          ) : (
            <History className="w-2.5 h-2.5 text-slate-500 shrink-0" />
          )}
          <span>บันทึกล่าสุด: {savedVal}%</span>
        </span>
        {earlierVal !== undefined && earlierVal !== savedVal && (
          <span
            className="inline-flex items-center text-[9px] font-medium text-slate-500 font-mono leading-none"
            title={`ครั้งก่อนบันทึก ${savedVal}% เคยอยู่ที่ ${earlierVal}%`}
          >
            (ก่อนหน้า {earlierVal}%)
          </span>
        )}
        {diff !== 0 && (
          <span
            className={`inline-flex items-center gap-0.5 text-[9.5px] font-black font-mono px-1 py-0.5 rounded leading-none ${
              diff > 0
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {diff > 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
            {diff > 0 ? `+${diff}%` : `${diff}%`}
          </span>
        )}
      </div>
    );
  };

  // Status badge styling helper (clean light theme for high readability)
  const getStatusBadge = (st: StoreStatus) => {
    switch (st) {
      case 'opened':
        return { label: 'เปิดแล้ว', full: 'เปิดบริการแล้ว', bg: 'bg-emerald-50 text-emerald-800 border border-emerald-200', dot: '#10b981' };
      case 'ready_for_opening':
        return { label: 'พร้อมเปิด', full: 'พร้อมเปิดบริการ', bg: 'bg-teal-50 text-teal-800 border border-teal-200', dot: '#14b8a6' };
      case 'delayed':
        return { label: 'ล่าช้า', full: 'ล่าช้ากว่าแผน', bg: 'bg-rose-50 text-rose-800 border border-rose-200', dot: '#f43f5e' };
      case 'drawing_review':
        return { label: 'ตรวจแบบ', full: 'ตรวจและอนุมัติแบบ', bg: 'bg-sky-50 text-sky-800 border border-sky-200', dot: '#0284c7' };
      default:
        return { label: 'กำลังตกแต่ง', full: 'กำลังตกแต่ง', bg: 'bg-amber-50 text-amber-800 border border-amber-200', dot: '#d97706' };
    }
  };

  // Render Add / Edit Store as a clean, minimal full page (not a popup)
  if (isAddStoreModalOpen) {
    return (
      <StoreModal
        variant="page"
        isOpen={isAddStoreModalOpen}
        onClose={() => setIsAddStoreModalOpen(false)}
        branchId={activeBranchId}
      />
    );
  }

  if (isEditStoreModalOpen && editingStoreForModal) {
    return (
      <StoreModal
        variant="page"
        isOpen={isEditStoreModalOpen}
        onClose={() => {
          setIsEditStoreModalOpen(false);
          setEditingStoreForModal(null);
        }}
        branchId={editingStoreForModal.branchId || activeBranchId}
        initialStore={editingStoreForModal}
      />
    );
  }

  return (
    <div className="space-y-4 pb-12">
      {/* Submission Success Confirmation Modal */}
      <SubmissionSuccessModal
        isOpen={isSubmissionModalOpen}
        onClose={handleCloseSubmissionModal}
        data={submissionModalData}
        autoCloseSeconds={3}
        autoCloseLabel="กลับไปหน้า Progress"
      />

      {/* Top Compact Control Bar: Branch Selector + Quick Actions (Dark Slate Bar for Clear Hierarchy) */}
      <div
        ref={progressOverviewRef}
        tabIndex={-1}
        aria-label="ภาพรวมความคืบหน้าหน้าเพจ Progress"
        className="scroll-mt-24 outline-none focus:ring-2 focus:ring-amber-400/70 bg-slate-800 border border-slate-700 rounded-2xl p-3 sm:px-4 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3 text-white transition"
      >
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-slate-200 whitespace-nowrap">สาขา:</span>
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
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 shadow-xs border border-amber-300 font-black'
                        : 'bg-slate-700/80 hover:bg-slate-700 text-slate-100 border border-slate-600'
                    }`}
                  >
                    <BranchLogo branchCode={b.code} size="xs" variant="badge" />
                    <span>{b.code}</span>
                    <span className="text-[10px] opacity-80">({count})</span>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-1 rounded-xl text-xs font-bold bg-sky-500/20 text-sky-100 border border-sky-400/40 flex items-center space-x-1.5">
                <BranchLogo branchCode={currentBranchObj?.code || 'CMA'} size="xs" variant="badge" />
                <span>{currentBranchObj?.code} - {currentBranchObj?.nameTh}</span>
                <span className="text-[10px] text-sky-200 font-semibold">({branchStores.length} ร้านค้า)</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 self-end md:self-auto">
          <div className="text-xs text-slate-300 font-medium hidden lg:flex items-center space-x-1.5 mr-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>สาขา <strong className="text-white">{currentBranchObj?.nameTh}</strong> ({branchStores.length} ร้านค้า)</span>
          </div>

          <button
            type="button"
            onClick={() => setIsAddStoreModalOpen(true)}
            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มร้านค้า</span>
          </button>
        </div>
      </div>

      {justSavedNotice && (
        <div
          role="status"
          className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold shadow-xs flex items-center justify-between gap-2 animate-fade-in"
        >
          <div className="flex items-center space-x-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">{justSavedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setJustSavedNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 p-0.5 rounded transition cursor-pointer"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Tab Switcher (Visible on Mobile screens only) */}
      <div className="lg:hidden flex items-center p-1 bg-slate-900 rounded-2xl border border-slate-800 shadow-inner">
        <button
          type="button"
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 ${
            mobileTab === 'list'
              ? 'bg-amber-400 text-slate-950 shadow-sm font-black'
              : 'text-slate-300 hover:text-white'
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
              ? 'bg-amber-400 text-slate-950 shadow-sm font-black'
              : 'text-slate-300 hover:text-white'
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
        <div className={`bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex-col space-y-3 text-slate-900 ${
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

            <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>{branchStores.length} ร้านค้า</span>
            </div>
          </div>

          {/* Google Sheet Previous Progress Sync Strip (Applies to all 6 branches) */}
          <div className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-[10.5px] ${
            syncConfig.isConnected
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <div className="flex items-center space-x-1.5 min-w-0">
              <Database className={`w-3.5 h-3.5 shrink-0 ${syncConfig.isConnected ? 'text-emerald-600' : 'text-slate-500'}`} />
              <span className="font-bold truncate">
                {syncConfig.isConnected
                  ? `ดึง % ก่อนหน้าจาก Google Sheet${syncConfig.lastSyncedAt ? ` (${syncConfig.lastSyncedAt})` : ''}`
                  : 'แสดง % บันทึกก่อนหน้าจากข้อมูลในเครื่อง'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handlePullLatestFromSheet(false)}
              disabled={isPullingSheet}
              className={`px-2 py-0.5 rounded-lg font-bold flex items-center space-x-1 shrink-0 border transition cursor-pointer disabled:opacity-50 ${
                syncConfig.isConnected
                  ? 'bg-white hover:bg-emerald-100/70 text-emerald-800 border-emerald-300'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
              }`}
              title="ดึงข้อมูลความคืบหน้าก่อนหน้าล่าสุดจาก Google Sheet"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${isPullingSheet ? 'animate-spin' : ''}`} />
              <span>ดึงล่าสุด</span>
            </button>
          </div>

          {sheetPullNotice && (
            <div className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border animate-fade-in ${
              sheetPullNotice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {sheetPullNotice.text}
            </div>
          )}

          {/* Store List Header & Search */}
          <div className="space-y-2">
            <div className="flex items-center justify-between pb-1.5">
              <div className="flex items-center space-x-1.5">
                <StoreIcon className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs sm:text-sm font-black text-slate-900">
                  รายชื่อร้านค้า ({filteredBranchStores.length}/{branchStores.length})
                </h3>
              </div>
              
              <button
                type="button"
                onClick={() => setIsAddStoreModalOpen(true)}
                className="px-2.5 py-1 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-lg text-[11px] font-black flex items-center space-x-1 shadow-xs transition cursor-pointer"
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
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-[10px] text-slate-400 hover:text-slate-700 font-bold"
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
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition border cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs font-black'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/70'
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
              <div className="p-6 text-center text-slate-500 space-y-1 bg-slate-50 rounded-xl border border-slate-200">
                <AlertCircle className="w-6 h-6 mx-auto text-amber-500" />
                <p className="text-xs font-bold text-slate-800">ไม่พบร้านค้าที่ตรงกับเงื่อนไข</p>
                <p className="text-[11px] text-slate-500">ลองเปลี่ยนคำค้นหา หรือกดล้างตัวกรอง</p>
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
                        ? 'bg-emerald-50/75 text-slate-900 border-emerald-400 shadow-sm ring-2 ring-emerald-200/70'
                        : 'bg-white hover:bg-slate-50/90 text-slate-900 border-slate-200 hover:border-sky-300 shadow-2xs'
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
                          <h4
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-sm sm:text-[15px] font-black tracking-tight leading-snug max-w-full min-w-0 shadow-2xs transition-colors ${
                              isSelected
                                ? 'bg-emerald-100/90 text-emerald-950 border-emerald-400'
                                : 'bg-sky-50 text-slate-900 border-sky-200'
                            }`}
                          >
                            <StoreIcon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-emerald-700' : 'text-sky-700'
                              }`}
                            />
                            <span className="truncate max-w-[160px] sm:max-w-[230px]">
                              {s.storeName}
                            </span>
                          </h4>

                          {/* Quick Edit Button - Located right beside store name */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingStoreForModal(s);
                              setIsEditStoreModalOpen(true);
                            }}
                            className={`h-5 px-1.5 rounded transition inline-flex items-center space-x-0.5 text-[9px] font-bold border shrink-0 cursor-pointer ${
                              isSelected
                                ? 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                            title="แก้ไขข้อมูลร้านค้านี้"
                          >
                            <Edit3 className="w-2.5 h-2.5" />
                            <span>แก้ไข</span>
                          </button>
                        </div>
                        <p className="text-[10px] mt-0.5 truncate text-slate-600">
                          Unit {s.unitNo || '-'} • ชั้น {storeFloor} • {s.category || 'ทั่วไป'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end shrink-0 min-w-[44px]">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold leading-none ${statusBadge.bg}`}>
                          {statusBadge.label}
                        </span>
                        <span
                          className={`text-xs font-black font-mono mt-0.5 leading-none ${isSelected ? 'text-emerald-700' : 'text-slate-900'}`}
                          title={`ความคืบหน้าเฉลี่ยล่าสุดที่บันทึก: ${avg}%`}
                        >
                          {avg}%
                        </span>
                      </div>
                    </div>

                    {/* Partition Status Badge & Quick Action */}
                    <div className={`flex items-center justify-between pt-1.5 border-t ${isSelected ? 'border-emerald-200' : 'border-slate-100'}`}>
                      <div className="flex items-center space-x-1 min-w-0">
                        {s.isPartitionOpened ? (
                          <>
                            {getStorePartitionStatus(s).isDay1 ? (
                              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <DoorOpen className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="truncate">เปิดแล้ว (วันที่ 1)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                                <DoorOpen className="w-3 h-3 text-teal-600 shrink-0" />
                                <span className="truncate">เปิดแล้ว (ในเมนู)</span>
                              </span>
                            )}
                          </>
                        ) : (
                          <span className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-semibold border ${
                            isSelected
                              ? 'bg-white text-slate-600 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            <Lock className="w-2.5 h-2.5 text-slate-500 shrink-0" />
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
                        className={`text-[9.5px] font-bold px-2 py-0.5 rounded-md transition flex items-center space-x-1 border cursor-pointer ${
                          s.isPartitionOpened
                            ? isSelected
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-700/20'
                              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200'
                            : isSelected
                            ? 'bg-white text-emerald-800 hover:bg-emerald-100 border-emerald-300'
                            : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border-sky-200'
                        }`}
                        title={s.isPartitionOpened ? 'คลิกเพื่อเปลี่ยนเป็นปิด Partition' : 'คลิกเพื่อบันทึกร้านค้าเปิด Partition เรียบร้อยและตั้งค่างาน 100%'}
                      >
                        <DoorOpen className="w-3 h-3" />
                        <span>{s.isPartitionOpened ? '✓ 100% เปิดแล้ว' : 'เปิด Partition'}</span>
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-200/80 border border-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${
                            avg >= 100 
                              ? 'bg-emerald-500' 
                              : avg >= 60 
                              ? 'bg-amber-500' 
                              : 'bg-sky-500'
                          }`}
                          style={{ width: `${avg}%` }}
                        />
                      </div>

                      {/* 5 Discipline Mini Badges with current % and previous saved % */}
                      <div className="grid grid-cols-5 gap-1 pt-1">
                        {([
                          {
                            key: 'electrical' as const,
                            label: 'ไฟฟ้า',
                            Icon: Zap,
                            iconColor: 'text-amber-600',
                            selectedCls: 'bg-white border-amber-200 text-amber-900',
                            normalCls: 'bg-amber-50/70 border-amber-200 text-amber-900',
                          },
                          {
                            key: 'hvac' as const,
                            label: 'ปรับอากาศ (HVAC)',
                            Icon: Wind,
                            iconColor: 'text-cyan-600',
                            selectedCls: 'bg-white border-cyan-200 text-cyan-900',
                            normalCls: 'bg-cyan-50/70 border-cyan-200 text-cyan-900',
                          },
                          {
                            key: 'sanitary' as const,
                            label: 'สุขาภิบาล',
                            Icon: Droplet,
                            iconColor: 'text-teal-600',
                            selectedCls: 'bg-white border-teal-200 text-teal-900',
                            normalCls: 'bg-teal-50/70 border-teal-200 text-teal-900',
                          },
                          {
                            key: 'overallSystems' as const,
                            label: 'งานระบบรวม',
                            Icon: Cpu,
                            iconColor: 'text-indigo-600',
                            selectedCls: 'bg-white border-indigo-200 text-indigo-900',
                            normalCls: 'bg-indigo-50/70 border-indigo-200 text-indigo-900',
                          },
                          {
                            key: 'architectural' as const,
                            label: 'งานอาคาร/สถาปัตย์',
                            Icon: Building2,
                            iconColor: 'text-rose-600',
                            selectedCls: 'bg-white border-rose-200 text-rose-900',
                            normalCls: 'bg-rose-50/70 border-rose-200 text-rose-900',
                          },
                        ]).map(({ key, label, Icon, iconColor, selectedCls, normalCls }) => {
                          const currVal = s.progress[key] ?? 0;
                          const prevVal = s.previousProgress?.[key];
                          const delta = prevVal !== undefined ? currVal - prevVal : 0;
                          return (
                            <div
                              key={key}
                              className={`flex flex-col items-center justify-center py-1 px-0.5 rounded-lg border font-mono transition-all ${
                                isSelected ? selectedCls : normalCls
                              }`}
                              title={
                                prevVal !== undefined
                                  ? `${label}: ล่าสุด ${currVal}% (ก่อนหน้า ${prevVal}%${delta !== 0 ? `, ${delta > 0 ? '+' : ''}${delta}%` : ''})`
                                  : `${label}: บันทึกล่าสุด ${currVal}%${syncConfig.isConnected ? ' (Google Sheet)' : ''}`
                              }
                            >
                              <div className="flex items-center justify-center space-x-0.5 text-[11px] font-black leading-none">
                                <Icon className={`w-3 h-3 ${iconColor} shrink-0`} />
                                <span>{currVal}%</span>
                              </div>
                                <span
                                  className="text-[8.5px] font-bold leading-none mt-0.5 whitespace-nowrap text-slate-600"
                                >
                                  {prevVal !== undefined && delta !== 0 ? (
                                    <>
                                      ก่อน {prevVal}%
                                      <span className={delta > 0 ? ' text-emerald-700' : ' text-rose-700'}>
                                        {delta > 0 ? ` +${delta}` : ` ${delta}`}
                                      </span>
                                    </>
                                  ) : (
                                    <span className={s.lastSubmittedAt ? 'text-emerald-700' : 'opacity-75'}>
                                      ล่าสุด
                                    </span>
                                  )}
                                </span>
                              </div>
                            );
                          })}
                      </div>

                      {/* Latest Saved Progress Summary, Timestamp & Reporter */}
                      <div className="pt-1 space-y-0.5 text-[9.5px] text-slate-600">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 min-w-0 truncate">
                            {s.lastSubmittedAt ? (
                              <CheckCircle2 className="w-2.5 h-2.5 shrink-0 text-emerald-600" />
                            ) : (
                              <History className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                            )}
                            <span className="truncate font-mono">
                              ล่าสุดเฉลี่ย{' '}
                              <strong className={isSelected ? 'text-emerald-800' : 'text-slate-900'}>
                                {avg}%
                              </strong>
                              {s.previousProgress && getAverageProgress(s.previousProgress) !== avg && (
                                <span className="text-slate-500">
                                  {' '}(ก่อนหน้า {getAverageProgress(s.previousProgress)}%)
                                </span>
                              )}
                            </span>
                          </span>
                          <span className={`px-1.5 py-0.5 rounded font-bold shrink-0 text-[8.5px] border ${
                            syncConfig.isConnected
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {syncConfig.isConnected ? 'Google Sheet' : 'ในเครื่อง'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[9px] text-slate-600">
                          <span className="truncate" title={`ผู้บันทึกล่าสุด: ${s.reporterName || '-'}`}>
                            โดย: <strong className="text-slate-900">{s.reporterName || '-'}</strong>
                          </span>
                          <span className="font-mono shrink-0" title="วันเวลาที่บันทึกล่าสุด">
                            {s.lastSubmittedAt || s.updatedAt || '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Previous User Site Notes at bottom of Store Card (Important Red Callout) */}
                    {s.notes?.trim() && (
                      <div className="rounded-xl border-2 border-rose-400 bg-rose-50/95 p-2 space-y-1 shadow-2xs">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <div className="flex items-center gap-1 min-w-0">
                            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                            <span className="text-[10px] font-black text-rose-800 leading-tight">
                              หมายเหตุจากผู้บันทึกก่อนหน้า <span className="text-rose-600">*</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[8px] font-black leading-none shrink-0">
                              สำคัญ
                            </span>
                          </div>
                          {(s.reporterName || s.lastSubmittedAt || s.updatedAt) && (
                            <span className="text-[8.5px] font-semibold text-rose-700 font-mono truncate">
                              {s.reporterName ? `โดย ${s.reporterName}` : ''}
                              {s.reporterName && (s.lastSubmittedAt || s.updatedAt) ? ' • ' : ''}
                              {s.lastSubmittedAt || s.updatedAt || ''}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-rose-950 bg-white border border-rose-200 rounded-lg px-2 py-1 whitespace-pre-wrap break-words leading-snug">
                          {s.notes.trim()}
                        </p>
                      </div>
                    )}

                    {/* Right active indicator chevron */}
                    {isSelected && (
                      <div className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm hidden lg:flex">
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
        <div className={`bg-white border border-slate-200 rounded-2xl p-3 sm:p-3.5 shadow-sm text-slate-900 space-y-2.5 ${
          mobileTab === 'form' ? 'block' : 'hidden lg:block'
        }`}>
          
          {/* Mobile Return to List Button (Visible on Mobile only) */}
          <div className="lg:hidden flex items-center justify-between pb-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setMobileTab('list')}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 shadow-2xs transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-600" />
              <span>← กลับไปรายการร้านค้า</span>
            </button>
            <span className="text-[11px] text-slate-500 font-medium">
              ร้านที่ {currentIndex + 1} / {branchStores.length}
            </span>
          </div>
          
          {selectedStore ? (
            <form onSubmit={handleSave} className="space-y-2.5">
              
              {/* Active Store Banner & Quick Store Navigator (Row 1) */}
              <div className="bg-gradient-to-r from-sky-50 via-white to-emerald-50 text-slate-900 rounded-xl p-2.5 sm:p-3 border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-2.5 overflow-hidden">
                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                  {/* Floor Badge */}
                  <div className="min-w-[44px] px-1.5 py-1 rounded-lg bg-amber-400 text-slate-950 flex flex-col items-center justify-center font-black shadow-2xs shrink-0 border border-amber-500/60 text-center">
                    <span className="text-[8.5px] uppercase font-black text-slate-800 tracking-wider leading-none">ชั้น</span>
                    <span className="text-xs sm:text-sm font-black text-slate-950 leading-tight">
                      {getFloorDisplay(selectedStore)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                      <h3 className="font-black text-xs sm:text-sm text-slate-900 truncate max-w-[180px] sm:max-w-none">
                        {storeNameEdit || selectedStore.storeName}
                      </h3>
                      <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-mono font-bold border border-sky-200 shrink-0">
                        {unitNoEdit || selectedStore.unitNo || 'ไม่ระบุห้อง'}
                      </span>
                      
                      {/* Edit button placed right beside store name */}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStoreForModal(selectedStore);
                          setIsEditStoreModalOpen(true);
                        }}
                        className="h-5.5 px-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-[10px] transition inline-flex items-center space-x-1 shadow-2xs shrink-0 border border-amber-500/60 active:scale-95 whitespace-nowrap cursor-pointer"
                        title="แก้ไขข้อมูลร้านค้านี้"
                      >
                        <Edit3 className="w-2.5 h-2.5 text-slate-950" />
                        <span>แก้ไข</span>
                      </button>
                    </div>
                    <p className="text-[10.5px] text-slate-600 truncate mt-0.5">
                      ชั้น {getFloorDisplay(selectedStore)} • โซน {zoneEdit || selectedStore.zone || '-'} • {categoryEdit || selectedStore.category || '-'} • เปิด: <strong className="text-slate-900">{grandOpeningDate || selectedStore.grandOpeningDate || '-'}</strong>
                    </p>
                  </div>
                </div>

                {/* Overall Score Badge + Store Cycler */}
                <div className="flex items-center space-x-1.5 shrink-0 flex-wrap gap-y-1.5 justify-end">
                  <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-2xs">
                    <div className="text-right">
                      <span className="text-[8.5px] text-slate-500 font-bold uppercase block leading-none">เฉลี่ยรวม</span>
                      <span className="text-xs sm:text-sm font-black font-mono text-emerald-700 leading-none">
                        {storeAverage}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-0.5 bg-white p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={handlePrevStore}
                      disabled={currentIndex <= 0}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 transition cursor-pointer"
                      title="ร้านก่อนหน้า"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span className="text-[9.5px] text-slate-700 font-mono font-bold px-1 whitespace-nowrap">
                      {currentIndex + 1}/{branchStores.length}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextStore}
                      disabled={currentIndex >= branchStores.length - 1}
                      className="p-1 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:pointer-events-none text-slate-700 transition cursor-pointer"
                      title="ร้านถัดไป"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* DEDICATED STORE BASIC INFO EDIT SECTION (Row 2) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 sm:p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <div className="w-5 h-5 rounded-md bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center font-bold">
                      <StoreIcon className="w-3 h-3" />
                    </div>
                    <span className="text-[11px] font-black text-slate-900">
                      ข้อมูลร้านค้า (ชื่อร้านค้า, โซน, ประเภท, Unit)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingStoreForModal(selectedStore);
                      setIsEditStoreModalOpen(true);
                    }}
                    className="text-[10px] font-bold text-sky-700 hover:text-sky-900 flex items-center space-x-1 hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-2.5 h-2.5 text-amber-600" />
                    <span>เปิดฟอร์มแก้ไขละเอียด</span>
                  </button>
                </div>

                {/* 4 Editable Inputs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {/* 1. ชื่อร้านค้า */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5 truncate">
                      ชื่อร้านค้า (Store Name) *
                    </label>
                    <input
                      type="text"
                      required
                      value={storeNameEdit}
                      onChange={(e) => setStoreNameEdit(e.target.value)}
                      placeholder="เช่น Starbucks"
                      className="w-full bg-white border border-slate-300 focus:border-amber-500 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-amber-400 focus:outline-none h-7.5"
                    />
                  </div>

                  {/* 2. เลขที่ห้อง Unit */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5 truncate">
                      เลขที่ห้อง (Unit No.)
                    </label>
                    <input
                      type="text"
                      value={unitNoEdit}
                      onChange={(e) => setUnitNoEdit(e.target.value)}
                      placeholder="เช่น 101-102"
                      className="w-full bg-white border border-slate-300 focus:border-sky-500 rounded-lg px-2 py-1 text-[11px] font-mono font-bold text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-sky-400 focus:outline-none h-7.5"
                    />
                  </div>

                  {/* 3. โซน / ชั้น */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5 truncate">
                      ชั้น / โซน (Zone)
                    </label>
                    <input
                      type="text"
                      list="zone-edit-suggestions"
                      value={zoneEdit}
                      onChange={(e) => setZoneEdit(e.target.value)}
                      placeholder="เช่น ชั้น 1, Fashion"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-2 py-1 text-[11px] text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none h-7.5"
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
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5 truncate">
                      ประเภท (Category)
                    </label>
                    <input
                      type="text"
                      list="category-edit-suggestions"
                      value={categoryEdit}
                      onChange={(e) => setCategoryEdit(e.target.value)}
                      placeholder="เช่น F&B, Fashion"
                      className="w-full bg-white border border-slate-300 focus:border-indigo-500 rounded-lg px-2 py-1 text-[11px] text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-indigo-400 focus:outline-none h-7.5"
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
                <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-semibold shadow-xs flex items-start justify-between gap-2 animate-fade-in">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{partitionNotice}</span>
                  </div>
                  <button 
                    onClick={() => setPartitionNotice(null)}
                    className="text-emerald-700 hover:text-emerald-950 text-xs font-bold px-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* DEDICATED PARTITION ACTION CARD (Row 3 - Clear, High Legibility Design) */}
              <div 
                id="partition-action-card"
                className={`rounded-2xl border-2 transition-all p-3.5 sm:p-4 shadow-2xs ${
                  isPartitionOpened
                    ? 'bg-emerald-50/70 border-emerald-400 text-slate-900'
                    : 'bg-amber-50/60 border-amber-300 text-slate-900'
                }`}
              >
                {/* Header & Status */}
                <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b ${
                  isPartitionOpened ? 'border-emerald-200' : 'border-amber-200'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold border shadow-2xs ${
                      isPartitionOpened
                        ? 'bg-emerald-500 text-white border-emerald-600/20'
                        : 'bg-amber-400 text-slate-950 border-amber-500/40'
                    }`}>
                      {isPartitionOpened ? <DoorOpen className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                          {isPartitionOpened ? 'ร้านค้าเปิด Partition เรียบร้อยแล้ว' : 'สถานะหน้างาน: ปิด Partition (กั้นผนังชั่วคราว)'}
                        </span>
                        
                        {isPartitionOpened ? (
                          <>
                            {selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                🟢 แสดงบน Dashboard (วันที่ 1/1)
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-300">
                                🏪 ย้ายเข้าเมนูร้านค้าเปิดแล้ว
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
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
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 shadow-xs transition transform active:scale-95 cursor-pointer ${
                        isPartitionOpened
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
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
                    <div className="bg-white border border-emerald-200 rounded-xl p-2.5 flex flex-col justify-center">
                      <span className="text-[10.5px] font-bold text-slate-500 block mb-0.5">📅 วันที่ & เวลาเปิด Partition:</span>
                      <span className="text-xs font-black text-emerald-800 font-mono">
                        {partitionOpenedAt || 'ระบุแล้ว'}
                      </span>
                    </div>

                    <div className="bg-white border border-emerald-200 rounded-xl p-2.5 flex flex-col justify-center">
                      <span className="text-[10.5px] font-bold text-slate-500 block mb-0.5">👤 ผู้บันทึก / รับแจ้ง:</span>
                      <span className="text-xs font-black text-slate-900 truncate">
                        {partitionOpenedBy || reporterName || 'เจ้าหน้าที่ OP'}
                      </span>
                    </div>

                    <div className="bg-white border border-emerald-200 rounded-xl p-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-slate-500 block">⏱️ ทดสอบการแสดงผล:</span>
                        <span className="text-[11px] font-black text-emerald-800 truncate block">
                          {selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? 'แสดงบนบอร์ด (วันที่ 1)' : 'ในเมนูร้านค้าเปิดแล้ว'}
                        </span>
                      </div>

                      <button
                        id="btn-simulate-day"
                        type="button"
                        onClick={() => handleSimulateDayToggle()}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 flex items-center space-x-1 shrink-0 transition cursor-pointer"
                        title="คลิกเพื่อสลับจำลองแสดงผล วันที่ 1 หรือ วันถัดไป"
                      >
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>{selectedStore && getStorePartitionStatus(selectedStore).isDay1 ? 'จำลองวันถัดไป' : 'จำลองวันแรก'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 5 COMPACT PROGRESS INPUT TOPICS (Row 4 - With Previous Progress From Google Sheet) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-[11px] font-black text-slate-900 flex items-center space-x-1">
                    <SlidersHorizontal className="w-3 h-3 text-sky-600" />
                    <span>ป้อน % ความก้าวหน้า 5 หมวดงานระบบ</span>
                  </h4>

                  <button
                    type="button"
                    onClick={handleAutoCalcOverall}
                    className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-md text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer"
                  >
                    <Calculator className="w-2.5 h-2.5" />
                    <span>คำนวณ Auto รวมระบบ</span>
                  </button>
                </div>

                {/* Previous Progress Summary Box (Separated by Work Category, Pulled from Google Sheet) */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2 text-slate-900">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <History className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span className="text-[11px] font-black text-slate-900">
                        ความคืบหน้าก่อนหน้าที่บันทึกไว้
                      </span>
                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                        syncConfig.isConnected
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}>
                        {syncConfig.isConnected ? 'Google Sheet' : 'ข้อมูลในเครื่อง'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-600">
                      <span className="font-mono">
                        ล่าสุด: <strong className="text-slate-900">{selectedStore.lastSubmittedAt || selectedStore.updatedAt || '-'}</strong>
                      </span>
                      {selectedPrevAverage !== null && (
                        <span className="font-mono text-slate-500">
                          (ก่อนหน้า {selectedPrevAverage}% → {selectedSavedAverage}%)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {progressCategories.map(({ key, label, colorText, colorBg, colorBorder }) => {
                      const savedVal = selectedSavedProgress[key] ?? 0;
                      const earlierVal = selectedPrevRecord?.[key];
                      const currentInputVal = progress[key] ?? 0;
                      const diff = currentInputVal - savedVal;
                      return (
                        <div
                          key={key}
                          className={`${colorBg} border ${colorBorder} rounded-lg px-1.5 py-1 text-center`}
                        >
                          <div className="text-[9.5px] font-bold text-slate-700 truncate leading-tight">
                            {label}
                          </div>
                          <div className={`text-xs font-black font-mono leading-tight mt-0.5 ${colorText}`}>
                            {savedVal}%
                          </div>
                          {diff !== 0 ? (
                            <div className={`text-[8.5px] font-black font-mono leading-none mt-0.5 ${
                              diff > 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}>
                              {diff > 0 ? `→ ${currentInputVal}% (+${diff})` : `→ ${currentInputVal}% (${diff})`}
                            </div>
                          ) : earlierVal !== undefined && earlierVal !== savedVal ? (
                            <div className="text-[8.5px] font-mono text-slate-500 leading-none mt-0.5">
                              เดิม {earlierVal}%
                            </div>
                          ) : (
                            <div className="text-[8.5px] text-slate-500 leading-none mt-0.5">
                              คงเดิม
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Previous User Site Notes (Highlighted as Important) */}
                  {selectedStore.notes?.trim() && (
                    <div className="rounded-xl border-2 border-rose-400 bg-rose-50/90 p-2.5 space-y-1.5 shadow-2xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span className="text-[11px] font-black text-rose-800">
                            หมายเหตุหน้างานจากผู้บันทึกก่อนหน้า{' '}
                            <span className="text-rose-600 font-black">*</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black leading-none shrink-0">
                            สำคัญ
                          </span>
                        </div>
                        {(selectedStore.reporterName || selectedStore.lastSubmittedAt || selectedStore.updatedAt) && (
                          <span className="text-[9.5px] font-semibold text-rose-700 font-mono truncate">
                            {selectedStore.reporterName ? `โดย ${selectedStore.reporterName}` : ''}
                            {selectedStore.reporterName && (selectedStore.lastSubmittedAt || selectedStore.updatedAt) ? ' • ' : ''}
                            {selectedStore.lastSubmittedAt || selectedStore.updatedAt || ''}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-rose-950 bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 whitespace-pre-wrap break-words leading-relaxed">
                        {selectedStore.notes.trim()}
                      </p>
                    </div>
                  )}
                </div>

                {/* 1. ไฟฟ้า (Electrical) */}
                <div className="bg-white hover:bg-slate-50/70 border border-amber-300/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 truncate block leading-tight">1. ไฟฟ้า (Electrical)</span>
                      {renderBaselineTag('electrical')}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('electrical', progress.electrical, 'bg-amber-500 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.electrical === 0 ? '' : progress.electrical}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('electrical', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-amber-300 rounded-md px-1 text-center font-black text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-amber-400"
                      />
                      <span className="text-[10px] font-black text-amber-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 2. ปรับอากาศ (HVAC) */}
                <div className="bg-white hover:bg-slate-50/70 border border-cyan-300/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
                      <Wind className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 truncate block leading-tight">2. ปรับอากาศ (HVAC)</span>
                      {renderBaselineTag('hvac')}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {renderStepButtons('hvac', progress.hvac, 'bg-cyan-600 text-white')}
                    <div className="relative flex items-center shrink-0">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={progress.hvac === 0 ? '' : progress.hvac}
                        placeholder="0"
                        onChange={(e) => handleProgressChange('hvac', e.target.value)}
                        className="w-11 sm:w-12 h-6 bg-white border border-cyan-300 rounded-md px-1 text-center font-black text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-cyan-500"
                      />
                      <span className="text-[10px] font-black text-cyan-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 3. สุขาภิบาล (Sanitary) */}
                <div className="bg-white hover:bg-slate-50/70 border border-teal-300/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                      <Droplet className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 truncate block leading-tight">3. สุขาภิบาล (Sanitary)</span>
                      {renderBaselineTag('sanitary')}
                    </div>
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
                        className="w-11 sm:w-12 h-6 bg-white border border-teal-300 rounded-md px-1 text-center font-black text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-teal-500"
                      />
                      <span className="text-[10px] font-black text-teal-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>

                {/* 4. รวมระบบ (Overall Systems) - Read-only average of Electrical, HVAC, Sanitary */}
                {(() => {
                  const elecVal = Math.min(100, Math.max(0, Number(progress.electrical) || 0));
                  const hvacVal = Math.min(100, Math.max(0, Number(progress.hvac) || 0));
                  const saniVal = Math.min(100, Math.max(0, Number(progress.sanitary) || 0));
                  const avg3 = Math.round((elecVal + hvacVal + saniVal) / 3);
                  return (
                    <div className="bg-indigo-50/60 border border-indigo-300 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 flex-wrap transition">
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <div className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                          <Cpu className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-black text-slate-900 block leading-tight">
                            4. รวมระบบ (ค่าเฉลี่ย 3 ระบบ: ไฟฟ้า • ปรับอากาศ • สุขาภิบาล)
                          </span>
                          <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                            <span className="text-[10px] font-mono font-semibold text-indigo-700 bg-white/90 border border-indigo-200 rounded px-1.5 py-0.5 leading-none">
                              ({elecVal}% + {hvacVal}% + {saniVal}%) ÷ 3
                            </span>
                            {renderBaselineTag('overallSystems')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center shrink-0">
                        <div
                          role="status"
                          aria-readonly="true"
                          className="h-7 px-3 bg-white border border-indigo-400 rounded-md flex items-center justify-center gap-1 shadow-xs select-none cursor-default"
                          title={`คำนวณอัตโนมัติ: (${elecVal}% + ${hvacVal}% + ${saniVal}%) ÷ 3 = ${avg3}% (ไม่สามารถแก้ไขได้)`}
                        >
                          <span className="text-[11px] font-bold text-indigo-700">Average =</span>
                          <span className="font-black text-xs font-mono text-indigo-950">
                            {avg3}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 5. อาคาร/สถาปัตย์ (Architectural) */}
                <div className="bg-white hover:bg-slate-50/70 border border-rose-300/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 transition">
                  <div className="flex items-center space-x-2 min-w-0 flex-1">
                    <div className="w-5 h-5 rounded-md bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black text-slate-900 truncate block leading-tight">5. อาคาร/สถาปัตย์ (Arch)</span>
                      {renderBaselineTag('architectural')}
                    </div>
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
                        className="w-11 sm:w-12 h-6 bg-white border border-rose-300 rounded-md px-1 text-center font-black text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-rose-500"
                      />
                      <span className="text-[10px] font-black text-rose-700 ml-0.5">%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* COMPACT METADATA GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 text-xs">
                
                {/* Reporter Staff Name Field (Locked to Logged-in User) */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5 flex items-center justify-between">
                    <span>
                      ผู้รายงาน <span className="text-rose-600 font-black">*</span>
                    </span>
                    {reporterNameError ? (
                      <span className="text-[9px] text-rose-600 font-bold">
                        ⚠️ ไม่พบชื่อผู้ใช้
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-500 font-medium">
                        ตามบัญชีที่เข้าสู่ระบบ
                      </span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="reporterNameInput"
                      type="text"
                      value={loggedInReporterName || reporterName}
                      readOnly
                      title="ดึงชื่อผู้รายงานจากผู้ใช้งานที่เข้าสู่ระบบปัจจุบันโดยอัตโนมัติ"
                      placeholder="ชื่อผู้ใช้งานที่เข้าสู่ระบบ..."
                      className={`w-full rounded-lg pl-2.5 pr-7 py-1 text-xs font-semibold focus:outline-none transition h-7.5 cursor-not-allowed ${
                        reporterNameError
                          ? 'border-2 border-rose-500 bg-rose-50 text-rose-800'
                          : 'bg-slate-100 border border-slate-300 text-slate-700'
                      }`}
                    />
                    <User className="w-3 h-3 text-slate-500 absolute right-2 top-2 pointer-events-none" />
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
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-amber-400 focus:border-amber-500 focus:outline-none h-7.5"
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
                    theme="light"
                  />
                </div>
              </div>

              {/* Contractor Row */}
              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    ผู้รับเหมา / เบอร์ติดต่อ
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={contractorName}
                      onChange={(e) => setContractorName(e.target.value)}
                      placeholder="ชื่อผู้รับเหมา..."
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-amber-400 focus:border-amber-500 focus:outline-none h-7.5"
                    />
                    <input
                      type="text"
                      value={contractorPhone}
                      onChange={(e) => setContractorPhone(e.target.value)}
                      placeholder="081-xxx-xxxx"
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 placeholder-slate-400 focus:ring-1 focus:ring-amber-400 focus:border-amber-500 focus:outline-none h-7.5 font-mono"
                    />
                  </div>
                </div>

                {/* Expanded Notes Field — Minimal White / Sky / Emerald with Orange Border */}
                <div className="rounded-2xl border border-orange-400 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1 text-xs font-bold text-sky-950">
                      <span>หมายเหตุหน้างาน</span>
                      <span className="text-rose-600 font-black" title="สำคัญ: กรุณาระบุปัญหาหรือรายละเอียดหน้างาน">
                        *
                      </span>
                      {Boolean(selectedStore?.notes?.trim()) && (
                        <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black leading-none">
                          สำคัญ
                        </span>
                      )}
                    </label>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      {notes.length} ตัวอักษร
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ระบุรายละเอียดการตรวจร้านค้า ความคืบหน้า ปัญหาที่พบ หรือข้อสังเกตเพิ่มเติมได้หลายบรรทัด..."
                    className="w-full bg-white/95 border border-orange-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200/70 focus:outline-none resize-y min-h-[96px] leading-relaxed"
                  />
                </div>
              </div>

              {/* Site Photo & Upload (Max 6 Photos — Minimal White / Sky / Emerald with Orange Border) */}
              <div className="rounded-2xl border border-orange-400 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70 p-3">
                <SitePhotoUploader
                  ref={photoUploaderRef}
                  photos={sitePhotos}
                  maxPhotos={6}
                  theme="minimal_orange"
                  branchId={selectedStore?.branchId || activeBranchId}
                  storeId={selectedStore?.id}
                  resetSignal={photoResetSignal}
                  uploadOnParentSave={true}
                  hideSavedGallery={true}
                  onPendingCountChange={setPendingPhotoCount}
                  onAutoSavePhotos={(allPhotos) => {
                    if (selectedStore && allPhotos.length > 0) {
                      skipNextStoreSyncRef.current = true;
                      const merged = [...allPhotos, ...(selectedStore.sitePhotos || [])].slice(0, 6);
                      const first = merged[0];
                      updateStore(selectedStore.id, {
                        sitePhotos: merged,
                        sitePhotoUrl: first?.url,
                        sitePhotoDriveFileId: first?.driveFileId,
                        sitePhotoDriveViewLink: first?.driveViewLink,
                        sitePhotoFileName: first?.fileName,
                        sitePhotoMimeType: first?.mimeType,
                      });
                    }
                  }}
                  onPhotosChange={(nextPhotos) => {
                    const trimmed = nextPhotos.slice(0, 6);
                    setSitePhotos(trimmed);
                    const first = trimmed[0];
                    setSitePhotoUrl(first?.url);
                    setSitePhotoDriveFileId(first?.driveFileId);
                    setSitePhotoDriveViewLink(first?.driveViewLink);
                    setSitePhotoFileName(first?.fileName);
                    setSitePhotoMimeType(first?.mimeType);
                  }}
                  storeNameHint={storeNameEdit || selectedStore?.storeName}
                  label="แนบรูปการตรวจร้านค้า (สูงสุด 6 รูป • .jpg, .png, .heic)"
                />
              </div>

              {/* Persistent Google Drive Photo Upload Status Banner */}
              {driveUploadFeedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-[11px] flex items-start justify-between gap-2 ${
                    driveUploadFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : driveUploadFeedback.type === 'warning'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {driveUploadFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          driveUploadFeedback.type === 'warning' ? 'text-amber-600' : 'text-rose-600'
                        }`}
                      />
                    )}
                    <span className="font-semibold leading-snug break-words">
                      {driveUploadFeedback.message}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDriveUploadFeedback(null)}
                    className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                    aria-label="ปิดแจ้งเตือน"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* COMPACT STICKY SAVE BAR */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="submit"
                  disabled={isSavingWithPhotos}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 disabled:cursor-wait text-white font-bold rounded-xl shadow-xs transition flex items-center space-x-1.5 text-xs h-8.5 cursor-pointer"
                >
                  {isSavingWithPhotos ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        กำลังอัปโหลดรูป ({pendingPhotoCount} รูป) และบันทึก...
                      </span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {pendingPhotoCount > 0
                          ? `อัปโหลดรูป (${pendingPhotoCount} รูป) และบันทึกความก้าวหน้า`
                          : 'บันทึกความก้าวหน้าร้านนี้ (% Save)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="p-12 text-center text-slate-500 space-y-2 bg-slate-50 rounded-xl border border-slate-200">
              <StoreIcon className="w-8 h-8 mx-auto text-slate-400" />
              <p className="font-bold text-slate-800 text-sm">กรุณาเลือกร้านค้าจากรายชื่อด้านซ้าย</p>
              <p className="text-xs text-slate-500">คลิกร้านค้าที่ต้องการเพื่อเริ่มป้อน % ความคืบหน้า</p>
            </div>
          )}
        </div>

      </div>

      {/* Open Partition 2-Step Modal (Date Picker -> Confirmation Notification) */}
      {partitionModalStore && (() => {
        const maxDay = getDaysInMonth(openYear, openMonth);
        const safeDay = Math.min(Math.max(1, openDay), maxDay);
        const currentYearAD = new Date().getFullYear();
        const yearOptions = Array.from({ length: 7 }, (_, i) => currentYearAD - 3 + i);
        const dayOptions = Array.from({ length: maxDay }, (_, i) => i + 1);
        const thaiPreview = formatSelectedThaiDate(safeDay, openMonth, openYear);
        const isoPreview = `${openYear}-${String(openMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
        const prevProg = partitionModalStore.progress;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fade-in"
            onClick={closePartitionModal}
          >
            <div
              className="w-full max-w-md bg-slate-900 rounded-3xl border border-slate-700 shadow-2xl overflow-hidden text-white"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className={`px-5 py-4 flex items-center justify-between border-b ${
                partitionModalStep === 'date'
                  ? 'bg-gradient-to-r from-blue-950 via-slate-900 to-emerald-950 border-emerald-500/40'
                  : 'bg-gradient-to-r from-blue-950 via-slate-900 to-amber-950/80 border-amber-400/40'
              }`}>
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-slate-950 shadow-xs ${
                    partitionModalStep === 'date' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}>
                    {partitionModalStep === 'date' ? (
                      <Calendar className="w-5 h-5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-white truncate">
                      {partitionModalStep === 'date'
                        ? 'ระบุวันเปิด Partition'
                        : 'ยืนยันการบันทึกเปิด Partition'}
                    </h3>
                    <p className="text-[11px] text-slate-300 truncate">
                      {partitionModalStore.storeName} • Unit {partitionModalStore.unitNo || '-'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closePartitionModal}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step Indicator */}
              <div className="px-5 pt-3 flex items-center gap-2 text-[10.5px] font-bold">
                <span className={`px-2 py-0.5 rounded-full border ${
                  partitionModalStep === 'date'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : 'bg-emerald-500/15 text-emerald-300/80 border-emerald-500/30'
                }`}>
                  1. เลือก วัน/เดือน/ปี
                </span>
                <ChevronRight className="w-3 h-3 text-slate-500" />
                <span className={`px-2 py-0.5 rounded-full border ${
                  partitionModalStep === 'confirm'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  2. ยืนยันบันทึก 100%
                </span>
              </div>

              {partitionModalStep === 'date' ? (
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">
                      เลือก วัน / เดือน / ปี (พ.ศ.) ที่เปิด Partition
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const t = new Date();
                        setOpenYear(t.getFullYear());
                        setOpenMonth(t.getMonth() + 1);
                        setOpenDay(t.getDate());
                      }}
                      className="text-[10.5px] font-bold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 px-2 py-0.5 rounded-lg transition cursor-pointer"
                    >
                      วันนี้
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        วัน (Day)
                      </label>
                      <select
                        value={safeDay}
                        onChange={(e) => setOpenDay(parseInt(e.target.value, 10))}
                        className="w-full h-10 bg-slate-800 border border-slate-700 rounded-xl px-2.5 text-sm font-black text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 font-mono"
                      >
                        {dayOptions.map((d) => (
                          <option key={d} value={d}>
                            {String(d).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        เดือน (Month)
                      </label>
                      <select
                        value={openMonth}
                        onChange={(e) => {
                          const nextM = parseInt(e.target.value, 10);
                          setOpenMonth(nextM);
                          const limit = getDaysInMonth(openYear, nextM);
                          if (openDay > limit) setOpenDay(limit);
                        }}
                        className="w-full h-10 bg-slate-800 border border-slate-700 rounded-xl px-2 text-xs font-black text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      >
                        {THAI_MONTHS.map((mName, idx) => (
                          <option key={mName} value={idx + 1}>
                            {idx + 1}. {mName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        ปี พ.ศ. (Year)
                      </label>
                      <select
                        value={openYear}
                        onChange={(e) => {
                          const nextY = parseInt(e.target.value, 10);
                          setOpenYear(nextY);
                          const limit = getDaysInMonth(nextY, openMonth);
                          if (openDay > limit) setOpenDay(limit);
                        }}
                        className="w-full h-10 bg-slate-800 border border-slate-700 rounded-xl px-2.5 text-sm font-black text-white focus:outline-none focus:ring-2 focus:ring-emerald-400 font-mono"
                      >
                        {yearOptions.map((yAD) => (
                          <option key={yAD} value={yAD}>
                            {yAD + 543}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Date Preview */}
                  <div className="bg-emerald-950/50 border border-emerald-500/40 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-emerald-300 font-semibold">วันที่ที่เลือก:</span>
                    <span className="font-black text-white font-mono">
                      {thaiPreview} ({isoPreview})
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={closePartitionModal}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => setPartitionModalStep('confirm')}
                      className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-emerald-500 hover:bg-emerald-400 shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
                    >
                      <span>ถัดไป: ตรวจสอบการบันทึก</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 space-y-4">
                  {/* Notification Confirmation Prompt */}
                  <div className="bg-amber-500/15 border-2 border-amber-400/50 rounded-2xl p-3.5 space-y-1.5">
                    <div className="flex items-center space-x-2 text-amber-300 font-black text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>แจ้งเตือน: ต้องการทำการบันทึกเปิด Partition จริงหรือไม่?</span>
                    </div>
                    <p className="text-[11px] text-amber-100/90 leading-relaxed">
                      เมื่อกดยืนยัน ระบบจะบันทึกวันที่เปิด Partition และปรับความก้าวหน้างานทั้ง 5 หมวดให้ครบ <strong className="text-emerald-300">100%</strong> พร้อมเปลี่ยนสถานะร้านเป็น <strong className="text-emerald-300">เปิดแล้ว</strong> ทันที
                    </p>
                  </div>

                  {/* Summary Details */}
                  <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">ร้านค้า:</span>
                      <span className="font-black text-white truncate">{partitionModalStore.storeName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">วันที่เปิด Partition:</span>
                      <span className="font-black text-emerald-300 font-mono">{thaiPreview}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">ผู้บันทึก:</span>
                      <span className="font-bold text-slate-200 truncate">{loggedInReporterName || reporterName || 'เจ้าหน้าที่ OP'}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-700">
                      <div className="text-[10.5px] font-bold text-slate-300 mb-1.5">
                        ปรับความก้าวหน้าทั้ง 5 หมวดงานเป็น 100%:
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {progressCategories.map(({ key, shortLabel }) => (
                          <div
                            key={key}
                            className="bg-slate-900 border border-emerald-500/40 rounded-lg py-1 px-0.5 text-center font-mono"
                          >
                            <div className="text-[8.5px] text-slate-400 truncate font-sans font-bold">
                              {shortLabel}
                            </div>
                            <div className="text-[9px] text-slate-500 line-through leading-tight">
                              {prevProg[key] ?? 0}%
                            </div>
                            <div className="text-[10.5px] font-black text-emerald-300 leading-tight">
                              100%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPartitionModalStep('date')}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center space-x-1 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>แก้ไขวันที่</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmOpenPartition}
                      className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-emerald-500 hover:bg-emerald-400 shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ยืนยันบันทึก &amp; ปรับเป็น 100%</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

    </div>
  );
};
