import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { DocumentCategory, DocumentStatus } from '../types';
import {
  SUPPORTED_FILE_ACCEPT,
  detectAppFileType,
  formatFileSize,
  getMimeTypeForFile,
  isHeicFile,
} from '../services/googleDriveService';
import {
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileCode,
  FileQuestion,
  Sparkles,
  Loader2,
  Cloud,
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
  initialBranchId,
}) => {
  const { stores, branches, currentUser, addDocument, syncConfig, uploadFileToGoogleDrive } =
    useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedBranch, setSelectedBranch] = useState<string>(
    initialBranchId ||
      (currentUser?.role === 'branch_staff' && currentUser.branchId
        ? currentUser.branchId
        : branches[0]?.id || 'CMA')
  );

  const [selectedStoreId, setSelectedStoreId] = useState<string>(initialStoreId || '');
  const [customStoreName, setCustomStoreName] = useState<string>('');
  const [unitNo, setUnitNo] = useState<string>('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileType, setFileType] = useState<'pdf' | 'dwg' | 'doc' | 'sheet' | 'image' | 'other'>(
    'pdf'
  );
  const [mimeType, setMimeType] = useState<string>('application/pdf');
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
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const availableStores = stores.filter((s) => s.branchId === selectedBranch);

  const handleStoreChange = (storeId: string) => {
    setSelectedStoreId(storeId);
    if (storeId) {
      const found = stores.find((s) => s.id === storeId);
      if (found) {
        setUnitNo(found.unitNo || '');
      }
    }
  };

  const handleFileSelection = (file: File) => {
    setErrorMsg('');
    setSelectedFile(file);
    setFileName(file.name);
    setFileSize(formatFileSize(file.size));

    const detectedType = detectAppFileType(file.name);
    const detectedMime = getMimeTypeForFile(file.name, file.type);
    setFileType(detectedType);
    setMimeType(detectedMime);

    // Read small/medium non-HEIC files as Data URL for instant local preview
    if (file.size <= 15 * 1024 * 1024 && !isHeicFile(file.name, detectedMime)) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fileName) {
      setErrorMsg('กรุณาเลือกไฟล์ .pdf, .jpg, .png, .heic หรือเอกสารที่ต้องการอัปโหลด');
      return;
    }

    let finalStoreName = customStoreName.trim();
    const finalStoreId = selectedStoreId;

    if (selectedStoreId) {
      const storeObj = stores.find((s) => s.id === selectedStoreId);
      if (storeObj) {
        finalStoreName = storeObj.storeName;
      }
    }

    if (!finalStoreName) {
      setErrorMsg('กรุณาเลือกร้านค้า หรือระบุชื่อร้านค้าสำหรับผูกกับเอกสารนี้');
      return;
    }

    const parts = uploadDate.split('-');
    const formattedUploadAt = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : uploadDate;

    const categoryLabels: Record<DocumentCategory, string> = {
      shop_drawing: 'แบบ Shop Drawing (สถาปัตย์ & ดีไซน์)',
      mep_system: 'แบบงานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)',
      inspection_report: 'รายงานผลการตรวจแบบ (Inspection Report)',
      handover_permit: 'ใบอนุญาตเข้าตกแต่ง / สัญญาตรวจรับ',
      fire_safety: 'แบบระบบป้องกันอัคคีภัย & ความปลอดภัย',
      as_built: 'แบบ As-Built สรุปจบงาน',
      other: 'เอกสารตรวจแบบอื่นๆ',
    };

    let driveFileId: string | undefined;
    let driveViewLink: string | undefined;
    let driveDownloadLink: string | undefined;
    let finalMimeType = mimeType;

    // Upload real binary file to Google Drive when connected
    if (selectedFile && syncConfig.isConnected) {
      setIsUploading(true);
      try {
        const uploaded = await uploadFileToGoogleDrive(selectedFile, 'documents', {
          description: `[${selectedBranch}] ${finalStoreName} (${revision}) - ${categoryLabels[category]}`,
        });
        if (uploaded) {
          driveFileId = uploaded.id;
          driveViewLink = uploaded.webViewLink;
          driveDownloadLink = uploaded.webContentLink;
          finalMimeType = uploaded.mimeType;
        }
      } catch (err: any) {
        setIsUploading(false);
        setErrorMsg(
          err.message ||
            'อัปโหลดไฟล์ไปยัง Google Drive ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อ Google แล้วลองใหม่'
        );
        return;
      } finally {
        setIsUploading(false);
      }
    }

    addDocument({
      storeId: finalStoreId || `custom-${Date.now()}`,
      storeName: finalStoreName,
      branchId: selectedBranch,
      unitNo: unitNo.trim() || undefined,
      fileName: fileName.trim(),
      fileType,
      fileSize: fileSize || '1.0 MB',
      fileDataUrl,
      mimeType: finalMimeType,
      driveFileId,
      driveViewLink,
      driveDownloadLink,
      category,
      categoryLabel: categoryLabels[category],
      status,
      revision: revision.trim() || 'Rev.01',
      uploadedAt: formattedUploadAt,
      uploadedBy: uploadedBy.trim() || 'เจ้าหน้าที่ตรวจแบบ',
      notes: notes.trim(),
      inspectorComments: inspectorComments.trim() || undefined,
      approvalDate: status === 'approved' ? formattedUploadAt : undefined,
      approvedBy:
        status === 'approved' ? currentUser?.name || 'Central Fit-Out Team' : undefined,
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
              <h2 className="text-base sm:text-lg font-black text-white flex items-center flex-wrap gap-2">
                <span>อัปโหลดไฟล์ตรวจแบบ & เอกสาร</span>
                <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-mono border border-amber-400/40">
                  .PDF / .JPG / .PNG / .HEIC
                </span>
              </h2>
              <p className="text-xs text-amber-200/80">
                {syncConfig.isConnected
                  ? 'จัดเก็บไฟล์จริงบน Google Drive และบันทึกลิงก์ลง Google Sheets อัตโนมัติ'
                  : 'เชื่อมต่อ Google Sheets เพื่อจัดเก็บไฟล์จริงบน Google Drive แบบออนไลน์'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition disabled:opacity-50"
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

          {/* Storage Destination Indicator */}
          <div
            className={`px-3.5 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
              syncConfig.isConnected
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-slate-800/70 border-slate-700 text-slate-300'
            }`}
          >
            <span className="flex items-center space-x-2">
              <Cloud
                className={`w-4 h-4 shrink-0 ${
                  syncConfig.isConnected ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <span>
                {syncConfig.isConnected
                  ? `เชื่อมต่อ Google Sheets & Google Drive แล้ว (${syncConfig.userEmail})`
                  : 'ยังไม่ได้เชื่อมต่อ Google Sheets / Drive — ไฟล์จะถูกบันทึกไว้ในเครื่องชั่วคราว'}
              </span>
            </span>
          </div>

          {/* Drag and Drop Zone */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              แนบไฟล์เอกสาร / รูปภาพหน้างาน <span className="text-rose-400">*</span>
            </label>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !isUploading && fileInputRef.current?.click()}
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
                accept={SUPPORTED_FILE_ACCEPT}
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
                    <p className="text-sm font-bold text-emerald-300 truncate max-w-sm">
                      {fileName}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      ขนาด:{' '}
                      <span className="font-mono text-slate-200 font-bold">{fileSize}</span> •
                      ชนิด:{' '}
                      <span className="text-amber-300 font-mono font-bold">{mimeType}</span>
                    </p>
                    <p className="text-[11px] text-emerald-400 font-medium mt-0.5 flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {syncConfig.isConnected
                          ? 'พร้อมอัปโหลดไปยัง Google Drive และเชื่อมโยงกับ Google Sheets'
                          : 'พร้อมบันทึกในเครื่อง'}
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-slate-700/60 border border-slate-600 flex items-center justify-center text-amber-400">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-200">
                    ลากไฟล์มาวางที่นี่ หรือ{' '}
                    <span className="text-amber-400 underline underline-offset-2">
                      คลิกเพื่อเลือกไฟล์
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    รองรับไฟล์ .pdf, .jpg, .png, .heic รวมถึง AutoCAD (.dwg), Word (.docx), Excel (.xlsx)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Grid Information Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.code}] {b.nameTh}
                  </option>
                ))}
              </select>
            </div>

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
                {availableStores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.storeName} {s.unitNo ? `(ห้อง ${s.unitNo})` : ''}
                  </option>
                ))}
              </select>
            </div>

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

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                สถานะการตรวจแบบ <span className="text-rose-400">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-amber-400"
              >
                <option value="pending_review">รอตรวจแบบ (Pending Review)</option>
                <option value="approved">อนุมัติผ่านแล้ว (Approved)</option>
                <option value="rejected_revising">ต้องแก้ไขแบบ (Reject / Revise)</option>
                <option value="acknowledged">รับทราบ / เก็บเป็นหลักฐาน (Acknowledged)</option>
              </select>
            </div>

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
              disabled={isUploading}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg transition flex items-center space-x-1.5 disabled:opacity-60"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังอัปโหลดไปยัง Google Drive...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>
                    {syncConfig.isConnected
                      ? 'อัปโหลดเข้า Google Drive & Sheets'
                      : 'บันทึกไฟล์เข้าสู่ระบบ'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
