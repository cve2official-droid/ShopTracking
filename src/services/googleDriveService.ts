import { GoogleAuthExpiredError, clearCachedGoogleToken } from './firebaseAuth';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export const APP_DRIVE_ROOT_FOLDER_NAME = 'CPN Fit Out Tracker - Files';
export const APP_DRIVE_DOCS_SUBFOLDER_NAME = 'Documents';
export const APP_DRIVE_PHOTOS_SUBFOLDER_NAME = 'SitePhotos';
export const DEFAULT_SITE_PHOTOS_FOLDER_ID = '13HvukD9pv4xa6W-MBvtWq-pMQS7GtEgR';
export const DEFAULT_SITE_PHOTOS_FOLDER_URL =
  'https://drive.google.com/drive/folders/13HvukD9pv4xa6W-MBvtWq-pMQS7GtEgR?usp=drive_link';
export const ALL_BRANCH_CODES = ['CMA', 'CMI', 'CRI', 'LPG', 'PNL', 'NKW'] as const;

const MONTH_SHORT_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

const LS_DRIVE_ROOT_FOLDER_KEY = 'cpn_google_drive_root_folder_id_v1';
const LS_DRIVE_DOCS_FOLDER_KEY = 'cpn_google_drive_docs_folder_id_v1';
const LS_DRIVE_PHOTOS_FOLDER_KEY = 'cpn_google_drive_photos_folder_id_v1';
const LS_DRIVE_BRANCH_FOLDERS_KEY = 'cpn_google_drive_branch_folders_v2';
const LS_DRIVE_MONTH_FOLDERS_KEY = 'cpn_google_drive_month_folders_v2';

export const SUPPORTED_FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.csv';
export const SUPPORTED_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.heic,.heif,.webp,image/jpeg,image/png,image/heic,image/heif,image/webp';

export const getMonthFolderName = (date: Date = new Date()): string =>
  `${MONTH_SHORT_NAMES[date.getMonth()]}${date.getFullYear()}`;

export const normalizeBranchFolderCode = (branchId?: string | null): string | null => {
  const cleaned = (branchId || '').trim().toUpperCase();
  if (!cleaned || cleaned === 'ALL') return null;
  return cleaned;
};

export const getBranchPhotoFolderPath = (branchId?: string | null, date: Date = new Date()): string => {
  const branchCode = normalizeBranchFolderCode(branchId);
  if (!branchCode) {
    return `${APP_DRIVE_ROOT_FOLDER_NAME} / ${APP_DRIVE_PHOTOS_SUBFOLDER_NAME}`;
  }
  return `${APP_DRIVE_ROOT_FOLDER_NAME} / ${APP_DRIVE_PHOTOS_SUBFOLDER_NAME} / ${branchCode} / ${getMonthFolderName(date)}`;
};

export interface UploadedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink: string;
  webContentLink: string;
  thumbnailLink?: string;
  folderId?: string;
  folderPath?: string;
  branchFolder?: string;
  monthFolder?: string;
  usedFallbackFolder?: boolean;
}

export const getMimeTypeForFile = (fileName: string, browserMimeType?: string): string => {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.heic')) return 'image/heic';
  if (lower.endsWith('.heif')) return 'image/heif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.dwg')) return 'application/acad';
  if (lower.endsWith('.dxf')) return 'application/dxf';
  if (lower.endsWith('.doc')) return 'application/msword';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (lower.endsWith('.xls')) return 'application/vnd.ms-excel';
  if (lower.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (lower.endsWith('.csv')) return 'text/csv';
  return browserMimeType || 'application/octet-stream';
};

export const detectAppFileType = (
  fileName: string
): 'pdf' | 'dwg' | 'doc' | 'sheet' | 'image' | 'other' => {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.dwg') || lower.endsWith('.dxf')) return 'dwg';
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'doc';
  if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) return 'sheet';
  if (
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp') ||
    lower.endsWith('.heic') ||
    lower.endsWith('.heif')
  ) {
    return 'image';
  }
  return 'other';
};

export const isHeicFile = (fileName?: string, mimeType?: string): boolean => {
  const lowerName = (fileName || '').toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase();
  return (
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif') ||
    lowerMime === 'image/heic' ||
    lowerMime === 'image/heif'
  );
};

export const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const getStoredDriveRootFolderId = (): string | null =>
  localStorage.getItem(LS_DRIVE_ROOT_FOLDER_KEY);

export const getDriveFolderUrl = (folderId?: string | null): string | null => {
  if (!folderId) return null;
  return `https://drive.google.com/drive/folders/${folderId}`;
};

export const getDriveFileViewUrl = (fileId: string): string =>
  `https://drive.google.com/file/d/${fileId}/view`;

export const getDriveFileDownloadUrl = (fileId: string): string =>
  `https://drive.google.com/uc?export=download&id=${fileId}`;

