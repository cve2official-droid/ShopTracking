import React, { useRef, useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import {
  Upload,
  X,
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Cloud,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SitePhotoItem } from '../types';
import {
  APP_DRIVE_PHOTOS_SUBFOLDER_NAME,
  APP_DRIVE_ROOT_FOLDER_NAME,
  DEFAULT_SITE_PHOTOS_FOLDER_URL,
  SUPPORTED_IMAGE_ACCEPT,
  formatFileSize,
  getBranchPhotoFolderPath,
  getMimeTypeForFile,
  getMonthFolderName,
  isHeicFile,
  normalizeBranchFolderCode,
} from '../services/googleDriveService';
import { getGoogleAccessToken } from '../services/firebaseAuth';

export interface UploadedSitePhotoMeta {
  url: string;
  driveFileId?: string;
  driveViewLink?: string;
  fileName: string;
  mimeType: string;
  uploadedAt?: string;
  uploadedDate?: string;
  branchId?: string;
}

interface PendingPhotoDraft {
  id: string;
  file: File;
  previewUrl?: string;
  fileName: string;
  mimeType: string;
  fileSize: string;
  dateLabel: string;
}

interface PhotoArchiveEntry {
  id: string;
  branchId: string;
  storeId?: string;
  storeName?: string;
  fileName: string;
  mimeType: string;
  uploadedDate: string;
  uploadedAt: string;
  driveViewLink?: string;
}

const PHOTO_ARCHIVE_KEY = 'cpn_site_photo_archive';

const getCurrentThaiDateMeta = () => {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const yearAD = now.getFullYear();
  const yearBE = yearAD + 543;
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  return {
    dateLabel: `${day}/${month}/${yearBE}`,
    dateTimeLabel: `${day}/${month}/${yearBE} ${hour}:${minute} น.`,
    fileDateTag: `${yearAD}${month}${day}`,
  };
};

const appendPhotoArchive = (entries: PhotoArchiveEntry[]) => {
  try {
    const raw = localStorage.getItem(PHOTO_ARCHIVE_KEY);
    const existing: PhotoArchiveEntry[] = raw ? JSON.parse(raw) : [];
    const next = [...entries, ...existing].slice(0, 200);
    localStorage.setItem(PHOTO_ARCHIVE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors safely
  }
};

export interface UploadBatchResult {
  photos: SitePhotoItem[];
  driveUploadedCount: number;
  totalAttempted: number;
  errorMessage?: string;
  folderPath?: string;
  usedFallbackFolder?: boolean;
  needsGoogleAuth?: boolean;
}

export interface SitePhotoUploaderHandle {
  uploadPendingPhotos: () => Promise<SitePhotoItem[]>;
  uploadPendingPhotosDetailed: () => Promise<UploadBatchResult>;
  getPendingCount: () => number;
  clearPending: () => void;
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
  branchId?: string;
  storeId?: string;
  onAutoSavePhotos?: (allPhotos: SitePhotoItem[], newlyUploaded: SitePhotoItem[]) => void;
  // Multi-photo support (e.g. maxPhotos={6})
  photos?: SitePhotoItem[];
  onPhotosChange?: (photos: SitePhotoItem[]) => void;
  maxPhotos?: number;
  theme?: 'light' | 'dark' | 'emerald' | 'minimal_orange';
  resetSignal?: number;
  uploadOnParentSave?: boolean;
  onPendingCountChange?: (count: number) => void;
  hideSavedGallery?: boolean;
}

export const SitePhotoUploader = forwardRef<SitePhotoUploaderHandle, SitePhotoUploaderProps>(({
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
  branchId,
  storeId,
  onAutoSavePhotos,
  photos,
  onPhotosChange,
  maxPhotos = 1,
  theme = 'light',
  resetSignal,
  uploadOnParentSave = false,
  onPendingCountChange,
  hideSavedGallery = false,
}, ref) => {
  const isDark = theme === 'dark';
  const isMinimalOrange = theme === 'minimal_orange';
  const { currentUser, syncConfig, uploadFileToGoogleDrive } = useApp();
  const isAdmin = currentUser?.role === 'admin';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [showFloatingToast, setShowFloatingToast] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhotoDraft[]>([]);

  const [localFileName, setLocalFileName] = useState<string | undefined>(fileName);
  const [localFileSize, setLocalFileSize] = useState<string | undefined>(undefined);
  const [localMimeType, setLocalMimeType] = useState<string | undefined>(mimeType);
  const [localDriveLink, setLocalDriveLink] = useState<string | undefined>(driveViewLink);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [failedThumbIndices, setFailedThumbIndices] = useState<Record<number, boolean>>({});
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerSuccessNotification = (message: string) => {
    setUploadNotice(message);
    setShowFloatingToast(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShowFloatingToast(false);
    }, 4500);
  };

  const resetUploadForm = (clearError = true) => {
    setPendingPhotos([]);
    setLocalFileName(undefined);
    setLocalFileSize(undefined);
    setLocalMimeType(undefined);
    if (clearError) {
      setUploadError(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const prevResetSignalRef = useRef<number | undefined>(resetSignal);
  useEffect(() => {
    if (resetSignal !== undefined && resetSignal !== prevResetSignalRef.current) {
      prevResetSignalRef.current = resetSignal;
      resetUploadForm();
      setUploadNotice(null);
      setShowFloatingToast(false);
      setLocalDriveLink(undefined);
      setImagePreviewError(false);
      setFailedThumbIndices({});
    }
  }, [resetSignal]);

  const prevStoreIdRef = useRef<string | undefined>(storeId);
  useEffect(() => {
    if (uploadOnParentSave && storeId !== prevStoreIdRef.current) {
      prevStoreIdRef.current = storeId;
      resetUploadForm();
      setUploadNotice(null);
    } else {
      prevStoreIdRef.current = storeId;
    }
  }, [storeId, uploadOnParentSave]);

  useEffect(() => {
    onPendingCountChange?.(pendingPhotos.length);
  }, [pendingPhotos.length, onPendingCountChange]);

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
  const canRenderImg = Boolean(
    currentUrl && !currentUrl.startsWith('https://drive.google.com/') && !imagePreviewError
  );

  const readFileAsDataUrl = (file: File) =>
    new Promise<string | undefined>((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target?.result as string | undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    });

  // Step 1: User selects files -> stage previews stamped with current Thai date (ready to upload)
  const handleMultiFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles: File[] = e.target.files ? Array.from<File>(e.target.files) : [];
    if (selectedFiles.length === 0 || !onPhotosChange) return;

    setUploadError(null);
    setUploadNotice(null);

    const remainingSlots = Math.max(0, maxPhotos - multiPhotos.length - pendingPhotos.length);
    if (remainingSlots <= 0) {
      setUploadError(`แนบรูปถ่ายได้ไม่เกิน ${maxPhotos} รูป กรุณาลบรูปเดิมก่อนอัปโหลดเพิ่ม`);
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
      setUploadError(`เลือกได้สูงสุด ${maxPhotos} รูป (เพิ่มได้อีก ${remainingSlots} รูป)`);
    }

    const filesToStage = validFiles.slice(0, remainingSlots);
    if (filesToStage.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const { dateLabel } = getCurrentThaiDateMeta();
    const staged: PendingPhotoDraft[] = [];

    for (let i = 0; i < filesToStage.length; i++) {
      const file = filesToStage[i];
      const detectedMime = getMimeTypeForFile(file.name, file.type);
      const previewUrl = await readFileAsDataUrl(file);
      staged.push({
        id: `pending-${Date.now()}-${i}`,
        file,
        previewUrl,
        fileName: file.name,
        mimeType: detectedMime,
        fileSize: formatFileSize(file.size),
        dateLabel,
      });
    }

    setPendingPhotos((prev) => [...prev, ...staged]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemovePending = (id: string) => {
    setPendingPhotos((prev) => prev.filter((item) => item.id !== id));
  };

  // Step 2: Commit staged photos into Google Drive with branch + month folder + Thai date/time stamp
  const handleConfirmUploadPending = async (commitOptions?: {
    suppressAutoSave?: boolean;
    suppressToast?: boolean;
  }): Promise<UploadBatchResult> => {
    if (pendingPhotos.length === 0 || !onPhotosChange) {
      return {
        photos: multiPhotos,
        driveUploadedCount: 0,
        totalAttempted: 0,
      };
    }

    setIsUploading(true);
    setUploadError(null);

    const uploadDate = new Date();
    const { dateLabel, dateTimeLabel, fileDateTag } = getCurrentThaiDateMeta();
    const normalizedBranch = normalizeBranchFolderCode(branchId);
    const resolvedBranch = normalizedBranch || 'ALL';
    const monthFolder = getMonthFolderName(uploadDate);
    const branchPrefix = normalizedBranch ? `${normalizedBranch}_` : '';
    const storePrefix = storeNameHint ? `${storeNameHint.replace(/\s+/g, '_')}_` : '';
    const uploadedItems: SitePhotoItem[] = [];
    const archiveEntries: PhotoArchiveEntry[] = [];
    let savedDriveFolderPath: string | undefined;
    let driveUploadedCount = 0;
    let lastDriveError: string | undefined;
    let usedFallbackFolder = false;
    let needsGoogleAuth = false;

    const liveToken = getGoogleAccessToken();
    const canTryDrive = Boolean(liveToken || syncConfig.isConnected);
    if (!canTryDrive) {
      needsGoogleAuth = true;
      lastDriveError =
        'ยังไม่ได้เข้าสู่ระบบ Google Drive (กรุณากดปุ่ม "Sign in with Google" หรือเชื่อมต่อ Google ก่อนเพื่อให้รูปถูกอัปโหลดเข้าโฟลเดอร์ Google Drive)';
    }

    try {
      for (const draft of pendingPhotos) {
        const datedFileName = `${branchPrefix}${storePrefix}${fileDateTag}_${draft.fileName}`;

        if (canTryDrive) {
          try {
            const uploaded = await uploadFileToGoogleDrive(draft.file, 'photos', {
              customFileName: datedFileName,
              description: `สาขา ${resolvedBranch}${storeNameHint ? ` • ร้าน ${storeNameHint}` : ''} • เดือน ${monthFolder} • วันที่ ${dateTimeLabel}`,
              branchId: normalizedBranch || undefined,
              monthFolder,
              uploadDate,
            });
            if (uploaded?.folderPath) {
              savedDriveFolderPath = uploaded.folderPath;
            }
            if (uploaded?.usedFallbackFolder) {
              usedFallbackFolder = true;
            }

            if (uploaded) {
              driveUploadedCount += 1;
              const previewOrLink = isHeicFile(draft.fileName, draft.mimeType)
                ? uploaded.webViewLink
                : draft.previewUrl || uploaded.webViewLink;
              const item: SitePhotoItem = {
                url: previewOrLink,
                driveFileId: uploaded.id,
                driveViewLink: uploaded.webViewLink,
                fileName: uploaded.name || datedFileName,
                mimeType: uploaded.mimeType || draft.mimeType,
                uploadedDate: dateLabel,
                uploadedAt: dateTimeLabel,
                branchId: resolvedBranch,
              };
              uploadedItems.push(item);
              archiveEntries.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                branchId: resolvedBranch,
                storeId,
                storeName: storeNameHint,
                fileName: item.fileName || datedFileName,
                mimeType: item.mimeType || draft.mimeType,
                uploadedDate: dateLabel,
                uploadedAt: dateTimeLabel,
                driveViewLink: item.driveViewLink,
              });
              continue;
            }
          } catch (err: any) {
            const message =
              err?.message || 'อัปโหลดไปยัง Google Drive ไม่สำเร็จ';
            lastDriveError = message;
            if (
              message.includes('เซสชัน Google หมดอายุ') ||
              message.includes('ยังไม่ได้เข้าสู่ระบบ Google')
            ) {
              needsGoogleAuth = true;
            }
            console.error('Google Drive photo upload failed:', err);
          }
        }

        if (draft.previewUrl) {
          const item: SitePhotoItem = {
            url: draft.previewUrl,
            fileName: datedFileName,
            mimeType: draft.mimeType,
            uploadedDate: dateLabel,
            uploadedAt: dateTimeLabel,
            branchId: resolvedBranch,
          };
          uploadedItems.push(item);
          archiveEntries.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            branchId: resolvedBranch,
            storeId,
            storeName: storeNameHint,
            fileName: datedFileName,
            mimeType: draft.mimeType,
            uploadedDate: dateLabel,
            uploadedAt: dateTimeLabel,
          });
        }
      }

      if (lastDriveError) {
        setUploadError(lastDriveError);
      }

      const totalAttempted = pendingPhotos.length;

      if (uploadedItems.length > 0) {
        const nextList = [...multiPhotos, ...uploadedItems].slice(0, maxPhotos);
        onPhotosChange(nextList);
        if (!commitOptions?.suppressAutoSave) {
          onAutoSavePhotos?.(nextList, uploadedItems);
        }

        const first = nextList[0];
        if (first) {
          emitChange(first.url);
          onFileUploaded?.({
            url: first.url,
            driveFileId: first.driveFileId,
            driveViewLink: first.driveViewLink,
            fileName: first.fileName || 'photo',
            mimeType: first.mimeType || 'image/jpeg',
            uploadedDate: first.uploadedDate,
            uploadedAt: first.uploadedAt,
            branchId: first.branchId,
          });
        }

        appendPhotoArchive(archiveEntries);
        resetUploadForm(!lastDriveError);

        if (!commitOptions?.suppressToast) {
          const branchText = normalizedBranch ? ` (สาขา ${normalizedBranch})` : '';
          if (driveUploadedCount === totalAttempted) {
            const folderHint = savedDriveFolderPath ? ` • Drive: ${savedDriveFolderPath}` : '';
            triggerSuccessNotification(
              `อัปโหลดเข้า Google Drive สำเร็จ ${driveUploadedCount} รูป${branchText}${folderHint} • วันที่ ${dateTimeLabel}`
            );
          } else if (driveUploadedCount > 0) {
            triggerSuccessNotification(
              `อัปโหลดเข้า Google Drive ได้ ${driveUploadedCount}/${totalAttempted} รูป${branchText} (บางรูปเก็บไว้ในเครื่องชั่วคราว)`
            );
          }
        }

        return {
          photos: nextList,
          driveUploadedCount,
          totalAttempted,
          errorMessage: lastDriveError,
          folderPath: savedDriveFolderPath,
          usedFallbackFolder,
          needsGoogleAuth,
        };
      }

      return {
        photos: multiPhotos,
        driveUploadedCount,
        totalAttempted,
        errorMessage: lastDriveError || 'ไม่สามารถอัปโหลดรูปภาพไปยัง Google Drive ได้',
        folderPath: savedDriveFolderPath,
        usedFallbackFolder,
        needsGoogleAuth,
      };
    } finally {
      setIsUploading(false);
    }
  };

  useImperativeHandle(ref, () => ({
    uploadPendingPhotos: async () => {
      const result = await handleConfirmUploadPending({
        suppressAutoSave: true,
        suppressToast: true,
      });
      return result.photos;
    },
    uploadPendingPhotosDetailed: async () =>
      handleConfirmUploadPending({
        suppressAutoSave: true,
        suppressToast: true,
      }),
    getPendingCount: () => pendingPhotos.length,
    clearPending: () => resetUploadForm(true),
  }));

  const handleRemoveMulti = (indexToRemove: number) => {
    if (!onPhotosChange) return;
    const nextList = multiPhotos.filter((_, idx) => idx !== indexToRemove);
    setFailedThumbIndices({});
    setUploadError(null);
    onPhotosChange(nextList);
    onAutoSavePhotos?.(nextList, []);

    if (nextList.length > 0) {
      const first = nextList[0];
      emitChange(first.url);
      onFileUploaded?.({
        url: first.url,
        driveFileId: first.driveFileId,
        driveViewLink: first.driveViewLink,
        fileName: first.fileName || 'photo',
        mimeType: first.mimeType || 'image/jpeg',
        uploadedDate: first.uploadedDate,
        uploadedAt: first.uploadedAt,
        branchId: first.branchId,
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
    setUploadNotice(null);
    setImagePreviewError(false);

    const detectedMime = getMimeTypeForFile(file.name, file.type);
    const allowedExts = ['.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp'];
    const lowerName = file.name.toLowerCase();
    const isAllowed = allowedExts.some((ext) => lowerName.endsWith(ext)) || detectedMime.startsWith('image/');

    if (!isAllowed) {
      setUploadError('รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png, .heic, .heif และ .webp เท่านั้น');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const uploadDate = new Date();
    const { dateLabel, dateTimeLabel, fileDateTag } = getCurrentThaiDateMeta();
    const normalizedBranch = normalizeBranchFolderCode(branchId);
    const resolvedBranch = normalizedBranch || 'ALL';
    const monthFolder = getMonthFolderName(uploadDate);
    const datedFileName = `${normalizedBranch ? `${normalizedBranch}_` : ''}${storeNameHint ? `${storeNameHint.replace(/\s+/g, '_')}_` : ''}${fileDateTag}_${file.name}`;

    setLocalFileName(datedFileName);
    setLocalFileSize(formatFileSize(file.size));
    setLocalMimeType(detectedMime);

    const localPreviewUrl = await readFileAsDataUrl(file);

    try {
      if (syncConfig.isConnected) {
        setIsUploading(true);
        try {
          const uploaded = await uploadFileToGoogleDrive(file, 'photos', {
            customFileName: datedFileName,
            description: `สาขา ${resolvedBranch}${storeNameHint ? ` • ร้าน ${storeNameHint}` : ''} • เดือน ${monthFolder} • วันที่ ${dateTimeLabel}`,
            branchId: normalizedBranch || undefined,
            monthFolder,
            uploadDate,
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
              fileName: uploaded.name || datedFileName,
              mimeType: uploaded.mimeType,
              uploadedDate: dateLabel,
              uploadedAt: dateTimeLabel,
              branchId: resolvedBranch,
            });
            appendPhotoArchive([
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                branchId: resolvedBranch,
                storeId,
                storeName: storeNameHint,
                fileName: uploaded.name || datedFileName,
                mimeType: uploaded.mimeType,
                uploadedDate: dateLabel,
                uploadedAt: dateTimeLabel,
                driveViewLink: uploaded.webViewLink,
              },
            ]);
            const driveFolderText =
              uploaded.folderPath ||
              (normalizedBranch
                ? `${APP_DRIVE_ROOT_FOLDER_NAME} / ${APP_DRIVE_PHOTOS_SUBFOLDER_NAME} / ${normalizedBranch} / ${monthFolder}`
                : `${APP_DRIVE_ROOT_FOLDER_NAME} / ${APP_DRIVE_PHOTOS_SUBFOLDER_NAME}`);
            triggerSuccessNotification(
              `อัปโหลดและจัดเก็บสำเร็จ 1 รูป${normalizedBranch ? ` (สาขา ${normalizedBranch})` : ''} • Drive: ${driveFolderText} • วันที่ ${dateTimeLabel} พร้อมอัปโหลดอีกครั้ง`
            );
            return;
          }
        } catch (err: any) {
          setUploadError(err.message || 'อัปโหลดไปยัง Google Drive ไม่สำเร็จ (บันทึกตัวอย่างในระบบแล้ว)');
        } finally {
          setIsUploading(false);
        }
      }

      if (localPreviewUrl) {
        emitChange(localPreviewUrl);
        onFileUploaded?.({
          url: localPreviewUrl,
          fileName: datedFileName,
          mimeType: detectedMime,
          uploadedDate: dateLabel,
          uploadedAt: dateTimeLabel,
          branchId: resolvedBranch,
        });
        appendPhotoArchive([
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            branchId: resolvedBranch,
            storeId,
            storeName: storeNameHint,
            fileName: datedFileName,
            mimeType: detectedMime,
            uploadedDate: dateLabel,
            uploadedAt: dateTimeLabel,
          },
        ]);
        triggerSuccessNotification(
          `จัดเก็บรูปภาพสำเร็จ${branchId ? ` (สาขา ${branchId})` : ''} • วันที่ ${dateTimeLabel} พร้อมอัปโหลดอีกครั้ง`
        );
      }
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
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
    setUploadNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Multi-photo UI (max 6 photos, date-stamped, notification + auto reset ready-to-upload form)
  if (isMultiMode) {
    const canStageMore = multiPhotos.length + pendingPhotos.length < maxPhotos;
    const todayMeta = getCurrentThaiDateMeta();

    return (
      <div className="space-y-2">
        {/* Floating Toast Notification */}
        {showFloatingToast && uploadNotice && (
          <div className="fixed top-16 right-4 z-[70] max-w-sm bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-100" />
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-black">จัดเก็บรูปภาพสำเร็จ</p>
              <p className="text-emerald-50 leading-snug mt-0.5">{uploadNotice}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowFloatingToast(false)}
              className="text-emerald-100 hover:text-white cursor-pointer shrink-0"
              aria-label="ปิดแจ้งเตือน"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <label
            className={`font-bold text-xs flex items-center gap-1.5 min-w-0 ${
              isMinimalOrange ? 'text-sky-950' : 'font-semibold text-emerald-950'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
            <span className="truncate">{label}</span>
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${
                isMinimalOrange
                  ? (hideSavedGallery ? pendingPhotos.length : multiPhotos.length) >= maxPhotos
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-white text-sky-800 border-orange-300'
                  : (hideSavedGallery ? pendingPhotos.length : multiPhotos.length) >= maxPhotos
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {hideSavedGallery ? pendingPhotos.length : multiPhotos.length}/{maxPhotos} รูป
            </span>
            {isAdmin && (
              <a
                href={DEFAULT_SITE_PHOTOS_FOLDER_URL}
                target="_blank"
                rel="noreferrer"
                title="เปิดโฟลเดอร์ SitePhotos ใน Google Drive"
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full border transition ${
                  syncConfig.isConnected
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                    : 'text-sky-700 bg-white border-sky-200 hover:bg-sky-50'
                }`}
              >
                <Cloud className="w-2.5 h-2.5" />
                Drive
              </a>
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

        {/* Primary Upload Trigger Button (always ready after reset, preserves exact selector position) */}
        <button
          type="button"
          disabled={!canStageMore || isUploading}
          onClick={() => fileInputRef.current?.click()}
          className={`w-full min-h-[96px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-3 text-center group ${
            !canStageMore || isUploading
              ? 'opacity-60 cursor-not-allowed border-slate-300 bg-slate-50'
              : isMinimalOrange
              ? 'cursor-pointer border-orange-400 hover:border-orange-500 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/70'
              : 'cursor-pointer border-emerald-200 hover:border-emerald-400 bg-emerald-50/30 hover:bg-emerald-50/70'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full border flex items-center justify-center mb-1 ${
              isMinimalOrange
                ? 'bg-white border-orange-300 text-emerald-600'
                : 'bg-white border-emerald-200 group-hover:border-emerald-400 text-emerald-600'
            }`}
          >
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          </div>
          <span
            className={`text-xs font-bold ${
              isMinimalOrange ? 'text-sky-950' : 'text-emerald-950 font-semibold'
            }`}
          >
            {isUploading
              ? 'กำลังอัปโหลดและจัดเก็บเข้าระบบ...'
              : canStageMore
              ? `คลิกเพื่อเลือกรูปภาพ (สูงสุด ${maxPhotos} รูป • แนบวันที่ ${todayMeta.dateLabel})`
              : `จัดเก็บครบ ${maxPhotos}/${maxPhotos} รูปแล้ว (ลบรูปเดิมเพื่ออัปโหลดเพิ่ม)`}
          </span>
          <span
            className={`text-[10px] mt-0.5 leading-snug ${
              isMinimalOrange ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            รองรับ .JPG, .PNG, .HEIC • Google Drive: {getBranchPhotoFolderPath(branchId)}
          </span>
        </button>

        {/* Inline Upload Error */}
        {uploadError && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Inline Success Notification */}
        {uploadNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] flex items-start justify-between gap-2">
            <div className="flex items-start gap-1.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="font-semibold leading-snug">{uploadNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setUploadNotice(null)}
              className="text-emerald-600 hover:text-emerald-900 cursor-pointer shrink-0"
              aria-label="ปิดข้อความ"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Pending Selection Box (Confirm Upload with Date Stamp -> Notify -> Reset Ready) */}
        {pendingPhotos.length > 0 && (
          <div
            className={`rounded-xl border p-2.5 space-y-2 ${
              isMinimalOrange
                ? 'bg-white/95 border-orange-300'
                : 'bg-emerald-50/60 border-emerald-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-emerald-950 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  รูปที่เลือก ({pendingPhotos.length} รูป) • แนบวันที่ {pendingPhotos[0].dateLabel}
                </span>
              </span>
              <span className="text-[10px] text-slate-500">
                {uploadOnParentSave
                  ? 'ระบบจะอัปโหลดรูปพร้อมกดปุ่ม "บันทึกความก้าวหน้า"'
                  : 'กดปุ่มอัปโหลดเพื่อจัดเก็บเข้าระบบและล้างฟอร์ม'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {pendingPhotos.map((draft) => {
                const draftIsHeic = isHeicFile(draft.fileName, draft.mimeType);
                return (
                  <div
                    key={draft.id}
                    className={`relative aspect-[4/3] rounded-lg overflow-hidden border bg-white ${
                      isMinimalOrange ? 'border-orange-300' : 'border-emerald-200'
                    }`}
                  >
                    {draft.previewUrl && !draftIsHeic ? (
                      <img
                        src={draft.previewUrl}
                        alt={draft.fileName}
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-1 flex flex-col items-center justify-center text-center bg-slate-50">
                        <ImageIcon className="w-4 h-4 text-emerald-600 mb-0.5" />
                        <span className="text-[8.5px] font-bold text-slate-700 truncate max-w-full">
                          {draft.fileName}
                        </span>
                      </div>
                    )}
                    <span className="absolute bottom-1 left-1 bg-slate-900/75 text-white text-[8px] font-mono px-1 py-0.5 rounded">
                      {draft.dateLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePending(draft.id)}
                      disabled={isUploading}
                      className="absolute top-1 right-1 w-4.5 h-4.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center cursor-pointer"
                      title="ยกเลิกรูปนี้"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => resetUploadForm(true)}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer"
              >
                ล้างที่เลือก
              </button>
              {!uploadOnParentSave && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => void handleConfirmUploadPending()}
                  className="px-3.5 py-1.5 rounded-lg text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>กำลังอัปโหลด...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>อัปโหลดจัดเก็บเข้าระบบ ({pendingPhotos.length} รูป)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Saved Photos Gallery (Persisted with Date/Month/Year Stamp) */}
        {!hideSavedGallery && multiPhotos.length > 0 && (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-bold text-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>จัดเก็บเข้าระบบแล้ว ({multiPhotos.length}/{maxPhotos} รูป)</span>
              </span>
              {multiPhotos[multiPhotos.length - 1]?.uploadedDate && (
                <span className="text-[10px] font-mono text-slate-500">
                  ล่าสุด {multiPhotos[multiPhotos.length - 1].uploadedDate}
                </span>
              )}
            </div>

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

                    {item.uploadedDate && (
                      <span
                        className="absolute bottom-1 left-1 right-1 bg-slate-900/75 text-emerald-200 text-[8px] font-mono px-1 py-0.5 rounded truncate text-center"
                        title={item.uploadedAt || item.uploadedDate}
                      >
                        {item.uploadedDate}
                      </span>
                    )}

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
            </div>
          </div>
        )}
      </div>
    );
  }

  // Single-photo UI (legacy callers)
  return (
    <div className="space-y-1.5">
      {showFloatingToast && uploadNotice && (
        <div className="fixed top-16 right-4 z-[70] max-w-sm bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400 flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-100" />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-black">จัดเก็บรูปภาพสำเร็จ</p>
            <p className="text-emerald-50 leading-snug mt-0.5">{uploadNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowFloatingToast(false)}
            className="text-emerald-100 hover:text-white cursor-pointer shrink-0"
            aria-label="ปิดแจ้งเตือน"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <label className={`font-semibold text-xs flex items-center gap-1.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          <ImageIcon className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-sky-400' : 'text-sky-500'}`} />
          <span>{label}</span>
        </label>
        {isAdmin && (
          <a
            href={DEFAULT_SITE_PHOTOS_FOLDER_URL}
            target="_blank"
            rel="noreferrer"
            title="เปิดโฟลเดอร์ SitePhotos ใน Google Drive"
            className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border transition ${
              isDark
                ? 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40 hover:bg-emerald-500/30'
                : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <Cloud className="w-2.5 h-2.5" />
            Drive
          </a>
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
        <div
          className={`p-2 rounded-lg text-[11px] flex items-center gap-1.5 border ${
            isDark
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {uploadNotice && (
        <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{uploadNotice}</span>
        </div>
      )}

      {isUploading ? (
        <div
          className={`w-full h-24 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-3 text-center ${
            isDark
              ? 'border-emerald-500/60 bg-emerald-950/40'
              : 'border-emerald-400 bg-emerald-50/70'
          }`}
        >
          <Loader2 className={`w-5 h-5 animate-spin mb-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
          <span className={`text-xs font-bold ${isDark ? 'text-emerald-200' : 'text-emerald-800'}`}>
            กำลังอัปโหลดไฟล์ไปยัง Google Drive...
          </span>
          <span className={`text-[10px] truncate max-w-[240px] ${isDark ? 'text-emerald-300/80' : 'text-emerald-600'}`}>
            {localFileName}
          </span>
        </div>
      ) : currentUrl ? (
        <div
          className={`relative group rounded-xl overflow-hidden border shadow-xs ${
            isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
          }`}
        >
          {canRenderImg ? (
            <img
              src={currentUrl}
              alt="รูปถ่ายหน้างานปัจจุบัน"
              onError={() => setImagePreviewError(true)}
              className="w-full h-36 object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div
              className={`w-full h-28 px-4 flex flex-col items-center justify-center text-center ${
                isDark ? 'bg-slate-800/90' : 'bg-slate-100'
              }`}
            >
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

          <div
            className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shadow-xs border ${
              isDark
                ? 'bg-slate-900/90 text-emerald-300 border-emerald-500/40'
                : 'bg-white/95 text-emerald-700 border-emerald-200'
            }`}
          >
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
          <div
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition mb-1 ${
              isDark
                ? 'bg-slate-900 border-slate-700 group-hover:border-amber-400/60 text-slate-400 group-hover:text-amber-300'
                : 'bg-white border-slate-200 group-hover:border-blue-300 text-slate-500 group-hover:text-blue-600'
            }`}
          >
            <Upload className="w-4 h-4" />
          </div>
          <span
            className={`text-xs font-semibold ${
              isDark ? 'text-slate-200 group-hover:text-amber-300' : 'text-slate-700 group-hover:text-blue-900'
            }`}
          >
            คลิกเพื่อเลือกไฟล์รูปภาพ (.JPG, .PNG, .HEIC)
          </span>
          <span className="text-[10px] text-slate-400">
            {syncConfig.isConnected
              ? `จัดเก็บบน Google Drive: ${getBranchPhotoFolderPath(branchId)}`
              : 'แนบภาพหน้างาน (เชื่อมต่อ Google Sheets เพื่อจัดเก็บบนคลาวด์)'}
          </span>
        </button>
      )}
    </div>
  );
});

SitePhotoUploader.displayName = 'SitePhotoUploader';
