import { GoogleAuthExpiredError, clearCachedGoogleToken } from './firebaseAuth';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export const APP_DRIVE_ROOT_FOLDER_NAME = 'CPN Fit Out Tracker - Files';
export const APP_DRIVE_DOCS_SUBFOLDER_NAME = 'Documents';
export const APP_DRIVE_PHOTOS_SUBFOLDER_NAME = 'SitePhotos';

const LS_DRIVE_ROOT_FOLDER_KEY = 'cpn_google_drive_root_folder_id_v1';
const LS_DRIVE_DOCS_FOLDER_KEY = 'cpn_google_drive_docs_folder_id_v1';
const LS_DRIVE_PHOTOS_FOLDER_KEY = 'cpn_google_drive_photos_folder_id_v1';

export const SUPPORTED_FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.heic,.heif,.webp,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.csv';
export const SUPPORTED_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.heic,.heif,.webp,image/jpeg,image/png,image/heic,image/heif,image/webp';

export interface UploadedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  webViewLink: string;
  webContentLink: string;
  thumbnailLink?: string;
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
  const res = await fetch(`${DRIVE_API_BASE}/files/${folderId}?fields=id,trashed`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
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
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(queryParts.join(' and '))}&fields=files(id,name)&pageSize=5`,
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

  const createRes = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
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
  });
  handleDriveAuthStatus(createRes);

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`ไม่สามารถสร้างโฟลเดอร์ Google Drive ได้: ${errText}`);
  }

  const created = await createRes.json();
  return created.id as string;
};

export const ensureDriveFolders = async (
  accessToken: string
): Promise<{ rootFolderId: string; docsFolderId: string; photosFolderId: string }> => {
  let rootFolderId = localStorage.getItem(LS_DRIVE_ROOT_FOLDER_KEY);
  if (!rootFolderId || !(await verifyFolderExists(accessToken, rootFolderId))) {
    rootFolderId = await findOrCreateFolder(accessToken, APP_DRIVE_ROOT_FOLDER_NAME);
    localStorage.setItem(LS_DRIVE_ROOT_FOLDER_KEY, rootFolderId);
  }

  let docsFolderId = localStorage.getItem(LS_DRIVE_DOCS_FOLDER_KEY);
  if (!docsFolderId || !(await verifyFolderExists(accessToken, docsFolderId))) {
    docsFolderId = await findOrCreateFolder(
      accessToken,
      APP_DRIVE_DOCS_SUBFOLDER_NAME,
      rootFolderId
    );
    localStorage.setItem(LS_DRIVE_DOCS_FOLDER_KEY, docsFolderId);
  }

  let photosFolderId = localStorage.getItem(LS_DRIVE_PHOTOS_FOLDER_KEY);
  if (!photosFolderId || !(await verifyFolderExists(accessToken, photosFolderId))) {
    photosFolderId = await findOrCreateFolder(
      accessToken,
      APP_DRIVE_PHOTOS_SUBFOLDER_NAME,
      rootFolderId
    );
    localStorage.setItem(LS_DRIVE_PHOTOS_FOLDER_KEY, photosFolderId);
  }

  return { rootFolderId, docsFolderId, photosFolderId };
};

export const uploadFileToDrive = async (
  accessToken: string,
  file: File,
  options: {
    targetFolder: 'documents' | 'photos';
    customFileName?: string;
    description?: string;
  }
): Promise<UploadedDriveFile> => {
  const folders = await ensureDriveFolders(accessToken);
  const parentFolderId =
    options.targetFolder === 'photos' ? folders.photosFolderId : folders.docsFolderId;

  const finalName = options.customFileName || file.name;
  const mimeType = getMimeTypeForFile(finalName, file.type);

  const metadata = {
    name: finalName,
    mimeType,
    parents: [parentFolderId],
    ...(options.description ? { description: options.description } : {}),
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', new Blob([file], { type: mimeType }), finalName);

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,webContentLink,thumbnailLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: form,
    }
  );
  handleDriveAuthStatus(res);

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`อัปโหลดไฟล์ไปยัง Google Drive ไม่สำเร็จ: ${errText}`);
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
  localStorage.removeItem(LS_DRIVE_ROOT_FOLDER_KEY);
  localStorage.removeItem(LS_DRIVE_DOCS_FOLDER_KEY);
  localStorage.removeItem(LS_DRIVE_PHOTOS_FOLDER_KEY);
};