const handleDriveAuthStatus = (res: Response) => {
  if (res.status === 401) {
    clearCachedGoogleToken();
    throw new GoogleAuthExpiredError();
  }
};

const verifyFolderExists = async (accessToken: string, folderId: string): Promise<boolean> => {
  const res = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(folderId)}?fields=id,trashed&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleDriveAuthStatus(res);
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.id && !data.trashed);
};

const findOrCreateFolder = async (
  accessToken: string,
  name: string,
  parentId?: string
): Promise<string> => {
  const safeName = name.replace(/'/g, "\\'");
  const queryParts = [
    `name = '${safeName}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    `trashed = false`,
  ];
  if (parentId) {
    queryParts.push(`'${parentId}' in parents`);
  }

  const searchRes = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(queryParts.join(' and '))}&fields=files(id,name)&pageSize=5&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleDriveAuthStatus(searchRes);

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id as string;
    }
  }

  const createRes = await fetch(
    `${DRIVE_API_BASE}/files?fields=id,name&supportsAllDrives=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.folder',
        ...(parentId ? { parents: [parentId] } : {}),
      }),
    }
  );
  handleDriveAuthStatus(createRes);

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`ไม่สามารถสร้างโฟลเดอร์ "${name}" บน Google Drive ได้ (HTTP ${createRes.status}): ${errText}`);
  }

  const created = await createRes.json();
  return created.id as string;
};

// Deduplicate concurrent folder lookup/create calls (e.g. uploading 6 photos at once)
const inFlightFolderPromises = new Map<string, Promise<string>>();

const readFolderIdCache = (storageKey: string): Record<string, string> => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeFolderIdCache = (storageKey: string, map: Record<string, string>) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues safely
  }
};

const findOrCreateFolderDeduplicated = async (
  cacheKey: string,
  accessToken: string,
  name: string,
  parentId?: string
): Promise<string> => {
  const existingPromise = inFlightFolderPromises.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = findOrCreateFolder(accessToken, name, parentId).finally(() => {
    inFlightFolderPromises.delete(cacheKey);
  });
  inFlightFolderPromises.set(cacheKey, task);
  return task;
};

const ensureRootFolderId = async (accessToken: string): Promise<string> => {
  let rootFolderId = localStorage.getItem(LS_DRIVE_ROOT_FOLDER_KEY);
  if (!rootFolderId || !(await verifyFolderExists(accessToken, rootFolderId))) {
    rootFolderId = await findOrCreateFolderDeduplicated(
      `root:${APP_DRIVE_ROOT_FOLDER_NAME}`,
      accessToken,
      APP_DRIVE_ROOT_FOLDER_NAME
    );
    localStorage.setItem(LS_DRIVE_ROOT_FOLDER_KEY, rootFolderId);
  }
  return rootFolderId;
};

const ensurePhotosFolderInfo = async (
  accessToken: string,
  existingRootFolderId?: string
): Promise<{ folderId: string; usedFallbackFolder: boolean }> => {
  // Always prefer the user-specified SitePhotos folder first
  if (await verifyFolderExists(accessToken, DEFAULT_SITE_PHOTOS_FOLDER_ID)) {
    localStorage.setItem(LS_DRIVE_PHOTOS_FOLDER_KEY, DEFAULT_SITE_PHOTOS_FOLDER_ID);
    return { folderId: DEFAULT_SITE_PHOTOS_FOLDER_ID, usedFallbackFolder: false };
  }

  console.warn(
    `Configured SitePhotos folder (${DEFAULT_SITE_PHOTOS_FOLDER_ID}) is not accessible with current Google OAuth token/scope. Falling back to app-managed SitePhotos folder.`
  );

  let photosFolderId = localStorage.getItem(LS_DRIVE_PHOTOS_FOLDER_KEY);
  if (
    !photosFolderId ||
    photosFolderId === DEFAULT_SITE_PHOTOS_FOLDER_ID ||
    !(await verifyFolderExists(accessToken, photosFolderId))
  ) {
    const rootFolderId = existingRootFolderId || (await ensureRootFolderId(accessToken));
    photosFolderId = await findOrCreateFolderDeduplicated(
      `photos:${rootFolderId}`,
      accessToken,
      APP_DRIVE_PHOTOS_SUBFOLDER_NAME,
      rootFolderId
    );
    localStorage.setItem(LS_DRIVE_PHOTOS_FOLDER_KEY, photosFolderId);
  }
  return { folderId: photosFolderId, usedFallbackFolder: true };
};

const ensurePhotosFolderId = async (
  accessToken: string,
  existingRootFolderId?: string
): Promise<string> => {
  const info = await ensurePhotosFolderInfo(accessToken, existingRootFolderId);
  return info.folderId;
};

