import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { DrawingDocument, DocumentStatus } from '../types';
import { getGoogleAccessToken } from '../services/firebaseAuth';
import {
  fetchDriveFileAsBlob,
  isHeicFile,
} from '../services/googleDriveService';
import {
  X,
  Download,
  FileText,
  FileCode,
  FileSpreadsheet,
  FileQuestion,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  Store,
  Calendar,
  User,
  Edit3,
  Save,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  Cloud,
  Loader2,
} from 'lucide-react';

interface DocumentPreviewModalProps {
  document: DrawingDocument | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  document: doc,
  onClose,
}) => {
  const { branches, updateDocument, deleteDocument, currentUser } = useApp();

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editStatus, setEditStatus] = useState<DocumentStatus>(doc?.status || 'pending_review');
  const [editRevision, setEditRevision] = useState<string>(doc?.revision || '');
  const [editInspectorComments, setEditInspectorComments] = useState<string>(
    doc?.inspectorComments || ''
  );
  const [editNotes, setEditNotes] = useState<string>(doc?.notes || '');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isDeleteInProgress, setIsDeleteInProgress] = useState<boolean>(false);

  const [drivePreviewUrl, setDrivePreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  useEffect(() => {
    setDrivePreviewUrl(null);
    setPreviewError(false);
    setIsDeleting(false);
    setIsEditing(false);

    if (!doc) return;
    if (doc.fileDataUrl) return;
    if (!doc.driveFileId) return;
    if (doc.fileType !== 'pdf' && doc.fileType !== 'image') return;
    if (isHeicFile(doc.fileName, doc.mimeType)) return;

    const token = getGoogleAccessToken();
    if (!token) return;

    let active = true;
    let objectUrl: string | null = null;
    setIsLoadingPreview(true);

    fetchDriveFileAsBlob(token, doc.driveFileId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setDrivePreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setPreviewError(true);
      })
      .finally(() => {
        if (active) setIsLoadingPreview(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc]);

  if (!doc) return null;

  const branchObj = branches.find((b) => b.id === doc.branchId);
  const previewSrc = doc.fileDataUrl || drivePreviewUrl;
  const isHeic = isHeicFile(doc.fileName, doc.mimeType);

  const handleSaveChanges = () => {
    updateDocument(doc.id, {
      status: editStatus,
      revision: editRevision,
      inspectorComments: editInspectorComments,
      notes: editNotes,
      approvalDate:
        editStatus === 'approved'
          ? doc.approvalDate || new Date().toLocaleDateString('en-GB')
          : undefined,
      approvedBy:
        editStatus === 'approved'
          ? doc.approvedBy || currentUser?.name || 'Central Engineer'
          : undefined,
    });
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setIsDeleteInProgress(true);
    try {
      await deleteDocument(doc.id, Boolean(doc.driveFileId));
      onClose();
    } finally {
      setIsDeleteInProgress(false);
    }
  };

  const handleDownload = async () => {
    if (doc.fileDataUrl) {
      const link = window.document.createElement('a');
      link.href = doc.fileDataUrl;
      link.download = doc.fileName;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      return;
    }

    if (doc.driveFileId) {
      const token = getGoogleAccessToken();
      if (token) {
        setIsDownloading(true);
        try {
          const blob = await fetchDriveFileAsBlob(token, doc.driveFileId);
          const url = URL.createObjectURL(blob);
          const link = window.document.createElement('a');
          link.href = url;
          link.download = doc.fileName;
          window.document.body.appendChild(link);
          link.click();
          window.document.body.removeChild(link);
          URL.revokeObjectURL(url);
          return;
        } catch {
          // Fall through to opening Drive link
        } finally {
          setIsDownloading(false);
        }
      }
      if (doc.driveDownloadLink || doc.driveViewLink) {
        const link = window.document.createElement('a');
        link.href = doc.driveDownloadLink || doc.driveViewLink!;
        link.target = '_blank';
        link.rel = 'noreferrer';
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
      }
      return;
    }

    const blob = new Blob(
      [
        `CENTRAL RETAIL & PROPERTY MANAGEMENT - DRAWING ARCHIVE\n` +
          `=======================================================\n` +
          `Document Name: ${doc.fileName}\n` +
          `Store: ${doc.storeName} (Unit: ${doc.unitNo || '-'})\n` +
          `Branch: [${doc.branchId}] ${branchObj?.nameTh || doc.branchId}\n` +
          `Category: ${doc.categoryLabel || doc.category}\n` +
          `Revision: ${doc.revision}\n` +
          `Status: ${doc.status}\n` +
          `Upload Date: ${doc.uploadedAt} ${doc.uploadedTime}\n` +
          `Uploader: ${doc.uploadedBy}\n` +
          `Notes: ${doc.notes}\n` +
          `Inspector Comments: ${doc.inspectorComments || '-'}\n`,
      ],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = doc.fileName.endsWith('.txt') ? doc.fileName : `${doc.fileName}.txt`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: DocumentStatus) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 text-xs font-bold font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>อนุมัติผ่านแล้ว (Approved)</span>
          </span>
        );
      case 'pending_review':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-400/50 text-xs font-bold font-mono">
            <Clock className="w-3.5 h-3.5" />
            <span>รอตรวจแบบ (Pending Review)</span>
          </span>
        );
      case 'rejected_revising':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-400/50 text-xs font-bold font-mono">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>ต้องแก้ไขแบบ (Reject / Revise)</span>
          </span>
        );
      case 'acknowledged':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-500/20 text-slate-300 border border-slate-400/50 text-xs font-bold font-mono">
            <Tag className="w-3.5 h-3.5" />
            <span>รับทราบ / บันทึกประวัติ</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl shadow-2xl max-w-4xl w-full text-white overflow-hidden animate-fade-in my-6 flex flex-col max-h-[92vh]">
        {/* Header Bar */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-slate-700 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/50 flex items-center justify-center text-blue-400 shrink-0">
              {doc.fileType === 'pdf' && <FileText className="w-5 h-5 text-rose-400" />}
              {doc.fileType === 'dwg' && <FileCode className="w-5 h-5 text-blue-400" />}
              {doc.fileType === 'sheet' && <FileSpreadsheet className="w-5 h-5 text-emerald-400" />}
              {doc.fileType === 'doc' && <FileText className="w-5 h-5 text-indigo-400" />}
              {doc.fileType === 'image' && <Sparkles className="w-5 h-5 text-amber-400" />}
              {doc.fileType === 'other' && <FileQuestion className="w-5 h-5 text-slate-400" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white truncate">
                  {doc.fileName}
                </h2>
                {doc.driveFileId && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold shrink-0">
                    <Cloud className="w-3 h-3" />
                    Google Drive
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                <span className="font-bold text-amber-300">{doc.storeName}</span>
                <span>•</span>
                <span>
                  [{doc.branchId}] {branchObj?.nameTh}
                </span>
                <span>•</span>
                <span className="font-mono text-emerald-400 font-bold">{doc.revision}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {doc.driveViewLink && (
              <a
                href={doc.driveViewLink}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-emerald-300 font-bold text-xs shadow transition flex items-center space-x-1.5"
                title="เปิดไฟล์ใน Google Drive"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">เปิดใน Drive</span>
              </a>
            )}
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow transition flex items-center space-x-1.5 disabled:opacity-60"
              title="ดาวน์โหลดไฟล์ลงเครื่อง"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">ดาวน์โหลด</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left / Center Preview Pane */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center min-h-[280px] sm:min-h-[340px] relative overflow-hidden">
              {isLoadingPreview ? (
                <div className="flex flex-col items-center gap-2 text-emerald-300 text-xs">
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <span>กำลังโหลดตัวอย่างไฟล์จาก Google Drive...</span>
                </div>
              ) : doc.fileType === 'image' && previewSrc && !isHeic && !previewError ? (
                <img
                  src={previewSrc}
                  alt={doc.fileName}
                  onError={() => setPreviewError(true)}
                  className="max-h-[340px] w-auto object-contain rounded-lg shadow-md"
                />
              ) : doc.fileType === 'pdf' && previewSrc ? (
                <iframe
                  src={previewSrc}
                  title={doc.fileName}
                  className="w-full h-[360px] rounded-lg border border-slate-800 bg-white"
                />
              ) : (
                <div className="text-center p-6 space-y-3 w-full">
                  <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-slate-700 flex items-center justify-center shadow-xl">
                    {doc.fileType === 'pdf' && <FileText className="w-10 h-10 text-rose-500" />}
                    {doc.fileType === 'dwg' && <FileCode className="w-10 h-10 text-cyan-400" />}
                    {doc.fileType === 'sheet' && (
                      <FileSpreadsheet className="w-10 h-10 text-emerald-400" />
                    )}
                    {doc.fileType === 'doc' && <FileText className="w-10 h-10 text-indigo-400" />}
                    {doc.fileType === 'image' && <Sparkles className="w-10 h-10 text-amber-400" />}
                    {doc.fileType === 'other' && (
                      <FileQuestion className="w-10 h-10 text-slate-400" />
                    )}
                  </div>

                  <div>
                    <span className="inline-block uppercase px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 font-mono text-xs font-black text-amber-300">
                      {isHeic ? 'HEIC IMAGE' : `${doc.fileType.toUpperCase()} FILE`}
                    </span>
                    <p className="text-xs text-slate-400 mt-2 font-mono">
                      ขนาดไฟล์: {doc.fileSize} • ชนิด: {doc.mimeType || doc.fileType}
                    </p>
                    {isHeic && (
                      <p className="text-xs text-amber-300/90 mt-1">
                        เบราว์เซอร์บางรุ่นไม่รองรับการแสดงไฟล์ .HEIC โดยตรง กรุณากดเปิดใน Google Drive หรือดาวน์โหลด
                      </p>
                    )}
                  </div>

                  <div className="w-full p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl text-left space-y-1.5 text-[11px] font-mono text-slate-300">
                    <div className="flex justify-between border-b border-slate-800 pb-1 text-slate-400">
                      <span>FILE ARCHIVE SPECIFICATION</span>
                      <span className="text-amber-400">{doc.revision}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-slate-500">Store:</span>{' '}
                        <span className="font-bold text-white">{doc.storeName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Unit:</span>{' '}
                        <span className="font-bold text-amber-300">{doc.unitNo || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Branch:</span>{' '}
                        <span className="font-bold text-white">{doc.branchId}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Storage:</span>{' '}
                        <span className="font-bold text-emerald-300">
                          {doc.driveFileId ? 'Google Drive' : 'Metadata'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    {doc.driveViewLink && (
                      <a
                        href={doc.driveViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition flex items-center space-x-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>เปิดดูใน Google Drive</span>
                      </a>
                    )}
                    <button
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition flex items-center space-x-2"
                    >
                      <Download className="w-4 h-4" />
                      <span>ดาวน์โหลดไฟล์ต้นฉบับ ({doc.fileSize})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Description & Scope */}
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-blue-400" />
                <span>รายละเอียด & ขอบเขตแบบแปลน</span>
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                {doc.notes || 'ไม่มีรายละเอียดเพิ่มเติม'}
              </p>
            </div>
          </div>

          {/* Right Sidebar Inspection Details */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>ผลการตรวจแบบ & สถานะ</span>
                </h3>

                {!isEditing ? (
                  <button
                    onClick={() => {
                      setEditStatus(doc.status);
                      setEditRevision(doc.revision);
                      setEditInspectorComments(doc.inspectorComments || '');
                      setEditNotes(doc.notes);
                      setIsEditing(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-amber-300 text-[11px] font-bold transition flex items-center space-x-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>แก้ไขผลตรวจ</span>
                  </button>
                ) : (
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-[11px]"
                    >
                      ยกเลิก
                    </button>
                    <button
                      onClick={handleSaveChanges}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] flex items-center space-x-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>บันทึก</span>
                    </button>
                  </div>
                )}
              </div>

              {!isEditing ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] text-slate-400 mb-1">สถานะปัจจุบัน:</p>
                    {getStatusBadge(doc.status)}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block">Revision:</span>
                      <span className="font-bold text-amber-300 font-mono text-sm">
                        {doc.revision}
                      </span>
                    </div>
                    <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 block">หมวดหมู่:</span>
                      <span className="font-bold text-white text-xs truncate block">
                        {doc.categoryLabel || doc.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900/90 rounded-lg border border-amber-500/30 space-y-1">
                    <p className="text-[11px] font-bold text-amber-300">
                      ความคิดเห็นผู้ตรวจแบบ (Inspector Remarks):
                    </p>
                    <p className="text-xs text-slate-200 whitespace-pre-wrap">
                      {doc.inspectorComments || '— ยังไม่มีข้อเสนอแนะเพิ่มเติม —'}
                    </p>
                  </div>

                  {doc.approvalDate && (
                    <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-xs space-y-0.5 text-emerald-200">
                      <p className="font-bold text-emerald-300 flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>อนุมัติแบบอย่างเป็นทางการแล้ว</span>
                      </p>
                      <p className="text-[11px] text-emerald-300/80">
                        ผู้อนุมัติ: {doc.approvedBy || 'Central Fit-Out Committee'}
                      </p>
                      <p className="text-[10px] font-mono text-emerald-400">
                        วันที่อนุมัติ: {doc.approvalDate}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      ปรับเปลี่ยนสถานะ
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as DocumentStatus)}
                      className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-xs font-bold text-white focus:ring-1 focus:ring-amber-400"
                    >
                      <option value="pending_review">รอตรวจแบบ (Pending Review)</option>
                      <option value="approved">อนุมัติผ่านแล้ว (Approved)</option>
                      <option value="rejected_revising">ต้องแก้ไขแบบ (Reject / Revise)</option>
                      <option value="acknowledged">รับทราบ / บันทึกประวัติ (Acknowledged)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      ครั้งที่ยื่น (Revision)
                    </label>
                    <input
                      type="text"
                      value={editRevision}
                      onChange={(e) => setEditRevision(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-xs font-bold text-amber-300 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-amber-300 mb-1">
                      ข้อเสนอแนะ / ความเห็นผลตรวจ
                    </label>
                    <textarea
                      rows={3}
                      value={editInspectorComments}
                      onChange={(e) => setEditInspectorComments(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-xs text-white placeholder-slate-500"
                      placeholder="ระบุข้อแนะนำ หรือจุดที่ต้องแก้ไข..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Meta Information List */}
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 space-y-2.5 text-xs">
              <h4 className="font-bold text-slate-300 border-b border-slate-700 pb-1.5">
                ข้อมูลบันทึกในระบบ (Audit Trail)
              </h4>

              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  <span>วันที่อัปโหลด:</span>
                </span>
                <span className="font-mono font-bold text-white">
                  {doc.uploadedAt} {doc.uploadedTime}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400 flex items-center space-x-1">
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>ผู้บันทึกไฟล์:</span>
                </span>
                <span className="font-medium text-white">{doc.uploadedBy}</span>
              </div>

              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Building2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>สาขา:</span>
                </span>
                <span className="font-bold text-amber-300">
                  [{doc.branchId}] {branchObj?.nameTh}
                </span>
              </div>

              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-400 flex items-center space-x-1">
                  <Store className="w-3.5 h-3.5 text-pink-400" />
                  <span>ร้านค้า / ยูนิต:</span>
                </span>
                <span className="font-bold text-white">
                  {doc.storeName} ({doc.unitNo || 'ไม่ระบุห้อง'})
                </span>
              </div>

              {doc.driveFileId && (
                <div className="flex justify-between items-center text-slate-300 pt-1.5 border-t border-slate-700/70">
                  <span className="text-slate-400 flex items-center space-x-1">
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Drive File ID:</span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300 truncate max-w-[160px]">
                    {doc.driveFileId}
                  </span>
                </div>
              )}
            </div>

            {/* Delete Action with Explicit User Confirmation */}
            <div className="pt-1">
              {!isDeleting ? (
                <button
                  onClick={() => setIsDeleting(true)}
                  className="w-full py-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 border border-rose-500/20 text-xs font-bold transition flex items-center justify-center space-x-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบเอกสารนี้ออกจากระบบ</span>
                </button>
              ) : (
                <div className="p-3 bg-rose-950/80 border border-rose-500/60 rounded-xl space-y-2 text-center">
                  <p className="text-xs text-rose-200 font-bold">
                    ยืนยันการลบไฟล์ &ldquo;{doc.fileName}&rdquo;
                    {doc.driveFileId ? ' ออกจาก Google Drive และ Google Sheets' : ' ออกจากระบบ'}
                    หรือไม่?
                  </p>
                  <div className="flex justify-center space-x-2">
                    <button
                      onClick={() => setIsDeleting(false)}
                      disabled={isDeleteInProgress}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-300 disabled:opacity-50"
                    >
                      ยกเลิก
                    </button>
                    <button
                      onClick={handleDelete}
                      disabled={isDeleteInProgress}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-500 rounded-lg text-xs font-bold text-white shadow flex items-center gap-1 disabled:opacity-60"
                    >
                      {isDeleteInProgress && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>ยืนยันลบถาวร</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
