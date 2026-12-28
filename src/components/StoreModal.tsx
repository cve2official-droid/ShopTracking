import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, StoreStatus, WorkProgress, SitePhotoItem } from '../types';
import { DatePickerInput } from './DatePickerInput';
import { SitePhotoUploader } from './SitePhotoUploader';
import { SubmissionSuccessModal, SubmissionData } from './SubmissionSuccessModal';
import {
  ArrowLeft,
  Save,
  Store,
  User,
  DoorOpen,
  Lock,
  SlidersHorizontal,
  Phone,
  Building2,
  X,
  Check,
} from 'lucide-react';

interface StoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchId?: string;
  initialStore?: StoreFitting | null;
  variant?: 'page' | 'modal';
}

const getInitialSitePhotos = (store?: StoreFitting | null): SitePhotoItem[] => {
  if (!store) return [];
  if (store.sitePhotos && store.sitePhotos.length > 0) {
    return store.sitePhotos.slice(0, 6);
  }
  if (store.sitePhotoUrl) {
    return [
      {
        url: store.sitePhotoUrl,
        driveFileId: store.sitePhotoDriveFileId,
        driveViewLink: store.sitePhotoDriveViewLink,
        fileName: store.sitePhotoFileName,
        mimeType: store.sitePhotoMimeType,
      },
    ];
  }
  return [];
};

const getInitialProgress = (store?: StoreFitting | null): Record<keyof WorkProgress, string | number> => ({
  electrical: store?.progress.electrical ?? '',
  hvac: store?.progress.hvac ?? '',
  sanitary: store?.progress.sanitary ?? '',
  overallSystems: store?.progress.overallSystems ?? '',
  architectural: store?.progress.architectural ?? '',
});

const getTodayDateString = (): string => {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  return `${day}/${month}/${year}`;
};

const PROGRESS_FIELDS: Array<{ key: keyof WorkProgress; label: string }> = [
  { key: 'electrical', label: 'ไฟฟ้า' },
  { key: 'hvac', label: 'แอร์ (HVAC)' },
  { key: 'sanitary', label: 'สุขาภิบาล' },
  { key: 'overallSystems', label: 'งานระบบรวม' },
  { key: 'architectural', label: 'งานอาคาร' },
];

