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
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SitePhotoItem } from '../types';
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
  // Multi-photo support (e.g. maxPhotos={6})
  photos?: SitePhotoItem[];
  onPhotosChange?: (photos: SitePhotoItem[]) => void;
  maxPhotos?: number;
  theme?: 'light' | 'dark' | 'emerald' | 'minimal_orange';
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
  photos,
  onPhotosChange,
  maxPhotos = 1,
  theme = 'light',
}) => {
  const isDark = theme === 'dark';
  const isMinimalOrange = theme === 'minimal_orange';
  const { syncConfig, uploadFileToGoogleDrive } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | undefined>(fileName);
  const [localFileSize, setLocalFileSize] = useState<string | undefined>(undefined);
  const [localMimeType, setLocalMimeType] = useState<string | undefined>(mimeType);
  const [localDriveLink, setLocalDriveLink] = useState<string | undefined>(driveViewLink);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [failedThumbIndices, setFailedThumbIndices] = useState<Record<number, boolean>>({});

  const isMultiMode = Boolean(onPhotosChange && maxPhotos > 1);
  const multiPhotos: SitePhotoItem[] = photos || [];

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

  const readFileAsDataUrl = (file: File) =>
    new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target?.result as string | undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });

  const handleMultiFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles: File[] = e.target.files ? Array.from<File>(e.target.files) : [];
    if (selectedFiles.length === 0 || !onPhotosChange) return;

    setUploadError(null);

    const remainingSlots = Math.max(0, maxPhotos - multiPhotos.length);
    if (remainingSlots <= 0) {
      setUploadError(`แนบรูปถ่ายได้ไม่เกิน ${maxPhotos} รูป กรุณาลบรูปเดิมก่อนเพิ่มใหม่`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const allowedExts = ['.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp'];
    const validFiles: File[] = [];
    for (const file of selectedFiles) {
      const detectedMime = getMimeTypeForFile(file.name, file.type);
      const lowerName = file.name.toLowerCase();
      const isAllowed =
        allowedExts.some((ext) => lowerName.endsWith(ext)) || detectedMime.startsWith('image/');
      if (!isAllowed) {
        setUploadError('รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png, .heic, .heif และ .webp เท่านั้น');
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > remainingSlots) {
      setUploadError(`แนบรูปถ่ายได้สูงสุด ${maxPhotos} รูป (เพิ่มได้อีก ${remainingSlots} รูป)`);
    }

    const filesToProcess = validFiles.slice(0, remainingSlots);
    if (filesToProcess.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    const addedPhotos: SitePhotoItem[] = [];

    try {
      for (const file of filesToProcess) {
        const detectedMime = getMimeTypeForFile(file.name, file.type);
        setLocalFileName(file.name);
        const localPreviewUrl = await readFileAsDataUrl(file);

        if (syncConfig.isConnected) {
          try {
            const prefix = storeNameHint ? `${storeNameHint.replace(/\s+/g, '_')}_` : '';
            const uploaded = await uploadFileToGoogleDrive(file, 'photos', {
              customFileName: `${prefix}${file.name}`,
              description: storeNameHint
                ? `รูปถ่ายหน้างานร้าน ${storeNameHint} (CPN Fit Out Tracker)`
                : 'รูปถ่ายหน้างาน (CPN Fit Out Tracker)',
            });

            if (uploaded) {
              const previewOrLink = isHeicFile(file.name, detectedMime)
                ? uploaded.webViewLink
                : localPreviewUrl || uploaded.webViewLink;
              addedPhotos.push({
                url: previewOrLink,
                driveFileId: uploaded.id,
                driveViewLink: uploaded.webViewLink,
                fileName: uploaded.name,
                mimeType: uploaded.mimeType,
              });
              continue;
            }
          } catch (err: any) {
            setUploadError(
              err.message || 'อัปโหลดบางไฟล์ไปยัง Google Drive ไม่สำเร็จ (บันทึกตัวอย่างชั่วคราวในเครื่อง)'
            );
          }
        }

        if (localPreviewUrl) {
          addedPhotos.push({
            url: localPreviewUrl,
            fileName: file.name,
            mimeType: detectedMime,
          });
        }
      }

      if (addedPhotos.length > 0) {
        const nextList = [...multiPhotos, ...addedPhotos].slice(0, maxPhotos);
        onPhotosChange(nextList);
        const first = nextList[0];
        if (first) {
          emitChange(first.url);
          onFileUploaded?.({
            url: first.url,
            driveFileId: first.driveFileId,
            driveViewLink: first.driveViewLink,
            fileName: first.fileName || 'photo',
            mimeType: first.mimeType || 'image/jpeg',
          });
        }
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveMulti = (indexToRemove: number) => {
    if (!onPhotosChange) return;
    const nextList = multiPhotos.filter((_, idx) => idx !== indexToRemove);
    setFailedThumbIndices({});
    setUploadError(null);
    onPhotosChange(nextList);

    if (nextList.length > 0) {
      const first = nextList[0];
      emitChange(first.url);
      onFileUploaded?.({
        url: first.url,
        driveFileId: first.driveFileId,
        driveViewLink: first.driveViewLink,
        fileName: first.fileName || 'photo',
        mimeType: first.mimeType || 'image/jpeg',
      });
    } else {
      emitChange(undefined);
      onFileUploaded?.(null);
    }
  };

  const handleSingleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const localPreviewUrl = await readFileAsDataUrl(file);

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

    if (localPreviewUrl) {
      emitChange(localPreviewUrl);
      onFileUploaded?.({
        url: localPreviewUrl,
        fileName: file.name,
        mimeType: detectedMime,
      });
    }
  };

  const handleRemoveSingle = () => {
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

  // Multi-photo UI (e.g. up to 6 photos)
  if (isMultiMode) {
    const canAddMore = multiPhotos.length < maxPhotos;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            className={`font-bold text-xs flex items-center gap-1.5 min-w-0 ${
              isMinimalOrange ? 'text-sky-950' : 'font-semibold text-emerald-950'
            }`}
          >
            <ImageIcon
              className={`w-3.5 h-3.5 shrink-0 ${
                isMinimalOrange ? 'text-emerald-600' : 'text-emerald-600'
              }`}
            />
            <span className="truncate">{label}</span>
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${
                isMinimalOrange
                  ? multiPhotos.length >= maxPhotos
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-white text-sky-800 border-orange-300'
                  : multiPhotos.length >= maxPhotos
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {multiPhotos.length}/{maxPhotos} รูป
            </span>
            {syncConfig.isConnected && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                <Cloud className="w-2.5 h-2.5" />
                Drive
              </span>
            )}
          </div>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleMultiFileSelect}
          accept={SUPPORTED_IMAGE_ACCEPT}
          multiple
          className="hidden"
        />

        {uploadError && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {multiPhotos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {multiPhotos.map((item, idx) => {
              const itemIsHeic = isHeicFile(item.fileName, item.mimeType);
              const showImg = Boolean(
                item.url && !item.url.startsWith('https://drive.google.com/') && !failedThumbIndices[idx]
              );
              return (
                <div
                  key={`${item.fileName || 'photo'}-${idx}`}
                  className={`relative group aspect-[4/3] rounded-xl overflow-hidden border ${
                    isMinimalOrange
                      ? 'border-orange-300 bg-white'
                      : 'border-emerald-200 bg-emerald-50/40'
                  }`}
                >
                  {showImg ? (
                    <img
                      src={item.url}
                      alt={item.fileName || `รูปหน้างาน ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedThumbIndices((prev) => ({ ...prev, [idx]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full p-1.5 flex flex-col items-center justify-center text-center ${
                        isMinimalOrange ? 'bg-sky-50/70' : 'bg-emerald-50/60'
                      }`}
                    >
                      <ImageIcon className="w-5 h-5 text-emerald-600 mb-0.5" />
                      <span className="text-[9px] font-bold text-slate-700 truncate max-w-full">
                        {item.fileName || (itemIsHeic ? '.HEIC' : `รูปที่ ${idx + 1}`)}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-1 left-1 bg-slate-900/75 text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded">
                    {idx + 1}
                  </span>

                  <div className="absolute top-1 right-1 flex items-center gap-1">
                    {item.driveViewLink && (
                      <a
                        href={item.driveViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="w-5 h-5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center"
                        title="เปิดดูบน Google Drive"
                      >
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMulti(idx)}
                      className="w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                      title="ลบรูปนี้"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}

            {canAddMore && !isUploading && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`aspect-[4/3] rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center cursor-pointer p-1 ${
                  isMinimalOrange
                    ? 'border-orange-300 hover:border-orange-500 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70 text-emerald-700'
                    : 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-700'
                }`}
              >
                <Plus className="w-4 h-4 mb-0.5" />
                <span className="text-[10px] font-bold leading-tight">เพิ่มรูป</span>
                <span className={`text-[8.5px] font-mono ${isMinimalOrange ? 'text-sky-700' : 'text-emerald-600/80'}`}>
                  +{maxPhotos - multiPhotos.length}
                </span>
              </button>
            )}
          </div>
        )}

        {isUploading && (
          <div className="w-full h-20 border-2 border-dashed border-emerald-400 rounded-xl bg-emerald-50/70 flex flex-col items-center justify-center p-2 text-center">
            <Loader2 className="w-5 h-5 text-emerald-600 animate-spin mb-1" />
            <span className="text-[11px] font-bold text-emerald-800">
              กำลังประมวลผล / อัปโหลดรูปภาพ...
            </span>
          </div>
        )}

        {multiPhotos.length === 0 && !isUploading && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`w-full h-28 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-3 text-center cursor-pointer group ${
              isMinimalOrange
                ? 'border-orange-400 hover:border-orange-500 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70'
                : 'border-emerald-200 hover:border-emerald-400 bg-emerald-50/30 hover:bg-emerald-50/70'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-full border flex items-center justify-center mb-1.5 ${
                isMinimalOrange
                  ? 'bg-white border-orange-300 text-emerald-600'
                  : 'bg-white border-emerald-200 group-hover:border-emerald-400 text-emerald-600'
              }`}
            >
              <Upload className="w-4 h-4" />
            </div>
            <span className={`text-xs font-bold ${isMinimalOrange ? 'text-sky-950' : 'text-emerald-950 font-semibold'}`}>
              คลิกเพื่อเลือกรูปภาพการตรวจร้านค้า (สูงสุด {maxPhotos} รูป)
            </span>
            <span className={`text-[10px] mt-0.5 ${isMinimalOrange ? 'text-emerald-700' : 'text-slate-500'}`}>
              รองรับ .JPG, .PNG, .HEIC เลือกพร้อมกันได้หลายรูป
            </span>
          </button>
        )}
      </div>
    );
  }

  // Single-photo UI (legacy callers)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className={`font-semibold text-xs flex items-center gap-1.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          <ImageIcon className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-sky-400' : 'text-sky-500'}`} />
          <span>{label}</span>
        </label>
        {syncConfig.isConnected && (
          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
            isDark
              ? 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40'
              : 'text-emerald-700 bg-emerald-50 border-emerald-200'
          }`}>
            <Cloud className="w-2.5 h-2.5" />
            Drive Sync
          </span>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleSingleFileSelect}
        accept={SUPPORTED_IMAGE_ACCEPT}
        className="hidden"
      />

      {uploadError && (
        <div className={`p-2 rounded-lg text-[11px] flex items-center gap-1.5 border ${
          isDark
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            : 'bg-rose-50 border-rose-200 text-rose-700'
        }`}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {isUploading ? (
        <div className={`w-full h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-3 text-center ${
          isDark
            ? 'border-emerald-500/60 bg-emerald-950/40'
            : 'border-emerald-400 bg-emerald-50/70'
        }`}>
          <Loader2 className={`w-5 h-5 animate-spin mb-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
          <span className={`text-xs font-bold ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>
            กำลังอัปโหลดไฟล์ไปยัง Google Drive...
          </span>
          <span className={`text-[10px] truncate max-w-[240px] ${isDark ? 'text-emerald-300/80' : 'text-emerald-600'}`}>
            {localFileName}
          </span>
        </div>
      ) : currentUrl ? (
        <div className={`relative group rounded-xl overflow-hidden border shadow-xs ${
          isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
        }`}>
          {canRenderImg ? (
            <img
              src={currentUrl}
              alt="รูปถ่ายหน้างานปัจจุบัน"
              onError={() => setImagePreviewError(true)}
              className="w-full h-36 object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className={`w-full h-28 px-4 flex flex-col items-center justify-center text-center ${
              isDark ? 'bg-slate-800/90' : 'bg-slate-100'
            }`}>
              <ImageIcon className={`w-7 h-7 mb-1 ${isDark ? 'text-sky-400' : 'text-sky-600'}`} />
              <p className={`text-xs font-bold truncate max-w-full ${isDark ? 'text-white' : 'text-slate-800'}`}>
                {activeFileName || (isHeic ? 'ไฟล์รูปภาพ .HEIC' : 'ไฟล์รูปถ่ายหน้างาน')}
              </p>
              <p className="text-[10px] text-slate-400">
                {isHeic ? 'รูปแบบ HEIC (เปิดดูขนาดเต็มบน Google Drive)' : localFileSize || 'บันทึกใน Google Drive แล้ว'}
              </p>
            </div>
          )}

          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 p-2">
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
              className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <Upload className="w-3.5 h-3.5" /> เปลี่ยน
            </button>
            <button
              type="button"
              onClick={handleRemoveSingle}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow"
            >
              <X className="w-3.5 h-3.5" /> ลบ
            </button>
          </div>

          <div className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-xs border ${
            isDark
              ? 'bg-slate-900/90 text-emerald-300 border-emerald-500/40'
              : 'bg-white/95 text-emerald-700 border-emerald-200'
          }`}>
            <CheckCircle2 className="w-3 h-3" />
            <span>{activeDriveLink ? 'จัดเก็บบน Google Drive แล้ว' : 'แนบรูปถ่ายสำเร็จ'}</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={`w-full h-24 border-2 border-dashed rounded-xl transition flex flex-col items-center justify-center p-3 text-center cursor-pointer group ${
            isDark
              ? 'border-slate-700 hover:border-amber-400/60 bg-slate-800/60 hover:bg-slate-800'
              : 'border-slate-300 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/40'
          }`}
        >
          <div className={`w-8 h-8 rounded-full border flex items-center justify-center transition mb-1 ${
            isDark
              ? 'bg-slate-900 border-slate-700 group-hover:border-amber-400/60 text-slate-400 group-hover:text-amber-300'
              : 'bg-white border-slate-200 group-hover:border-blue-300 text-slate-500 group-hover:text-blue-600'
          }`}>
            <Upload className="w-4 h-4" />
          </div>
          <span className={`text-xs font-semibold ${
            isDark ? 'text-slate-200 group-hover:text-amber-300' : 'text-slate-700 group-hover:text-blue-900'
          }`}>
            คลิกเพื่อเลือกไฟล์รูปภาพ (.JPG, .PNG, .HEIC)
          </span>
          <span className="text-[10px] text-slate-400">
            {syncConfig.isConnected
              ? 'อัปโหลดจัดเก็บบน Google Drive และเชื่อมโยงกับ Google Sheets'
              : 'แนบภาพหน้างาน (เชื่อมต่อ Google Sheets เพื่อจัดเก็บบนคลาวด์)'}
          </span>
        </button>
      )}
    </div>
  );
};