const ensureBranchFolderId = async (
  accessToken: string,
  photosFolderId: string,
  branchCode: string
): Promise<string> => {
  const cache = readFolderIdCache(LS_DRIVE_BRANCH_FOLDERS_KEY);
  const cachedId = cache[branchCode];
  if (cachedId && (await verifyFolderExists(accessToken, cachedId))) {
    return cachedId;
  }

  const folderId = await findOrCreateFolderDeduplicated(
    `branch:${photosFolderId}:${branchCode}`,
    accessToken,
    branchCode,
    photosFolderId
  );

  const latestCache = readFolderIdCache(LS_DRIVE_BRANCH_FOLDERS_KEY);
  latestCache[branchCode] = folderId;
  writeFolderIdCache(LS_DRIVE_BRANCH_FOLDERS_KEY, latestCache);
  return folderId;
};

export const ensureBranchMonthPhotoFolder = async (
  accessToken: string,
  branchCode: string,
  monthFolderName: string,
  existingPhotosFolderId?: string
): Promise<{
  photosFolderId: string;
  branchFolderId: string;
  monthFolderId: string;
  folderPath: string;
  usedFallbackFolder: boolean;
}> => {
  const normalizedBranch = normalizeBranchFolderCode(branchCode);
  if (!normalizedBranch) {
    throw new Error('ไม่พบรหัสสาขาสำหรับสร้างโฟลเดอร์ Google Drive');
  }
  const normalizedMonth = monthFolderName.trim().toUpperCase();
  const photosInfo = existingPhotosFolderId
    ? { folderId: existingPhotosFolderId, usedFallbackFolder: false }
    : await ensurePhotosFolderInfo(accessToken);
  const photosFolderId = photosInfo.folderId;
  const branchFolderId = await ensureBranchFolderId(accessToken, photosFolderId, normalizedBranch);
  const folderPath = `${APP_DRIVE_ROOT_FOLDER_NAME} / ${APP_DRIVE_PHOTOS_SUBFOLDER_NAME} / ${normalizedBranch} / ${normalizedMonth}`;

  const monthKey = `${normalizedBranch}/${normalizedMonth}`;
  const monthCache = readFolderIdCache(LS_DRIVE_MONTH_FOLDERS_KEY);
  const cachedMonthId = monthCache[monthKey];
  if (cachedMonthId && (await verifyFolderExists(accessToken, cachedMonthId))) {
    return {
      photosFolderId,
      branchFolderId,
      monthFolderId: cachedMonthId,
      folderPath,
      usedFallbackFolder: photosInfo.usedFallbackFolder,
    };
  }

  const monthFolderId = await findOrCreateFolderDeduplicated(
    `month:${branchFolderId}:${normalizedMonth}`,
    accessToken,
    normalizedMonth,
    branchFolderId
  );

  const latestMonthCache = readFolderIdCache(LS_DRIVE_MONTH_FOLDERS_KEY);
  latestMonthCache[monthKey] = monthFolderId;
  writeFolderIdCache(LS_DRIVE_MONTH_FOLDERS_KEY, latestMonthCache);

  return {
    photosFolderId,
    branchFolderId,
    monthFolderId,
    folderPath,
    usedFallbackFolder: photosInfo.usedFallbackFolder,
  };
};

export const ensureAllBranchDriveFolders = async (
  accessToken: string,
  existingPhotosFolderId?: string
): Promise<Record<string, string>> => {
  const photosFolderId = existingPhotosFolderId || (await ensurePhotosFolderId(accessToken));
  const result: Record<string, string> = {};
  for (const branchCode of ALL_BRANCH_CODES) {
    result[branchCode] = await ensureBranchFolderId(accessToken, photosFolderId, branchCode);
  }
  return result;
};

export const ensureDriveFolders = async (
  accessToken: string
): Promise<{ rootFolderId: string; docsFolderId: string; photosFolderId: string }> => {
  const rootFolderId = await ensureRootFolderId(accessToken);

  let docsFolderId = localStorage.getItem(LS_DRIVE_DOCS_FOLDER_KEY);
  if (!docsFolderId || !(await verifyFolderExists(accessToken, docsFolderId))) {
    docsFolderId = await findOrCreateFolderDeduplicated(
      `docs:${rootFolderId}`,
      accessToken,
      APP_DRIVE_DOCS_SUBFOLDER_NAME,
      rootFolderId
    );
    localStorage.setItem(LS_DRIVE_DOCS_FOLDER_KEY, docsFolderId);
  }

  const photosFolderId = await ensurePhotosFolderId(accessToken, rootFolderId);

  return { rootFolderId, docsFolderId, photosFolderId };
};

