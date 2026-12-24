import React, { useRef, useState } from 'react';
import {
  Upload,
  X,
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Cloud,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SUPPORTED_IMAGE_ACCEPT,
  formatFileSize,
  getMimeTypeForFile,
  isHeicFile,
} from '../services/googleDriveService';

export interface UploadedSitePhotoMeta {
  url: string;
  driveFileId?: string;
  driveViewLink?: string;
  fileName: string;
  mimeType: string;
}

interface SitePhotoUploaderProps {
  value?: string;
  onChange?: (dataUrl: string | undefined) => void;
  photoUrl?: string;
  onPhotoChange?: (dataUrl: string | undefined) => void;
  onFileUploaded?: (meta: UploadedSitePhotoMeta | null) => void;
  driveViewLink?: string;
  fileName?: string;
  mimeType?: string;
  label?: string;
  storeNameHint?: string;
}

export const SitePhotoUploader: React.FC<SitePhotoUploaderProps> = ({
  value,
  onChange,
  photoUrl,
  onPhotoChange,
  onFileUploaded,
  driveViewLink,
  fileName,
  mimeType,
  label = 'แนบรูปภาพหน้างานปัจจุบัน (.jpg, .png, .heic)',
  storeNameHint,
}) => {
  const { syncConfig, uploadFileToGoogleDrive } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | undefined>(fileName);
  const [localFileSize, setLocalFileSize] = useState<string | undefined>(undefined);
  const [localMimeType, setLocalMimeType] = useState<string | undefined>(mimeType);
  const [localDriveLink, setLocalDriveLink] = useState<string | undefined>(driveViewLink);
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const currentUrl = value ?? photoUrl;
  const emitChange = (nextUrl: string | undefined) => {
    onChange?.(nextUrl);
    onPhotoChange?.(nextUrl);
  };

  const activeFileName = localFileName || fileName;
  const activeMimeType = localMimeType || mimeType;
  const activeDriveLink = localDriveLink || driveViewLink;
  const isHeic = isHeicFile(activeFileName, activeMimeType);
  const canRenderImg = Boolean(currentUrl && !currentUrl.startsWith('https://drive.google.com/') && !imagePreviewError);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setImagePreviewError(false);

    const detectedMime = getMimeTypeForFile(file.name, file.type);
    const allowedExts = ['.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp'];
    const lowerName = file.name.toLowerCase();
    const isAllowed = allowedExts.some((ext) => lowerName.endsWith(ext)) || detectedMime.startsWith('image/');

    if (!isAllowed) {
      setUploadError('รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png, .heic, .heif และ .webp เท่านั้น');
      return;
    }

    setLocalFileName(file.name);
    setLocalFileSize(formatFileSize(file.size));
    setLocalMimeType(detectedMime);

    // Prepare local preview data URL (if not HEIC or browser can read it)
    const readAsDataUrl = () =>
      new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target?.result as string | undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });

    const localPreviewUrl = await readAsDataUrl();

    // If connected to Google Sheets & Drive, upload binary file directly to Drive
    if (syncConfig.isConnected) {
      setIsUploading(true);
      try {
        const prefix = storeNameHint ? `${storeNameHint.replace(/\s+/g, '_')}_` : '';
        const uploaded = await uploadFileToGoogleDrive(file, 'photos', {
          customFileName: `${prefix}${file.name}`,
          description: storeNameHint
            ? `รูปถ่ายหน้างานร้าน ${storeNameHint} (CPN Fit Out Tracker)`
            : 'รูปถ่ายหน้างาน (CPN Fit Out Tracker)',
        });

        if (uploaded) {
          setLocalDriveLink(uploaded.webViewLink);
          const previewOrLink =
            isHeicFile(file.name, detectedMime) ? uploaded.webViewLink : localPreviewUrl || uploaded.webViewLink;
          emitChange(previewOrLink);
          onFileUploaded?.({
            url: previewOrLink,
            driveFileId: uploaded.id,
            driveViewLink: uploaded.webViewLink,
            fileName: uploaded.name,
            mimeType: uploaded.mimeType,
          });
          setIsUploading(false);
          return;
        }
      } catch (err: any) {
        setUploadError(err.message || 'อัปโหลดไปยัง Google Drive ไม่สำเร็จ (บันทึกตัวอย่างชั่วคราวในเครื่อง)');
      } finally {
        setIsUploading(false);
      }
    }

    // Local preview fallback when Drive is not connected
    if (localPreviewUrl) {
      emitChange(localPreviewUrl);
      onFileUploaded?.({
        url: localPreviewUrl,
        fileName: file.name,
        mimeType: detectedMime,
      });
    }
  };

  const handleRemove = () => {
    emitChange(undefined);
    onFileUploaded?.(null);
    setLocalFileName(undefined);
    setLocalFileSize(undefined);
    setLocalMimeType(undefined);
    setLocalDriveLink(undefined);
    setImagePreviewError(false);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="font-semibold text-slate-600 text-xs flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>{label}</span>
        </label>
        {syncConfig.isConnected && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
            <Cloud className="w-2.5 h-2.5" />
            Drive Sync
          </span>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept={SUPPORTED_IMAGE_ACCEPT}
        className="hidden"
      />

      {uploadError && (
        <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {isUploading ? (
        <div className="w-full h-24 border-2 border-dashed border-emerald-400 rounded-xl bg-emerald-50/70 flex flex-col items-center justify-center p-3 text-center">
          <Loader2 className="w-5 h-5 text-emerald-600 animate-spin mb-1" />
          <span className="text-xs font-bold text-emerald-800">
            กำลังอัปโหลดไฟล์ไปยัง Google Drive...
          </span>
          <span className="text-[10px] text-emerald-600 truncate max-w-[240px]">
            {localFileName}
          </span>
        </div>
      ) : currentUrl ? (
        <div className="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-xs">
          {canRenderImg ? (
            <img
              src={currentUrl}
              alt="รูปถ่ายหน้างานปัจจุบัน"
              onError={() => setImagePreviewError(true)}
              className="w-full h-36 object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-28 px-4 flex flex-col items-center justify-center text-center bg-slate-100">
              <ImageIcon className="w-7 h-7 text-sky-600 mb-1" />
              <p className="text-xs font-bold text-slate-800 truncate max-w-full">
                {activeFileName || (isHeic ? 'ไฟล์รูปภาพ .HEIC' : 'ไฟล์รูปถ่ายหน้างาน')}
              </p>
              <p className="text-[10px] text-slate-500">
                {isHeic ? 'รูปแบบ HEIC (เปิดดูขนาดเต็มบน Google Drive)' : localFileSize || 'บันทึกใน Google Drive แล้ว'}
              </p>
            </div>
          )}

          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 p-2">
            {activeDriveLink && (
              <a
                href={activeDriveLink}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
              >
                <ExternalLink className="w-3.5 h-3.5" /> ดูใน Drive
              </a>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <Upload className="w-3.5 h-3.5" /> เปลี่ยน
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <X className="w-3.5 h-3.5" /> ลบ
            </button>
          </div>

          <div className="absolute bottom-2 left-2 bg-white/95 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-xs">
            <CheckCircle2 className="w-3 h-3" />
            <span>{activeDriveLink ? 'จัดเก็บบน Google Drive แล้ว' : 'แนบรูปถ่ายสำเร็จ'}</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-24 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl bg-slate-50 hover:bg-blue-50/40 transition flex flex-col items-center justify-center p-3 text-center cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-full bg-white border border-slate-200 group-hover:border-blue-300 text-slate-500 group-hover:text-blue-600 flex items-center justify-center transition mb-1">
            <Upload className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-900">
            คลิกเพื่อเลือกไฟล์รูปภาพ (.JPG, .PNG, .HEIC)
          </span>
          <span className="text-[10px] text-slate-500">
            {syncConfig.isConnected
              ? 'อัปโหลดจัดเก็บบน Google Drive และเชื่อมโยงกับ Google Sheets'
              : 'แนบภาพหน้างาน (เชื่อมต่อ Google Sheets เพื่อจัดเก็บบนคลาวด์)'}
          </span>
        </button>
      )}
    </div>
  );
};
