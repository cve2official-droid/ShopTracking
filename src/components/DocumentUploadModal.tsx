import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { DrawingDocument, DocumentCategory, DocumentStatus } from '../types';
import { 
  X, 
  UploadCloud, 
  FileText, 
  FileCheck2, 
  Building2, 
  Store, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck, 
  FileSpreadsheet, 
  FileCode, 
  FileQuestion,
  Sparkles
} from 'lucide-react';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStoreId?: string;
  initialBranchId?: string;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  onClose,
  initialStoreId,
  initialBranchId
}) => {
  const { stores, branches, currentUser, addDocument } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedBranch, setSelectedBranch] = useState<string>(
    initialBranchId || (currentUser?.role === 'branch_staff' && currentUser.branchId ? currentUser.branchId : (branches[0]?.id || 'CMA'))
  );
  
  const [selectedStoreId, setSelectedStoreId] = useState<string>(initialStoreId || '');
  const [customStoreName, setCustomStoreName] = useState<string>('');
  const [unitNo, setUnitNo] = useState<string>('');
  
  const [fileName, setFileName] = useState<string>('');
  const [fileType, setFileType] = useState<'pdf' | 'dwg' | 'doc' | 'sheet' | 'image' | 'other'>('pdf');
  const [fileSize, setFileSize] = useState<string>('');
  const [fileDataUrl, setFileDataUrl] = useState<string | undefined>(undefined);
  
  const [category, setCategory] = useState<DocumentCategory>('shop_drawing');
  const [status, setStatus] = useState<DocumentStatus>('pending_review');
  const [revision, setRevision] = useState<string>('Rev.01');
  
  const todayIso = new Date().toISOString().split('T')[0];
  const [uploadDate, setUploadDate] = useState<string>(todayIso);
  const [uploadedBy, setUploadedBy] = useState<string>(currentUser?.name || 'เจ้าหน้าที่ตรวจแบบ');
  const [notes, setNotes] = useState<string>('');
  const [inspectorComments, setInspectorComments] = useState<string>('');
  
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  // Filter stores based on selected branch
  const availableStores = stores.filter(s => s.branchId === selectedBranch);

  const handleStoreChange = (storeId: string) => {
    setSelectedStoreId(storeId);
    if (storeId) {
      const found = stores.find(s => s.id === storeId);
      if (found) {
        setUnitNo(found.unitNo || '');
      }
    }
  };

  const handleFileSelection = (file: File) => {
    setErrorMsg('');
    setFileName(file.name);

    // Format file size
    const bytes = file.size;
    let formattedSize = '0 KB';
    if (bytes >= 1024 * 1024) {
      formattedSize = `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      formattedSize = `${Math.round(bytes / 1024)} KB`;
    }
    setFileSize(formattedSize);

    // Detect file type
    const lowerName = file.name.toLowerCase();
    let detectedType: 'pdf' | 'dwg' | 'doc' | 'sheet' | 'image' | 'other' = 'other';

    if (lowerName.endsWith('.pdf')) {
      detectedType = 'pdf';
    } else if (lowerName.endsWith('.dwg') || lowerName.endsWith('.dxf')) {
      detectedType = 'dwg';
    } else if (lowerName.endsWith('.doc') || lowerName.endsWith('.docx')) {
      detectedType = 'doc';
    } else if (lowerName.endsWith('.xls') || lowerName.endsWith('.xlsx') || lowerName.endsWith('.csv')) {
      detectedType = 'sheet';
    } else if (lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.webp')) {
      detectedType = 'image';
    }
    setFileType(detectedType);

    // Read File as Data URL (for preview & direct browser download)
    // If under 25MB, read full Data URL
    if (bytes <= 25 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFileDataUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setFileDataUrl(undefined);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fileName) {
      setErrorMsg('กรุณาเลือกไฟล์ PDF หรือเอกสารตรวจแบบที่ต้องการอัปโหลด');
      return;
    }

    let finalStoreName = customStoreName.trim();
    let finalStoreId = selectedStoreId;

    if (selectedStoreId) {
      const storeObj = stores.find(s => s.id === selectedStoreId);
      if (storeObj) {
        finalStoreName = storeObj.storeName;
      }
    }

    if (!finalStoreName) {
      setErrorMsg('กรุณาเลือกร้านค้า หรือระบุชื่อร้านค้าสำหรับผูกกับเอกสารนี้');
      return;
    }

    // Format date DD/MM/YYYY
    const parts = uploadDate.split('-');
    const formattedUploadAt = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : uploadDate;

    // Category label map
    const categoryLabels: Record<DocumentCategory, string> = {
      shop_drawing: 'แบบ Shop Drawing (สถาปัตย์ & ดีไซน์)',
      mep_system: 'แบบงานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)',
      inspection_report: 'รายงานผลการตรวจแบบ (Inspection Report)',
      handover_permit: 'ใบอนุญาตเข้าตกแต่ง / สัญญาตรวจรับ',
      fire_safety: 'แบบระบบป้องกันอัคคีภัย & ความปลอดภัย',
      as_built: 'แบบ As-Built สรุปจบงาน',
      other: 'เอกสารตรวจแบบอื่นๆ'
    };

    addDocument({
      storeId: finalStoreId || `custom-${Date.now()}`,
      storeName: finalStoreName,
      branchId: selectedBranch,
      unitNo: unitNo.trim() || undefined,
      fileName: fileName.trim(),
      fileType,
      fileSize: fileSize || '1.0 MB',
      fileDataUrl,
      category,
      categoryLabel: categoryLabels[category],
      status,
      revision: revision.trim() || 'Rev.01',
      uploadedAt: formattedUploadAt,
      uploadedBy: uploadedBy.trim() || 'เจ้าหน้าที่ตรวจแบบ',
      notes: notes.trim(),
      inspectorComments: inspectorComments.trim() || undefined,
      approvalDate: status === 'approved' ? formattedUploadAt : undefined,
      approvedBy: status === 'approved' ? (currentUser?.name || 'Central Fit-Out Team') : undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border-2 border-amber-400/80 rounded-2xl shadow-2xl max-w-2xl w-full text-white overflow-hidden animate-fade-in my-8">
        
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-b border-amber-400/50 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md font-bold">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center space-x-2">
                <span>อัปโหลดไฟล์ตรวจแบบ & เอกสาร</span>
                <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-mono border border-amber-400/40">
                  PDF / CAD / DOCS
                </span>
              </h2>
              <p className="text-xs text-amber-200/80">
                จัดเก็บไฟล์แบบแปลน รายงานผลตรวจแบบ และใบอนุญาตเข้าพื้นที่
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          
          {errorMsg && (
            <div className="p-3 bg-rose-950/60 border border-rose-500/70 rounded-xl flex items-center space-x-2 text-rose-200 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Drag and Drop Zone */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              แนบไฟล์เอกสาร / แบบแปลน <span className="text-rose-400">*</span>
            </label>
            
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging 
                  ? 'border-amber-400 bg-amber-400/10 scale-[0.99]' 
                  : fileName 
                    ? 'border-emerald-400/70 bg-emerald-950/20' 
                    : 'border-slate-700 bg-slate-800/60 hover:bg-slate-800 hover:border-amber-400/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileSelection(e.target.files[0]);
                  }
                }}
              />

              {fileName ? (
                <div className="flex items-center justify-center space-x-3 text-left">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-300 shrink-0">
                    {fileType === 'pdf' && <FileText className="w-6 h-6 text-rose-400" />}
                    {fileType === 'dwg' && <FileCode className="w-6 h-6 text-blue-400" />}
                    {fileType === 'sheet' && <FileSpreadsheet className="w-6 h-6 text-emerald-400" />}
                    {fileType === 'doc' && <FileText className="w-6 h-6 text-indigo-400" />}
                    {fileType === 'image' && <Sparkles className="w-6 h-6 text-amber-400" />}
                    {fileType === 'other' && <FileQuestion className="w-6 h-6 text-slate-400" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-emerald-300 truncate max-w-sm">{fileName}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      ขนาด: <span className="font-mono text-slate-200 font-bold">{fileSize}</span> • ชนิดไฟล์: <span className="uppercase text-amber-300 font-mono font-bold">{fileType}</span>
                    </p>
                    <p className="text-[11px] text-emerald-400 font-medium mt-0.5 flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>พร้อมสำหรับอัปโหลดจัดเก็บในระบบ</span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-slate-700/60 border border-slate-600 flex items-center justify-center text-amber-400">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-200">
                    ลากไฟล์มาวางที่นี่ หรือ <span className="text-amber-400 underline underline-offset-2">คลิกเพื่อเลือกไฟล์</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    รองรับไฟล์ PDF, AutoCAD (.dwg), Word (.docx), Excel (.xlsx), รูปภาพ (.png, .jpg)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Grid Information Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            
            {/* Branch Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                สาขา <span className="text-rose-400">*</span>
              </label>
              <select
                value={selectedBranch}
                onChange={(e) => {
                  setSelectedBranch(e.target.value);
                  setSelectedStoreId('');
                }}
                disabled={currentUser?.role === 'branch_staff' && !!currentUser.branchId}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    [{b.code}] {b.nameTh}
                  </option>
                ))}
              </select>
            </div>

            {/* Store Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                เลือกร้านค้าในระบบ <span className="text-rose-400">*</span>
              </label>
              <select
                value={selectedStoreId}
                onChange={(e) => handleStoreChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="">-- เลือกร้านค้า ({availableStores.length} ร้าน) --</option>
                {availableStores.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.storeName} {s.unitNo ? `(ห้อง ${s.unitNo})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Store Name (If store not in dropdown) */}
            {!selectedStoreId && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-amber-300 mb-1">
                  หรือพิมพ์ระบุชื่อร้านค้า / โครงการใหม่
                </label>
                <input
                  type="text"
                  placeholder="เช่น สตาร์บัคส์, ซูเปอร์สปอร์ต หรือ โซน Common Area"
                  value={customStoreName}
                  onChange={(e) => setCustomStoreName(e.target.value)}
                  className="w-full bg-slate-800 border border-amber-500/50 rounded-xl px-3 py-2 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
            )}

            {/* Unit No */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                เลขที่ห้อง / ยูนิต (Unit No.)
              </label>
              <input
                type="text"
                placeholder="เช่น 101-103, G-15"
                value={unitNo}
                onChange={(e) => setUnitNo(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 font-mono"
              />
            </div>

            {/* Document Category */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                หมวดหมู่เอกสาร <span className="text-rose-400">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="shop_drawing">แบบ Shop Drawing (สถาปัตย์ & ดีไซน์)</option>
                <option value="mep_system">แบบงานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)</option>
                <option value="inspection_report">รายงานผลการตรวจแบบ (Inspection Checklist)</option>
                <option value="handover_permit">ใบอนุญาตเข้าตกแต่ง (Fit-Out Permit)</option>
                <option value="fire_safety">แบบระบบดับเพลิง & ป้องกันอัคคีภัย</option>
                <option value="as_built">แบบ As-Built สรุปจบงาน</option>
                <option value="other">เอกสารประกอบอื่นๆ</option>
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                สถานะการตรวจแบบ <span className="text-rose-400">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="pending_review">⏳ รอตรวจแบบ (Pending Review)</option>
                <option value="approved">✅ อนุมัติผ่านแล้ว (Approved)</option>
                <option value="rejected_revising">⚠️ ต้องแก้ไขแบบ (Reject / Revise)</option>
                <option value="acknowledged">📋 รับทราบ / เก็บเป็นหลักฐาน (Acknowledged)</option>
              </select>
            </div>

            {/* Revision */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                เวอร์ชัน / ครั้งที่ยื่น (Revision)
              </label>
              <input
                type="text"
                placeholder="เช่น Rev.01, Rev.02, Final"
                value={revision}
                onChange={(e) => setRevision(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400 font-mono font-bold"
              />
            </div>

            {/* Upload Date */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                วันที่ยื่น / ตรวจเอกสาร
              </label>
              <input
                type="date"
                value={uploadDate}
                onChange={(e) => setUploadDate(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>

            {/* Uploaded By */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                ผู้ยื่น / เจ้าหน้าที่ผู้ตรวจ
              </label>
              <input
                type="text"
                value={uploadedBy}
                onChange={(e) => setUploadedBy(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Description & Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              รายละเอียดแบบแปลน / ขอบเขตงาน
            </label>
            <textarea
              rows={2}
              placeholder="ระบุรายละเอียดแบบแปลน โซนพื้นที่ หรือสเปกงานตกแต่ง..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
          </div>

          {/* Inspector Comments */}
          <div>
            <label className="block text-xs font-bold text-amber-300 mb-1">
              ความเห็นผลการตรวจแบบ / ข้อกำหนดที่ต้องแก้ไข (Inspector Remarks)
            </label>
            <textarea
              rows={2}
              placeholder="ระบุข้อคิดเห็นสถาปนิก/วิศวกร หรือจุดที่ต้องปรับแก้ก่อนเข้าพื้นที่..."
              value={inspectorComments}
              onChange={(e) => setInspectorComments(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-amber-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg transition flex items-center space-x-1.5"
            >
              <UploadCloud className="w-4 h-4" />
              <span>บันทึกไฟล์เข้าสู่ระบบ</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