export const uploadFileToDrive = async (
  accessToken: string,
  file: File,
  options: {
    targetFolder: 'documents' | 'photos';
    customFileName?: string;
    description?: string;
    branchId?: string;
    monthFolder?: string;
    uploadDate?: Date;
  }
): Promise<UploadedDriveFile> => {
  let parentFolderId: string;
  let resolvedFolderPath: string | undefined;
  let resolvedBranchFolder: string | undefined;
  let resolvedMonthFolder: string | undefined;
  let usedFallbackFolder = false;

  const normalizedBranch =
    options.targetFolder === 'photos' ? normalizeBranchFolderCode(options.branchId) : null;

  if (options.targetFolder === 'photos' && normalizedBranch) {
    const monthFolderName =
      options.monthFolder?.trim().toUpperCase() ||
      getMonthFolderName(options.uploadDate || new Date());
    const targetFolders = await ensureBranchMonthPhotoFolder(
      accessToken,
      normalizedBranch,
      monthFolderName
    );
    parentFolderId = targetFolders.monthFolderId;
    resolvedFolderPath = targetFolders.folderPath;
    resolvedBranchFolder = normalizedBranch;
    resolvedMonthFolder = monthFolderName;
    usedFallbackFolder = targetFolders.usedFallbackFolder;
  } else {
    const folders = await ensureDriveFolders(accessToken);
    parentFolderId =
      options.targetFolder === 'photos' ? folders.photosFolderId : folders.docsFolderId;
    resolvedFolderPath = `${APP_DRIVE_ROOT_FOLDER_NAME} / ${
      options.targetFolder === 'photos'
        ? APP_DRIVE_PHOTOS_SUBFOLDER_NAME
        : APP_DRIVE_DOCS_SUBFOLDER_NAME
    }`;
  }

  const finalName = options.customFileName || file.name;
  const mimeType = getMimeTypeForFile(finalName, file.type);

  const metadata = {
    name: finalName,
    mimeType,
    parents: [parentFolderId],
    ...(options.description ? { description: options.description } : {}),
  };

  // Build strict RFC 2387 multipart/related payload (recommended by Google Drive v3 API)
  const boundary = `cpn_drive_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const metadataPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;
  const closingBoundary = `\r\n--${boundary}--`;

  const fileBytes = await file.arrayBuffer();
  const multipartBody = new Blob([metadataPart, fileBytes, closingBoundary], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink,webContentLink,thumbnailLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  handleDriveAuthStatus(res);

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`อัปโหลดไฟล์ไปยัง Google Drive ไม่สำเร็จ (HTTP ${res.status}): ${errText}`);
  }

  const uploaded = await res.json();
  const fileId = uploaded.id as string;
  return {
    id: fileId,
    name: uploaded.name || finalName,
    mimeType: uploaded.mimeType || mimeType,
    size: Number(uploaded.size) || file.size,
    webViewLink: uploaded.webViewLink || getDriveFileViewUrl(fileId),
    webContentLink: uploaded.webContentLink || getDriveFileDownloadUrl(fileId),
    thumbnailLink: uploaded.thumbnailLink,
    folderId: parentFolderId,
    folderPath: resolvedFolderPath,
    branchFolder: resolvedBranchFolder,
    monthFolder: resolvedMonthFolder,
    usedFallbackFolder,
  };
};

export const fetchDriveFileAsBlob = async (
  accessToken: string,
  fileId: string
): Promise<Blob> => {
  const res = await fetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  handleDriveAuthStatus(res);

  if (!res.ok) {
    throw new Error('ไม่สามารถดาวน์โหลดไฟล์จาก Google Drive ได้');
  }

  return res.blob();
};

export const deleteFileFromDrive = async (
  accessToken: string,
  fileId: string
): Promise<void> => {
  const res = await fetch(`${DRIVE_API_BASE}/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  handleDriveAuthStatus(res);

  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`ไม่สามารถลบไฟล์จาก Google Drive ได้: ${errText}`);
  }
};

export const findSpreadsheetByName = async (
  accessToken: string,
  title: string
): Promise<string | null> => {
  const safeTitle = title.replace(/'/g, "\\'");
  const q = `name = '${safeTitle}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`;
  const res = await fetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&orderBy=modifiedTime desc&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleDriveAuthStatus(res);
  if (!res.ok) return null;
  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id as string;
  }
  return null;
};

export const clearStoredDriveFolders = () => {
  inFlightFolderPromises.clear();
  localStorage.removeItem(LS_DRIVE_ROOT_FOLDER_KEY);
  localStorage.removeItem(LS_DRIVE_DOCS_FOLDER_KEY);
  localStorage.removeItem(LS_DRIVE_PHOTOS_FOLDER_KEY);
  localStorage.removeItem(LS_DRIVE_BRANCH_FOLDERS_KEY);
  localStorage.removeItem(LS_DRIVE_MONTH_FOLDERS_KEY);
};