export const StoreModal: React.FC<StoreModalProps> = ({
  isOpen,
  onClose,
  branchId = 'CMA',
  initialStore,
  variant = 'page',
}) => {
  const { addStore, updateStore, branches, currentUser } = useApp();

  const loggedInReporterName = currentUser?.name || currentUser?.username || '';
  const isBranchLocked = currentUser?.role === 'branch_staff' && Boolean(currentUser.branchId);
  const resolvedDefaultBranch =
    initialStore?.branchId ||
    (isBranchLocked && currentUser?.branchId ? currentUser.branchId : branchId);

  // Initialize directly from props to avoid a redundant double-render when opening
  const [selectedBranch, setSelectedBranch] = useState(resolvedDefaultBranch);
  const [storeName, setStoreName] = useState(initialStore?.storeName || '');
  const [unitNo, setUnitNo] = useState(initialStore?.unitNo || '');
  const [zone, setZone] = useState(initialStore?.zone || '');
  const [category, setCategory] = useState(initialStore?.category || '');
  const [grandOpeningDate, setGrandOpeningDate] = useState(
    () => initialStore?.grandOpeningDate || getTodayDateString()
  );
  const [status, setStatus] = useState<StoreStatus>(initialStore?.status || 'under_construction');
  const [contractorName, setContractorName] = useState(initialStore?.contractorName || '');
  const [contractorPhone, setContractorPhone] = useState(initialStore?.contractorPhone || '');
  const [notes, setNotes] = useState(initialStore?.notes || '');
  const [reporterName, setReporterName] = useState(loggedInReporterName);
  const [reporterNameError, setReporterNameError] = useState(false);
  const [sitePhotoUrl, setSitePhotoUrl] = useState<string | undefined>(initialStore?.sitePhotoUrl);
  const [sitePhotoDriveFileId, setSitePhotoDriveFileId] = useState<string | undefined>(initialStore?.sitePhotoDriveFileId);
  const [sitePhotoDriveViewLink, setSitePhotoDriveViewLink] = useState<string | undefined>(initialStore?.sitePhotoDriveViewLink);
  const [sitePhotoFileName, setSitePhotoFileName] = useState<string | undefined>(initialStore?.sitePhotoFileName);
  const [sitePhotoMimeType, setSitePhotoMimeType] = useState<string | undefined>(initialStore?.sitePhotoMimeType);
  const [sitePhotos, setSitePhotos] = useState<SitePhotoItem[]>(() => getInitialSitePhotos(initialStore));
  const [isPartitionOpened, setIsPartitionOpened] = useState<boolean>(!!initialStore?.isPartitionOpened);
  const [partitionOpenedAt, setPartitionOpenedAt] = useState<string>(initialStore?.partitionOpenedAt || '');
  const [partitionOpenedBy, setPartitionOpenedBy] = useState<string>(initialStore?.partitionOpenedBy || '');
  const [progressInputs, setProgressInputs] = useState<Record<keyof WorkProgress, string | number>>(() =>
    getInitialProgress(initialStore)
  );

  // Submission success modal state
  const [submissionModalData, setSubmissionModalData] = useState<SubmissionData | null>(null);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);

  const formKey = `${isOpen}-${initialStore?.id ?? 'new'}-${branchId}`;
  const lastFormKeyRef = useRef<string>(formKey);

  useEffect(() => {
    setReporterName(loggedInReporterName);
  }, [loggedInReporterName]);

  // Only reset fields when switching store / reopening (skip duplicate work on initial mount)
  useEffect(() => {
    if (lastFormKeyRef.current === formKey) return;
    lastFormKeyRef.current = formKey;

    if (initialStore) {
      setSelectedBranch(initialStore.branchId);
      setStoreName(initialStore.storeName);
      setUnitNo(initialStore.unitNo);
      setZone(initialStore.zone);
      setCategory(initialStore.category);
      setGrandOpeningDate(initialStore.grandOpeningDate);
      setStatus(initialStore.status);
      setContractorName(initialStore.contractorName || '');
      setContractorPhone(initialStore.contractorPhone || '');
      setNotes(initialStore.notes || '');
      setSitePhotoUrl(initialStore.sitePhotoUrl);
      setSitePhotoDriveFileId(initialStore.sitePhotoDriveFileId);
      setSitePhotoDriveViewLink(initialStore.sitePhotoDriveViewLink);
      setSitePhotoFileName(initialStore.sitePhotoFileName);
      setSitePhotoMimeType(initialStore.sitePhotoMimeType);
      setSitePhotos(getInitialSitePhotos(initialStore));
      setIsPartitionOpened(!!initialStore.isPartitionOpened);
      setPartitionOpenedAt(initialStore.partitionOpenedAt || '');
      setPartitionOpenedBy(initialStore.partitionOpenedBy || '');
      setReporterName(loggedInReporterName);
      setProgressInputs(getInitialProgress(initialStore));
    } else {
      setSelectedBranch(isBranchLocked && currentUser?.branchId ? currentUser.branchId : branchId);
      setStoreName('');
      setUnitNo('');
      setZone('');
      setCategory('');
      setGrandOpeningDate(getTodayDateString());
      setStatus('under_construction');
      setContractorName('');
      setContractorPhone('');
      setNotes('');
      setSitePhotoUrl(undefined);
      setSitePhotoDriveFileId(undefined);
      setSitePhotoDriveViewLink(undefined);
      setSitePhotoFileName(undefined);
      setSitePhotoMimeType(undefined);
      setSitePhotos([]);
      setIsPartitionOpened(false);
      setPartitionOpenedAt('');
      setPartitionOpenedBy('');
      setReporterName(loggedInReporterName);
      setProgressInputs(getInitialProgress(null));
    }
    setReporterNameError(false);
  }, [formKey, initialStore, branchId, loggedInReporterName, isBranchLocked, currentUser?.branchId]);

  const branchOptions = useMemo(
    () =>
      branches.map((b) => (
        <option key={b.id} value={b.id}>
          {b.code} - {b.nameTh}
        </option>
      )),
    [branches]
  );

  const handleProgressInputChange = (field: keyof WorkProgress, rawValue: string) => {
    let parsed: string | number = rawValue;
    if (rawValue !== '') {
      const num = parseInt(rawValue, 10);
      parsed = isNaN(num) ? '' : Math.min(100, Math.max(0, num));
    }

    setProgressInputs((prev) => {
      const next = { ...prev, [field]: parsed };
      if (field === 'electrical' || field === 'hvac' || field === 'sanitary') {
        const eVal = typeof next.electrical === 'number' ? next.electrical : parseInt(String(next.electrical), 10) || 0;
        const hVal = typeof next.hvac === 'number' ? next.hvac : parseInt(String(next.hvac), 10) || 0;
        const sVal = typeof next.sanitary === 'number' ? next.sanitary : parseInt(String(next.sanitary), 10) || 0;

        if (next.electrical === '' && next.hvac === '' && next.sanitary === '') {
          next.overallSystems = '';
        } else {
          next.overallSystems = Math.round((eVal + hVal + sVal) / 3);
        }
      }
      return next;
    });
  };

  const applyAllProgress = (val: number | '') => {
    setProgressInputs({
      electrical: val,
      hvac: val,
      sanitary: val,
      overallSystems: val,
      architectural: val,
    });
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) return;

    const finalReporterName = (loggedInReporterName || reporterName).trim();
    if (!finalReporterName) {
      setReporterNameError(true);
      return;
    }

    setReporterNameError(false);

    const nowFormatted =
      new Date().toLocaleString('th-TH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }) + ' น.';

    const branchObj = branches.find((b) => b.id === selectedBranch);

    const finalProgress: WorkProgress = {
      electrical: typeof progressInputs.electrical === 'number' ? progressInputs.electrical : parseInt(String(progressInputs.electrical), 10) || 0,
      hvac: typeof progressInputs.hvac === 'number' ? progressInputs.hvac : parseInt(String(progressInputs.hvac), 10) || 0,
      sanitary: typeof progressInputs.sanitary === 'number' ? progressInputs.sanitary : parseInt(String(progressInputs.sanitary), 10) || 0,
      overallSystems: typeof progressInputs.overallSystems === 'number' ? progressInputs.overallSystems : parseInt(String(progressInputs.overallSystems), 10) || 0,
      architectural: typeof progressInputs.architectural === 'number' ? progressInputs.architectural : parseInt(String(progressInputs.architectural), 10) || 0,
    };

    const trimmedPhotos = sitePhotos.slice(0, 6);
    const primaryPhoto = trimmedPhotos[0];

    if (initialStore) {
      updateStore(initialStore.id, {
        branchId: selectedBranch,
        storeName: storeName.trim(),
        unitNo: unitNo.trim(),
        zone: zone.trim(),
        category: category.trim(),
        grandOpeningDate,
        status,
        contractorName: contractorName.trim(),
        contractorPhone: contractorPhone.trim(),
        notes: notes.trim(),
        progress: finalProgress,
        reporterName: finalReporterName,
        sitePhotoUrl: primaryPhoto?.url || sitePhotoUrl,
        sitePhotoDriveFileId: primaryPhoto?.driveFileId || sitePhotoDriveFileId,
        sitePhotoDriveViewLink: primaryPhoto?.driveViewLink || sitePhotoDriveViewLink,
        sitePhotoFileName: primaryPhoto?.fileName || sitePhotoFileName,
        sitePhotoMimeType: primaryPhoto?.mimeType || sitePhotoMimeType,
        sitePhotos: trimmedPhotos,
        lastSubmittedAt: nowFormatted,
        isPartitionOpened,
        partitionOpenedAt: isPartitionOpened ? partitionOpenedAt || nowFormatted : undefined,
        partitionOpenedBy: isPartitionOpened ? partitionOpenedBy || finalReporterName : undefined,
      });
    } else {
      addStore({
        branchId: selectedBranch,
        storeName: storeName.trim(),
        unitNo: unitNo.trim(),
        zone: zone.trim(),
        category: category.trim(),
        grandOpeningDate,
        status,
        contractorName: contractorName.trim(),
        contractorPhone: contractorPhone.trim(),
        notes: notes.trim(),
        progress: finalProgress,
        reporterName: finalReporterName,
        sitePhotoUrl: primaryPhoto?.url || sitePhotoUrl,
        sitePhotoDriveFileId: primaryPhoto?.driveFileId || sitePhotoDriveFileId,
        sitePhotoDriveViewLink: primaryPhoto?.driveViewLink || sitePhotoDriveViewLink,
        sitePhotoFileName: primaryPhoto?.fileName || sitePhotoFileName,
        sitePhotoMimeType: primaryPhoto?.mimeType || sitePhotoMimeType,
        sitePhotos: trimmedPhotos,
        lastSubmittedAt: nowFormatted,
        isPartitionOpened,
        partitionOpenedAt: isPartitionOpened ? nowFormatted : undefined,
        partitionOpenedBy: isPartitionOpened ? finalReporterName : undefined,
        milestones: [
          { id: 'm1', title: 'ยื่นแบบแปลนระบบ', dueDate: '2026-07-01', completed: false },
          { id: 'm2', title: 'อนุมัติเข้าพื้นที่ตกแต่ง', dueDate: '2026-07-15', completed: false },
        ],
      });
    }

    setSubmissionModalData({
      submittedAt: nowFormatted,
      reporterName: finalReporterName,
      storeName: storeName.trim(),
      unitNo: unitNo.trim(),
      branchCode: selectedBranch,
      branchNameTh: branchObj?.nameTh,
      grandOpeningDate,
      electricalProgress: finalProgress.electrical,
      hvacProgress: finalProgress.hvac,
      sanitaryProgress: finalProgress.sanitary,
      overallSystemsProgress: finalProgress.overallSystems,
      architecturalProgress: finalProgress.architectural,
      sitePhotoUrl: primaryPhoto?.url || sitePhotoUrl,
    });
    setIsSubmissionModalOpen(true);
  };

  const isPage = variant === 'page';

  const inputClass =
    'w-full h-10 bg-emerald-50/25 border border-emerald-200 rounded-xl px-3.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:outline-none';
  const labelClass = 'block text-xs font-semibold text-emerald-950 mb-1';

  const formCard = (
    <div
      className={
        isPage
          ? 'max-w-4xl mx-auto w-full space-y-4 pb-10'
          : 'bg-white border border-emerald-200 text-slate-900 rounded-2xl shadow-xl max-w-3xl w-full p-5 sm:p-6 relative my-6'
      }
    >
      {/* Top Header — Minimal Green-White */}
      <div
        className={
          isPage
            ? 'bg-white border border-emerald-200 border-t-4 border-t-emerald-500 rounded-2xl px-4 py-4 sm:px-6 flex items-center justify-between gap-3'
            : 'mb-4 pb-3 border-b border-emerald-100 flex items-center justify-between gap-3'
        }
      >
        <div className="flex items-center gap-3 min-w-0">
          {isPage && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>ย้อนกลับ</span>
            </button>
          )}
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-emerald-950 truncate leading-tight">
              {initialStore ? `แก้ไขข้อมูลร้านค้า: ${initialStore.storeName}` : 'เพิ่มร้านค้าตกแต่งใหม่'}
            </h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              กรอกข้อมูลร้านค้า กำหนดเปิด และความคืบหน้างานระบบ
            </p>
          </div>
        </div>

        {!isPage && (
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-emerald-700 p-1.5 rounded-lg hover:bg-emerald-50 cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main Minimal Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Section 1: ข้อมูลพื้นฐานร้านค้า */}
        <section className="bg-white border border-emerald-100 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-emerald-100">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              1
            </span>
            <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-black text-emerald-950">ข้อมูลพื้นฐานร้านค้า</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>สาขา</label>
              <select
                value={selectedBranch}
                disabled={isBranchLocked}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className={`${inputClass} ${
                  isBranchLocked ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed' : ''
                }`}
              >
                {branchOptions}
              </select>
            </div>

            <div>
              <label className={labelClass}>
                ชื่อร้านค้า (Store Name) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus={!initialStore}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="เช่น Vivo, Starbucks, Gentle Monster"
                className={`${inputClass} font-semibold`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className={labelClass}>เลขที่ห้อง (Unit No.)</label>
              <input
                type="text"
                value={unitNo}
                onChange={(e) => setUnitNo(e.target.value)}
                placeholder="เช่น 101-102, G05"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className={labelClass}>ชั้น / โซน (Zone)</label>
              <input
                type="text"
                list="zone-suggestions"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="เช่น ชั้น G, ชั้น 1, ชั้น 2"
                className={inputClass}
              />
              <datalist id="zone-suggestions">
                <option value="ชั้น G" />
                <option value="ชั้น 1" />
                <option value="ชั้น 2" />
                <option value="ชั้น 3" />
                <option value="ชั้น 4" />
                <option value="ชั้น 5" />
                <option value="โซน Fashion" />
                <option value="โซน Food Court / Food Hall" />
                <option value="โซน IT & Technology" />
                <option value="โซน Beauty & Wellness" />
                <option value="โซน Plaza" />
              </datalist>
            </div>

            <div>
              <label className={labelClass}>ประเภท / หมวดหมู่ร้านค้า</label>
              <input
                type="text"
                list="category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="เช่น อาหารและเครื่องดื่ม, แฟชั่น"
                className={inputClass}
              />
              <datalist id="category-suggestions">
                <option value="อาหารและเครื่องดื่ม (Food & Beverage)" />
                <option value="แฟชั่นและเครื่องแต่งกาย (Fashion & Apparel)" />
                <option value="ไอทีและสมาร์ทโฟน (IT & Gadgets)" />
                <option value="สุขภาพและความงาม (Health & Beauty)" />
                <option value="ธนาคารและบริการ (Bank & Financial Services)" />
                <option value="ของตกแต่งบ้านและเฟอร์นิเจอร์ (Home & Living)" />
                <option value="ของเล่นและแม่และเด็ก (Kids & Toys)" />
                <option value="จิวเวลรี่และเครื่องประดับ (Jewelry & Accessories)" />
                <option value="บันเทิงและภาพยนตร์ (Entertainment & Cinema)" />
                <option value="ซูเปอร์มาร์เก็ต (Supermarket)" />
                <option value="สินค้าทั่วไป (General Retail)" />
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <DatePickerInput
                label="วัน Grand Opening"
                value={grandOpeningDate}
                onChange={setGrandOpeningDate}
                theme="emerald"
              />
            </div>

            <div>
              <label className={labelClass}>สถานะโครงการ</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StoreStatus)}
                className={inputClass}
              >
                <option value="drawing_review">ตรวจแบบ (Drawing Review)</option>
                <option value="under_construction">กำลังตกแต่ง (Under Construction)</option>
                <option value="ready_for_opening">พร้อมเปิดให้บริการ (Ready)</option>
                <option value="opened">เปิดให้บริการแล้ว (Opened)</option>
                <option value="delayed">ล่าช้ากว่าแผน (Delayed)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section 2: สถานะเปิด Partition */}
        <section
          className={`rounded-2xl border p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isPartitionOpened
              ? 'bg-emerald-50 border-emerald-300'
              : 'bg-white border-emerald-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              2
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isPartitionOpened
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isPartitionOpened ? <DoorOpen className="w-4.5 h-4.5" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <p className="text-sm font-black text-emerald-950">สถานะเปิด Partition (หน้าร้าน)</p>
              <p className="text-xs text-slate-500">
                {isPartitionOpened
                  ? `เปิด Partition เรียบร้อยแล้ว ${partitionOpenedAt ? `(${partitionOpenedAt})` : ''}`
                  : 'ยังปิดกั้นผนัง Partition ชั่วคราว'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !isPartitionOpened;
              setIsPartitionOpened(next);
              if (next) {
                const now =
                  new Date().toLocaleString('th-TH', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  }) + ' น.';
                setPartitionOpenedAt(now);
                setPartitionOpenedBy(loggedInReporterName || reporterName.trim() || 'เจ้าหน้าที่ OP');
              }
            }}
            className={`h-9 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 border ${
              isPartitionOpened
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                : 'bg-white hover:bg-emerald-50 text-emerald-800 border-emerald-300'
            }`}
          >
            {isPartitionOpened ? <Check className="w-4 h-4" /> : <DoorOpen className="w-4 h-4" />}
            <span>{isPartitionOpened ? 'เปิด Partition แล้ว' : 'ทำเครื่องหมายว่าเปิดแล้ว'}</span>
          </button>
        </section>

        {/* Section 3: ความก้าวหน้างานระบบ (%) */}
        <section className="bg-white border border-emerald-100 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-emerald-100">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                3
              </span>
              <SlidersHorizontal className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <h3 className="text-sm font-black text-emerald-950 leading-tight">
                  ความก้าวหน้างานแต่ละระบบ (%)
                </h3>
                <p className="text-[11px] text-slate-500">
                  งานระบบรวมคำนวณเฉลี่ยอัตโนมัติจาก ไฟฟ้า + แอร์ + สุขาภิบาล
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => applyAllProgress(50)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
              >
                ตั้ง 50%
              </button>
              <button
                type="button"
                onClick={() => applyAllProgress(100)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                ตั้ง 100%
              </button>
              <button
                type="button"
                onClick={() => applyAllProgress('')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer"
              >
                ล้างค่า
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PROGRESS_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label className="text-xs font-semibold text-emerald-950 block mb-1 truncate">
                  {label}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={progressInputs[key]}
                    onChange={(e) => handleProgressInputChange(key, e.target.value)}
                    placeholder="0"
                    className="w-full h-11 bg-emerald-50/30 border border-emerald-200 rounded-xl py-2 pl-2.5 pr-7 text-center font-black font-mono text-base text-emerald-900 placeholder-emerald-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:outline-none"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                    %
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: ผู้ติดต่อ ผู้รายงาน รูปหน้างาน และหมายเหตุ */}
        <section className="bg-white border border-emerald-100 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-emerald-100">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
              4
            </span>
            <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-black text-emerald-950">ข้อมูลติดต่อ รูปถ่าย &amp; หมายเหตุ</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>ชื่อผู้รับเหมา / ผู้ติดต่อ</label>
              <input
                type="text"
                value={contractorName}
                onChange={(e) => setContractorName(e.target.value)}
                placeholder="เช่น บริษัท เอบีซี จำกัด"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>เบอร์โทรติดต่อ</label>
              <input
                type="text"
                value={contractorPhone}
                onChange={(e) => setContractorPhone(e.target.value)}
                placeholder="เช่น 081-234-5678"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={`${labelClass} flex items-center justify-between`}>
                <span>
                  ผู้รายงาน <span className="text-rose-500">*</span>
                </span>
                {reporterNameError ? (
                  <span className="text-[10.5px] text-rose-600 font-bold">⚠️ ไม่พบชื่อผู้ใช้</span>
                ) : (
                  <span className="text-[10.5px] text-slate-400 font-normal">ตามบัญชีที่เข้าสู่ระบบ</span>
                )}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={loggedInReporterName || reporterName}
                  readOnly
                  className={`w-full h-10 rounded-xl pl-3.5 pr-9 text-sm font-semibold cursor-not-allowed focus:outline-none ${
                    reporterNameError
                      ? 'border-2 border-rose-500 bg-rose-50 text-rose-900'
                      : 'bg-slate-100 border border-slate-200 text-slate-700'
                  }`}
                />
                <User className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <SitePhotoUploader
                photos={sitePhotos}
                maxPhotos={6}
                theme="emerald"
                branchId={selectedBranch}
                storeId={initialStore?.id}
                onAutoSavePhotos={(allPhotos) => {
                  if (initialStore) {
                    const first = allPhotos[0];
                    updateStore(initialStore.id, {
                      sitePhotos: allPhotos.slice(0, 6),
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
                storeNameHint={storeName}
                label="แนบรูปถ่ายหน้างาน (ไม่เกิน 6 รูป)"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุรายละเอียด เช่น กำลังติดตั้งฝ้าเพดาน หรือรออนุมัติแบบ..."
              className="w-full bg-emerald-50/25 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 focus:outline-none"
            />
          </div>
        </section>

        {/* Bottom Action Bar */}
        <div className="bg-white border border-emerald-200 rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 hidden sm:inline">
            ตรวจสอบชื่อร้านค้าก่อนกดบันทึก • ช่องที่มีเครื่องหมาย <span className="text-rose-500 font-bold">*</span> จำเป็นต้องกรอก
          </span>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-sm font-bold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="h-10 px-6 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{initialStore ? 'บันทึกการแก้ไข' : 'บันทึกเพิ่มร้านค้า'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Submission Confirmation Popup */}
      <SubmissionSuccessModal
        isOpen={isSubmissionModalOpen}
        onClose={() => {
          setIsSubmissionModalOpen(false);
          onClose();
        }}
        data={submissionModalData}
        title={initialStore ? 'แก้ไขข้อมูลร้านค้าเรียบร้อยแล้ว' : 'เพิ่มร้านค้าเรียบร้อยแล้ว'}
        autoCloseSeconds={5}
        autoCloseLabel="กลับไปหน้า Progress"
      />
    </div>
  );

  if (isPage) {
    return <div>{formCard}</div>;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto">
      {formCard}
    </div>
  );
};
