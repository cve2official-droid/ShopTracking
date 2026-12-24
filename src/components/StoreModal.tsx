import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, StoreStatus, WorkProgress } from '../types';
import { DatePickerInput } from './DatePickerInput';
import { SitePhotoUploader } from './SitePhotoUploader';
import { SubmissionSuccessModal, SubmissionData } from './SubmissionSuccessModal';
import { X, Save, Store, Calendar, Phone, User, Tag, MapPin, AlertCircle, DoorOpen, Lock, Check } from 'lucide-react';

interface StoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchId?: string;
  initialStore?: StoreFitting | null;
}

export const StoreModal: React.FC<StoreModalProps> = ({
  isOpen,
  onClose,
  branchId = 'CMA',
  initialStore,
}) => {
  const { addStore, updateStore, branches, currentUser } = useApp();

  const [selectedBranch, setSelectedBranch] = useState(branchId);
  const [storeName, setStoreName] = useState('');
  const [unitNo, setUnitNo] = useState('');
  const [zone, setZone] = useState('');
  const [category, setCategory] = useState('');
  const [grandOpeningDate, setGrandOpeningDate] = useState('01/08/2026');
  const [status, setStatus] = useState<StoreStatus>('under_construction');
  const [contractorName, setContractorName] = useState('');
  const [contractorPhone, setContractorPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [reporterName, setReporterName] = useState(currentUser?.name || 'สมชาย (เจ้าหน้าที่ OP)');
  const [reporterNameError, setReporterNameError] = useState(false);
  const [sitePhotoUrl, setSitePhotoUrl] = useState<string | undefined>(undefined);
  const [sitePhotoDriveFileId, setSitePhotoDriveFileId] = useState<string | undefined>(undefined);
  const [sitePhotoDriveViewLink, setSitePhotoDriveViewLink] = useState<string | undefined>(undefined);
  const [sitePhotoFileName, setSitePhotoFileName] = useState<string | undefined>(undefined);
  const [sitePhotoMimeType, setSitePhotoMimeType] = useState<string | undefined>(undefined);
  const [isPartitionOpened, setIsPartitionOpened] = useState<boolean>(false);
  const [partitionOpenedAt, setPartitionOpenedAt] = useState<string>('');
  const [partitionOpenedBy, setPartitionOpenedBy] = useState<string>('');

  // Popup confirmation state
  const [submissionModalData, setSubmissionModalData] = useState<SubmissionData | null>(null);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);

  // Allow string/number progress inputs so new stores start blank instead of forced 0
  const [progressInputs, setProgressInputs] = useState<Record<keyof WorkProgress, string | number>>({
    electrical: '',
    hvac: '',
    sanitary: '',
    overallSystems: '',
    architectural: '',
  });

  useEffect(() => {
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
      setIsPartitionOpened(!!initialStore.isPartitionOpened);
      setPartitionOpenedAt(initialStore.partitionOpenedAt || '');
      setPartitionOpenedBy(initialStore.partitionOpenedBy || '');
      if (initialStore.reporterName) {
        setReporterName(initialStore.reporterName);
      }
      // Populate with latest stored data
      setProgressInputs({
        electrical: initialStore.progress.electrical ?? '',
        hvac: initialStore.progress.hvac ?? '',
        sanitary: initialStore.progress.sanitary ?? '',
        overallSystems: initialStore.progress.overallSystems ?? '',
        architectural: initialStore.progress.architectural ?? '',
      });
    } else {
      setSelectedBranch(branchId);
      setStoreName('');
      setUnitNo('');
      setZone('');
      setCategory('');
      setGrandOpeningDate('01/08/2026');
      setStatus('under_construction');
      setContractorName('');
      setContractorPhone('');
      setNotes('');
      setSitePhotoUrl(undefined);
      setSitePhotoDriveFileId(undefined);
      setSitePhotoDriveViewLink(undefined);
      setSitePhotoFileName(undefined);
      setSitePhotoMimeType(undefined);
      setIsPartitionOpened(false);
      setPartitionOpenedAt('');
      setPartitionOpenedBy('');
      setReporterName(currentUser?.name || 'สมชาย (เจ้าหน้าที่ OP)');
      // Blank for new stores
      setProgressInputs({
        electrical: '',
        hvac: '',
        sanitary: '',
        overallSystems: '',
        architectural: '',
      });
    }
    setReporterNameError(false);
  }, [initialStore, branchId, isOpen, currentUser]);

  const handleProgressInputChange = (field: keyof WorkProgress, rawValue: string) => {
    let parsed: string | number = rawValue;
    if (rawValue !== '') {
      const num = parseInt(rawValue, 10);
      parsed = isNaN(num) ? '' : Math.min(100, Math.max(0, num));
    }

    setProgressInputs((prev) => {
      const next = { ...prev, [field]: parsed };
      if (field === 'electrical' || field === 'hvac' || field === 'sanitary') {
        const eVal = typeof next.electrical === 'number' ? next.electrical : (parseInt(String(next.electrical)) || 0);
        const hVal = typeof next.hvac === 'number' ? next.hvac : (parseInt(String(next.hvac)) || 0);
        const sVal = typeof next.sanitary === 'number' ? next.sanitary : (parseInt(String(next.sanitary)) || 0);

        if (next.electrical === '' && next.hvac === '' && next.sanitary === '') {
          next.overallSystems = '';
        } else {
          next.overallSystems = Math.round((eVal + hVal + sVal) / 3);
        }
      }
      return next;
    });
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) return;

    if (!reporterName.trim()) {
      setReporterNameError(true);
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

    const branchObj = branches.find((b) => b.id === selectedBranch);

    const finalProgress: WorkProgress = {
      electrical: typeof progressInputs.electrical === 'number' ? progressInputs.electrical : (parseInt(String(progressInputs.electrical)) || 0),
      hvac: typeof progressInputs.hvac === 'number' ? progressInputs.hvac : (parseInt(String(progressInputs.hvac)) || 0),
      sanitary: typeof progressInputs.sanitary === 'number' ? progressInputs.sanitary : (parseInt(String(progressInputs.sanitary)) || 0),
      overallSystems: typeof progressInputs.overallSystems === 'number' ? progressInputs.overallSystems : (parseInt(String(progressInputs.overallSystems)) || 0),
      architectural: typeof progressInputs.architectural === 'number' ? progressInputs.architectural : (parseInt(String(progressInputs.architectural)) || 0),
    };

    if (initialStore) {
      updateStore(initialStore.id, {
        branchId: selectedBranch,
        storeName,
        unitNo,
        zone,
        category,
        grandOpeningDate,
        status,
        contractorName,
        contractorPhone,
        notes,
        progress: finalProgress,
        reporterName: reporterName.trim(),
        sitePhotoUrl,
        sitePhotoDriveFileId,
        sitePhotoDriveViewLink,
        sitePhotoFileName,
        sitePhotoMimeType,
        lastSubmittedAt: nowFormatted,
        isPartitionOpened,
        partitionOpenedAt: isPartitionOpened ? (partitionOpenedAt || nowFormatted) : undefined,
        partitionOpenedBy: isPartitionOpened ? (partitionOpenedBy || reporterName.trim() || currentUser?.name) : undefined,
      });
    } else {
      addStore({
        branchId: selectedBranch,
        storeName,
        unitNo,
        zone,
        category,
        grandOpeningDate,
        status,
        contractorName,
        contractorPhone,
        notes,
        progress: finalProgress,
        reporterName: reporterName.trim(),
        sitePhotoUrl,
        sitePhotoDriveFileId,
        sitePhotoDriveViewLink,
        sitePhotoFileName,
        sitePhotoMimeType,
        lastSubmittedAt: nowFormatted,
        isPartitionOpened,
        partitionOpenedAt: isPartitionOpened ? nowFormatted : undefined,
        partitionOpenedBy: isPartitionOpened ? (reporterName.trim() || currentUser?.name) : undefined,
        milestones: [
          { id: 'm1', title: 'ยื่นแบบแปลนระบบ', dueDate: '2026-07-01', completed: false },
          { id: 'm2', title: 'อนุมัติเข้าพื้นที่ตกแต่ง', dueDate: '2026-07-15', completed: false },
        ],
      });
    }

    setSubmissionModalData({
      submittedAt: nowFormatted,
      reporterName: reporterName.trim(),
      storeName,
      unitNo,
      branchCode: selectedBranch,
      branchNameTh: branchObj?.nameTh,
      grandOpeningDate,
      electricalProgress: finalProgress.electrical,
      hvacProgress: finalProgress.hvac,
      sanitaryProgress: finalProgress.sanitary,
      overallSystemsProgress: finalProgress.overallSystems,
      architecturalProgress: finalProgress.architectural,
      sitePhotoUrl,
    });
    setIsSubmissionModalOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-amber-500/20 border border-amber-500/40 rounded-xl flex items-center justify-center text-amber-400">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {initialStore ? `แก้ไขข้อมูลร้านค้า: ${initialStore.storeName}` : 'เพิ่มร้านค้าตกแต่งใหม่'}
            </h2>
            <p className="text-xs text-slate-400">
              แก้ไขชื่อร้านค้า, โซน/ชั้น, หมวดหมู่ธุรกิจ, เลขที่ Unit และติดตามความคืบหน้างานระบบ
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Branch & Store Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">เลือกสาขา</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} - {b.nameTh}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-amber-300 mb-1">
                ชื่อร้านค้า (Store Name) *
              </label>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="เช่น Vivo, Starbucks, Gentle Monster, Jaymart"
                className="w-full bg-slate-800 border border-amber-500/40 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold"
              />
            </div>
          </div>

          {/* Unit, Zone, Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">เลขที่ห้อง (Unit No.)</label>
              <input
                type="text"
                value={unitNo}
                onChange={(e) => setUnitNo(e.target.value)}
                placeholder="เช่น 101-102, G05, F08, 301A"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">ชั้น / โซน (Zone)</label>
              <input
                type="text"
                list="zone-suggestions"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="เช่น ชั้น G, ชั้น 1, ชั้น 2, Fashion Walk, Food Court"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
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
              <label className="block font-semibold text-slate-300 mb-1">ประเภท / หมวดหมู่ร้านค้า (Category)</label>
              <input
                type="text"
                list="category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="เช่น อาหารและเครื่องดื่ม, แฟชั่น, IT, บิวตี้"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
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

          {/* Grand Opening Date & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <DatePickerInput
                label="วัน Grand Opening (เลือกปฏิทิน Pickup Calendar)"
                value={grandOpeningDate}
                onChange={setGrandOpeningDate}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">สถานะโครงการ</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StoreStatus)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="drawing_review">ตรวจแบบ (Drawing Review)</option>
                <option value="under_construction">กำลังตกแต่ง (Under Construction)</option>
                <option value="ready_for_opening">พร้อมเปิดให้บริการ (Ready)</option>
                <option value="opened">เปิดให้บริการแล้ว (Opened)</option>
                <option value="delayed">ล่าช้ากว่าแผน (Delayed)</option>
              </select>
            </div>
          </div>

          {/* Partition Opened Toggle Card */}
          <div className={`p-3 rounded-xl border flex items-center justify-between transition ${
            isPartitionOpened 
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200' 
              : 'bg-slate-800/80 border-slate-700 text-slate-300'
          }`}>
            <div className="flex items-center space-x-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold ${
                isPartitionOpened ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-400'
              }`}>
                {isPartitionOpened ? <DoorOpen className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-xs font-bold text-white">สถานะเปิด Partition (หน้าร้าน)</p>
                <p className="text-[11px] text-slate-400">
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
                  const now = new Date().toLocaleString('th-TH', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  }) + ' น.';
                  setPartitionOpenedAt(now);
                  setPartitionOpenedBy(reporterName.trim() || currentUser?.name || 'เจ้าหน้าที่ OP');
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                isPartitionOpened
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black'
                  : 'bg-slate-700 hover:bg-emerald-600 hover:text-white text-slate-200'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" />
              <span>{isPartitionOpened ? '✓ เปิดแล้ว' : 'ร้านค้าเปิด Partition เรียบร้อย'}</span>
            </button>
          </div>

          {/* Initial Progress Inputs */}
          <div className="p-3 bg-slate-800/60 border border-slate-700/80 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-bold text-blue-400">ความก้าวหน้างานแต่ละระบบ (% Work Progress)</p>
              <span className="text-[10px] text-amber-400 font-medium">
                * งานระบบรวมคำนวณเฉลี่ยอัตโนมัติ (ไฟฟ้า + แอร์ + สุขาภิบาล)
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              <div>
                <label className="text-[11px] text-emerald-400 font-semibold block">ไฟฟ้า</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressInputs.electrical}
                  onChange={(e) => handleProgressInputChange('electrical', e.target.value)}
                  placeholder="—"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1 text-center font-bold text-white placeholder-slate-500 focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-cyan-400 font-semibold block">แอร์</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressInputs.hvac}
                  onChange={(e) => handleProgressInputChange('hvac', e.target.value)}
                  placeholder="—"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1 text-center font-bold text-white placeholder-slate-500 focus:ring-1 focus:ring-cyan-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-blue-400 font-semibold block">สุขาภิบาล</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressInputs.sanitary}
                  onChange={(e) => handleProgressInputChange('sanitary', e.target.value)}
                  placeholder="—"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1 text-center font-bold text-white placeholder-slate-500 focus:ring-1 focus:ring-blue-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-amber-400 font-semibold block">งานระบบรวม</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressInputs.overallSystems}
                  onChange={(e) => handleProgressInputChange('overallSystems', e.target.value)}
                  placeholder="—"
                  className="w-full bg-slate-900 border border-amber-500/50 rounded-lg p-1 text-center font-bold text-amber-300 placeholder-slate-500 focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] text-pink-400 font-semibold block">งานอาคาร</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressInputs.architectural}
                  onChange={(e) => handleProgressInputChange('architectural', e.target.value)}
                  placeholder="—"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1 text-center font-bold text-white placeholder-slate-500 focus:ring-1 focus:ring-pink-400"
                />
              </div>
            </div>
          </div>

          {/* Contractor & Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">ชื่อผู้รับเหมา/ผู้ติดต่อ</label>
              <input
                type="text"
                value={contractorName}
                onChange={(e) => setContractorName(e.target.value)}
                placeholder="เช่น บริษัท เอบีซี จำกัด"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">เบอร์โทรติดต่อ</label>
              <input
                type="text"
                value={contractorPhone}
                onChange={(e) => setContractorPhone(e.target.value)}
                placeholder="เช่น 081-234-5678"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Reporter Name & Photo Attachment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80">
            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center justify-between">
                <span>
                  ชื่อเจ้าหน้าที่ผู้แจ้ง / รายงาน <span className="text-rose-500 font-extrabold">*</span>
                </span>
                {reporterNameError && (
                  <span className="text-[10px] text-rose-400 font-bold">⚠️ จำเป็นต้องกรอก</span>
                )}
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => {
                  setReporterName(e.target.value);
                  if (e.target.value.trim()) setReporterNameError(false);
                }}
                placeholder="กรอกชื่อ-นามสกุล หรือชื่อเจ้าหน้าที่ OP..."
                className={`w-full bg-slate-800 text-white rounded-xl px-3 py-2 text-xs focus:outline-none transition ${
                  reporterNameError
                    ? 'border-2 border-rose-500 bg-rose-950/30 text-rose-100 ring-2 ring-rose-500/50'
                    : 'border border-slate-700 focus:ring-2 focus:ring-blue-500'
                }`}
              />
            </div>

            <div>
              <SitePhotoUploader
                value={sitePhotoUrl}
                onChange={setSitePhotoUrl}
                driveViewLink={sitePhotoDriveViewLink}
                fileName={sitePhotoFileName}
                mimeType={sitePhotoMimeType}
                storeNameHint={storeName}
                onFileUploaded={(meta) => {
                  if (meta) {
                    setSitePhotoDriveFileId(meta.driveFileId);
                    setSitePhotoDriveViewLink(meta.driveViewLink);
                    setSitePhotoFileName(meta.fileName);
                    setSitePhotoMimeType(meta.mimeType);
                  } else {
                    setSitePhotoDriveFileId(undefined);
                    setSitePhotoDriveViewLink(undefined);
                    setSitePhotoFileName(undefined);
                    setSitePhotoMimeType(undefined);
                  }
                }}
                label="แนบรูปถ่ายหน้างาน (.jpg, .png, .heic)"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุรายละเอียด เช่น กำลังติดตั้งฝ้าเพดาน หรือรออนุมัติแบบ..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกข้อมูลและส่งรายงาน</span>
            </button>
          </div>
        </form>
      </div>

      {/* Submission Confirmation Popup */}
      <SubmissionSuccessModal
        isOpen={isSubmissionModalOpen}
        onClose={() => {
          setIsSubmissionModalOpen(false);
          onClose();
        }}
        data={submissionModalData}
      />
    </div>
  );
};
