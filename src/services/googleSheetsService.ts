import { Branch, StoreFitting, User, DrawingDocument } from '../types';
import {
  GOOGLE_OAUTH_SCOPES_LIST,
  GoogleAuthExpiredError,
  clearCachedGoogleToken,
  getGoogleAccessToken,
  signInWithGoogle,
  signOutGoogle,
} from './firebaseAuth';
import {
  ensureDriveFolders,
  ensureAllBranchDriveFolders,
  findSpreadsheetByName,
  getDriveFolderUrl,
  getMimeTypeForFile,
  clearStoredDriveFolders,
} from './googleDriveService';

// Preserve combined OAuth scopes for Sheets + Drive (.pdf, .jpg, .png, .heic) + Profile
export const GOOGLE_OAUTH_SCOPES = GOOGLE_OAUTH_SCOPES_LIST.join(' ');
export const MASTER_SPREADSHEET_TITLE = 'CPN Fit Out Tracker - Central Database (Online)';

const LS_SPREADSHEET_ID_KEY = 'cpn_google_spreadsheet_id_v1';
const LS_USER_PROFILE_KEY = 'cpn_google_user_profile_v1';

// Required tabs in the Google Sheets database
const REQUIRED_SHEETS: Array<{
  title: string;
  tabColor: { red: number; green: number; blue: number };
}> = [
  { title: 'Users', tabColor: { red: 0.96, green: 0.65, blue: 0.14 } },
  { title: 'Stores', tabColor: { red: 0.16, green: 0.5, blue: 0.95 } },
  { title: 'Branches', tabColor: { red: 0.1, green: 0.74, blue: 0.61 } },
  { title: 'Documents', tabColor: { red: 0.65, green: 0.33, blue: 0.96 } },
  { title: 'MediaFiles', tabColor: { red: 0.92, green: 0.28, blue: 0.6 } },
  { title: 'SyncLog', tabColor: { red: 0.45, green: 0.53, blue: 0.64 } },
];

export interface GoogleUserProfile {
  email: string;
  name: string;
  picture?: string;
}

export interface SyncResult {
  success: boolean;
  message: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  driveFolderId?: string;
  driveFolderUrl?: string;
  syncedAt?: string;
  data?: {
    branches?: Branch[];
    stores?: StoreFitting[];
    users?: User[];
    documents?: DrawingDocument[];
  };
}

// 1. In-memory access token getter (never persisted in localStorage)
export const getStoredAccessToken = (): string | null => {
  return getGoogleAccessToken();
};

export const clearGoogleAuth = () => {
  void signOutGoogle();
  localStorage.removeItem(LS_USER_PROFILE_KEY);
  clearStoredDriveFolders();
};

export const getStoredSpreadsheetId = (): string | null => {
  const id = localStorage.getItem(LS_SPREADSHEET_ID_KEY);
  // Ignore legacy placeholder id
  if (!id || id === 'cpn-fitout-central-db-master') return null;
  return id;
};

export const saveSpreadsheetId = (id: string) => {
  localStorage.setItem(LS_SPREADSHEET_ID_KEY, id.trim());
};

export const clearSpreadsheetId = () => {
  localStorage.removeItem(LS_SPREADSHEET_ID_KEY);
};

export const saveUserProfile = (profile: GoogleUserProfile) => {
  localStorage.setItem(LS_USER_PROFILE_KEY, JSON.stringify(profile));
};

export const getStoredUserProfile = (): GoogleUserProfile | null => {
  const raw = localStorage.getItem(LS_USER_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const getSpreadsheetUrl = (spreadsheetId?: string | null): string => {
  const id = spreadsheetId || getStoredSpreadsheetId();
  if (!id) return 'https://docs.google.com/spreadsheets';
  return `https://docs.google.com/spreadsheets/d/${id}/edit`;
};

// Keep cell payload safely under Google Sheets' 50,000-character cell limit
const safeCellValue = (val?: string | null): string => {
  if (!val) return '';
  if (val.length > 45000) {
    // Strip oversized inline base64 strings (real files live in Google Drive)
    return '';
  }
  return val;
};

const getFileExtension = (fileName?: string): string => {
  if (!fileName || !fileName.includes('.')) return '';
  return '.' + fileName.split('.').pop()!.toLowerCase();
};

const handleSheetsAuthStatus = (res: Response) => {
  if (res.status === 401) {
    clearCachedGoogleToken();
    throw new GoogleAuthExpiredError();
  }
};

// 2. Request Google Sign-In via Firebase Auth Popup (client-side only)
export const requestGoogleLogin = async (): Promise<{
  accessToken: string;
  userProfile: GoogleUserProfile;
}> => {
  const { user, accessToken } = await signInWithGoogle();
  const profile: GoogleUserProfile = {
    email: user.email || '',
    name: user.displayName || user.email || 'Google User',
    picture: user.photoURL || undefined,
  };
  saveUserProfile(profile);
  return { accessToken, userProfile: profile };
};

// Ensure all required tabs exist on an existing spreadsheet
export const ensureRequiredSheets = async (
  accessToken: string,
  spreadsheetId: string
): Promise<string[]> => {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties(sheetId,title,gridProperties.columnCount)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  handleSheetsAuthStatus(metaRes);

  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`ไม่สามารถตรวจสอบโครงสร้าง Google Sheet ได้: ${errText}`);
  }

  const meta = await metaRes.json();
  const sheetsMeta: any[] = meta.sheets || [];
  const existingTitles: string[] = sheetsMeta
    .map((s: any) => s?.properties?.title)
    .filter(Boolean);

  const missingSheets = REQUIRED_SHEETS.filter(
    (req) => !existingTitles.includes(req.title)
  );

  const requests: any[] = missingSheets.map((s) => ({
    addSheet: {
      properties: {
        title: s.title,
        tabColor: s.tabColor,
        gridProperties: {
          columnCount: s.title === 'Stores' ? 35 : 26,
          rowCount: 1000,
        },
      },
    },
  }));

  // Ensure existing Stores tab has enough columns for A:AG (previousProgress columns)
  const storesSheet = sheetsMeta.find((s: any) => s?.properties?.title === 'Stores');
  const storesCols = storesSheet?.properties?.gridProperties?.columnCount ?? 26;
  if (storesSheet && storesCols < 35) {
    requests.push({
      updateSheetProperties: {
        properties: {
          sheetId: storesSheet.properties.sheetId,
          gridProperties: {
            columnCount: 35,
          },
        },
        fields: 'gridProperties.columnCount',
      },
    });
  }

  if (requests.length > 0) {
    const addRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      }
    );
    handleSheetsAuthStatus(addRes);
    if (!addRes.ok) {
      const errText = await addRes.text();
      throw new Error(`ไม่สามารถอัปเดตโครงสร้างตารางข้อมูลใน Google Sheet ได้: ${errText}`);
    }
  }

  return [...existingTitles, ...missingSheets.map((s) => s.title)];
};

// 3. Find, Link, or Create Master Database Google Sheet + Drive Folders
export const findOrCreateMasterSpreadsheet = async (
  accessToken: string,
  initialData: {
    branches: Branch[];
    stores: StoreFitting[];
    users: User[];
    documents: DrawingDocument[];
  },
  preferredSpreadsheetId?: string | null
): Promise<{
  spreadsheetId: string;
  spreadsheetUrl: string;
  driveFolderId: string;
  driveFolderUrl: string;
  isNew: boolean;
}> => {
  // Always ensure Drive folders for .pdf, .jpg, .png, .heic storage exist
  const folders = await ensureDriveFolders(accessToken);
  const driveFolderId = folders.rootFolderId;
  const driveFolderUrl = getDriveFolderUrl(driveFolderId) || 'https://drive.google.com';

  // Ensure all 6 branch folders (CMA, CMI, CRI, LPG, PNL, NKW) exist under SitePhotos folder
  try {
    await ensureAllBranchDriveFolders(accessToken, folders.photosFolderId);
  } catch (err) {
    if (err instanceof GoogleAuthExpiredError) throw err;
    console.warn('Branch Drive folder initialization warning:', err);
  }

  // 3a. Try explicit preferred ID or saved spreadsheet ID
  const candidateId = preferredSpreadsheetId?.trim() || getStoredSpreadsheetId();
  if (candidateId) {
    try {
      const checkRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${candidateId}?fields=spreadsheetId,properties.title`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      handleSheetsAuthStatus(checkRes);
      if (checkRes.ok) {
        saveSpreadsheetId(candidateId);
        await ensureRequiredSheets(accessToken, candidateId);
        return {
          spreadsheetId: candidateId,
          spreadsheetUrl: getSpreadsheetUrl(candidateId),
          driveFolderId,
          driveFolderUrl,
          isNew: false,
        };
      }
    } catch (e) {
      if (e instanceof GoogleAuthExpiredError) throw e;
      console.warn('Existing spreadsheet check error:', e);
    }
  }

  // 3b. Search Drive for an existing master sheet created by this app
  const existingDriveSheetId = await findSpreadsheetByName(
    accessToken,
    MASTER_SPREADSHEET_TITLE
  );
  if (existingDriveSheetId) {
    saveSpreadsheetId(existingDriveSheetId);
    await ensureRequiredSheets(accessToken, existingDriveSheetId);
    return {
      spreadsheetId: existingDriveSheetId,
      spreadsheetUrl: getSpreadsheetUrl(existingDriveSheetId),
      driveFolderId,
      driveFolderUrl,
      isNew: false,
    };
  }

  // 3c. Create new Master Spreadsheet with all 6 tables
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: MASTER_SPREADSHEET_TITLE,
        locale: 'th_TH',
        autoRecalc: 'ON_CHANGE',
      },
      sheets: REQUIRED_SHEETS.map((s) => ({
        properties: {
          title: s.title,
          tabColor: s.tabColor,
          gridProperties: {
            columnCount: s.title === 'Stores' ? 35 : 26,
            rowCount: 1000,
          },
        },
      })),
    }),
  });
  handleSheetsAuthStatus(createRes);

  if (!createRes.ok) {
    const errorText = await createRes.text();
    throw new Error(`ไม่สามารถสร้าง Google Sheets Database ได้: ${errorText}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId as string;
  saveSpreadsheetId(spreadsheetId);

  // Initialize all sheets with headers and initial rows
  await writeFullDatabaseToSheets(accessToken, spreadsheetId, initialData);

  return {
    spreadsheetId,
    spreadsheetUrl: getSpreadsheetUrl(spreadsheetId),
    driveFolderId,
    driveFolderUrl,
    isNew: true,
  };
};

// 4. Write Full Database to Sheets (Sync UP)
export const writeFullDatabaseToSheets = async (
  accessToken: string,
  spreadsheetId: string,
  data: {
    branches: Branch[];
    stores: StoreFitting[];
    users: User[];
    documents: DrawingDocument[];
  }
): Promise<void> => {
  await ensureRequiredSheets(accessToken, spreadsheetId);

  // Format 1: Users (A:Q)
  const userHeaders = [
    'ID',
    'Username',
    'Password',
    'Name',
    'Role',
    'BranchId',
    'Position',
    'Department',
    'Discipline',
    'EmployeeId',
    'Phone',
    'Email',
    'LineId',
    'Avatar',
    'Status',
    'Notes',
    'CreatedAt',
  ];

  const userRows = data.users.map((u) => [
    u.id || '',
    u.username || '',
    u.password || (u.role === 'admin' ? 'admin1234' : '1234'),
    u.name || '',
    u.role || 'branch_staff',
    u.branchId || '',
    u.position || '',
    u.department || '',
    u.discipline || 'all',
    u.employeeId || '',
    u.phone || '',
    u.email || '',
    u.lineId || '',
    safeCellValue(u.avatar),
    u.status || 'active',
    u.notes || '',
    u.createdAt || new Date().toISOString().split('T')[0],
  ]);

  // Format 2: Stores (A:AG) — includes Drive file metadata & previousProgress snapshot
  const storeHeaders = [
    'ID',
    'BranchId',
    'StoreName',
    'UnitNo',
    'Zone',
    'Category',
    'GrandOpeningDate',
    'Status',
    'Electrical_%',
    'HVAC_%',
    'Sanitary_%',
    'OverallSystems_%',
    'Architectural_%',
    'AverageProgress_%',
    'ContractorName',
    'ContractorPhone',
    'ReporterName',
    'SitePhotoUrl',
    'LastSubmittedAt',
    'Notes',
    'UpdatedAt',
    'SitePhotoDriveFileId',
    'SitePhotoDriveViewLink',
    'SitePhotoFileName',
    'SitePhotoMimeType',
    'IsPartitionOpened',
    'PartitionOpenedAt',
    'Prev_Electrical_%',
    'Prev_HVAC_%',
    'Prev_Sanitary_%',
    'Prev_OverallSystems_%',
    'Prev_Architectural_%',
    'Prev_SubmittedAt',
  ];

  const storeRows = data.stores.map((s) => {
    const avgProg = Math.round(
      (s.progress.electrical +
        s.progress.hvac +
        s.progress.sanitary +
        s.progress.overallSystems +
        s.progress.architectural) /
        5
    );
    const photoLinkForSheet = s.sitePhotoDriveViewLink || safeCellValue(s.sitePhotoUrl);
    return [
      s.id || '',
      s.branchId || '',
      s.storeName || '',
      s.unitNo || '',
      s.zone || '',
      s.category || '',
      s.grandOpeningDate || '',
      s.status || 'under_construction',
      s.progress.electrical ?? 0,
      s.progress.hvac ?? 0,
      s.progress.sanitary ?? 0,
      s.progress.overallSystems ?? 0,
      s.progress.architectural ?? 0,
      avgProg,
      s.contractorName || '',
      s.contractorPhone || '',
      s.reporterName || '',
      photoLinkForSheet,
      s.lastSubmittedAt || '',
      s.notes || '',
      s.updatedAt || new Date().toISOString().split('T')[0],
      s.sitePhotoDriveFileId || '',
      s.sitePhotoDriveViewLink || '',
      s.sitePhotoFileName || '',
      s.sitePhotoMimeType || '',
      s.isPartitionOpened ? 'TRUE' : 'FALSE',
      s.partitionOpenedAt || '',
      s.previousProgress ? s.previousProgress.electrical : '',
      s.previousProgress ? s.previousProgress.hvac : '',
      s.previousProgress ? s.previousProgress.sanitary : '',
      s.previousProgress ? s.previousProgress.overallSystems : '',
      s.previousProgress ? s.previousProgress.architectural : '',
      s.previousSubmittedAt || '',
    ];
  });

  // Format 3: Branches (A:J)
  const branchHeaders = [
    'ID',
    'Code',
    'NameTh',
    'NameEn',
    'HeaderBgClass',
    'HeaderColor',
    'DrawingCount',
    'DrawingReviewCount',
    'AppointmentCount',
    'TotalDecoratingShops',
  ];

  const branchRows = data.branches.map((b) => [
    b.id || '',
    b.code || '',
    b.nameTh || '',
    b.nameEn || '',
    b.headerBgClass || '',
    b.headerColor || '',
    b.metrics.drawingCount ?? 0,
    b.metrics.drawingReviewCount ?? 0,
    b.metrics.appointmentCount ?? 0,
    b.metrics.totalDecoratingShops ?? 0,
  ]);

  // Format 4: Documents (A:V) — includes Drive metadata & MIME type (.pdf, .jpg, .png, .heic)
  const documentHeaders = [
    'ID',
    'StoreID',
    'StoreName',
    'BranchID',
    'UnitNo',
    'FileName',
    'FileType',
    'FileSize',
    'Category',
    'Status',
    'Revision',
    'UploadedAt',
    'UploadedTime',
    'UploadedBy',
    'Notes',
    'InspectorComments',
    'ApprovalDate',
    'ApprovedBy',
    'MimeType',
    'DriveFileId',
    'DriveViewLink',
    'DriveDownloadLink',
  ];

  const documentRows = data.documents.map((d) => [
    d.id || '',
    d.storeId || '',
    d.storeName || '',
    d.branchId || '',
    d.unitNo || '',
    d.fileName || '',
    d.fileType || 'pdf',
    d.fileSize || '',
    d.category || 'shop_drawing',
    d.status || 'pending_review',
    d.revision || 'Rev.00',
    d.uploadedAt || '',
    d.uploadedTime || '',
    d.uploadedBy || '',
    d.notes || '',
    d.inspectorComments || '',
    d.approvalDate || '',
    d.approvedBy || '',
    d.mimeType || getMimeTypeForFile(d.fileName),
    d.driveFileId || '',
    d.driveViewLink || '',
    d.driveDownloadLink || '',
  ]);

  // Format 5: MediaFiles index (A:N) — consolidated index of all .pdf, .jpg, .png, .heic files
  const mediaHeaders = [
    'RecordID',
    'Source',
    'BranchID',
    'StoreID',
    'StoreName',
    'FileName',
    'Extension',
    'MimeType',
    'FileSize',
    'Storage',
    'DriveFileId',
    'DriveViewLink',
    'UploadedAt',
    'UploadedBy',
  ];

  const docMediaRows = data.documents.map((d) => [
    d.id || '',
    'document',
    d.branchId || '',
    d.storeId || '',
    d.storeName || '',
    d.fileName || '',
    getFileExtension(d.fileName),
    d.mimeType || getMimeTypeForFile(d.fileName),
    d.fileSize || '',
    d.driveFileId ? 'Google Drive' : 'Metadata Only',
    d.driveFileId || '',
    d.driveViewLink || '',
    `${d.uploadedAt || ''} ${d.uploadedTime || ''}`.trim(),
    d.uploadedBy || '',
  ]);

  const photoMediaRows = data.stores
    .filter((s) => s.sitePhotoDriveFileId || s.sitePhotoFileName || s.sitePhotoUrl)
    .map((s) => {
      const fName = s.sitePhotoFileName || `${s.storeName}_site_photo.jpg`;
      return [
        `photo-${s.id}`,
        'site_photo',
        s.branchId || '',
        s.id || '',
        s.storeName || '',
        fName,
        getFileExtension(fName),
        s.sitePhotoMimeType || getMimeTypeForFile(fName),
        '',
        s.sitePhotoDriveFileId ? 'Google Drive' : 'Local Preview',
        s.sitePhotoDriveFileId || '',
        s.sitePhotoDriveViewLink || safeCellValue(s.sitePhotoUrl),
        s.lastSubmittedAt || s.updatedAt || '',
        s.reporterName || '',
      ];
    });

  const mediaRows = [...docMediaRows, ...photoMediaRows];

  // Format 6: SyncLog Entry
  const nowStr = new Date().toLocaleString('th-TH');
  const syncLogHeaders = [
    'Timestamp',
    'Action',
    'StoresCount',
    'BranchesCount',
    'UsersCount',
    'DocumentsCount',
    'MediaFilesCount',
    'Status',
  ];
  const newSyncLogRow = [
    nowStr,
    'Sync to Google Sheets & Drive',
    data.stores.length,
    data.branches.length,
    data.users.length,
    data.documents.length,
    mediaRows.length,
    'SUCCESS',
  ];

  // Clear existing rows first so deleted records do not linger in Sheets
  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ranges: [
          'Users!A1:Q1000',
          'Stores!A1:AG1000',
          'Branches!A1:J100',
          'Documents!A1:V1000',
          'MediaFiles!A1:N2000',
        ],
      }),
    }
  );
  handleSheetsAuthStatus(clearRes);

  const updateData = [
    { range: 'Users!A1:Q1000', values: [userHeaders, ...userRows] },
    { range: 'Stores!A1:AG1000', values: [storeHeaders, ...storeRows] },
    { range: 'Branches!A1:J100', values: [branchHeaders, ...branchRows] },
    { range: 'Documents!A1:V1000', values: [documentHeaders, ...documentRows] },
    { range: 'MediaFiles!A1:N2000', values: [mediaHeaders, ...mediaRows] },
    { range: 'SyncLog!A1:H1', values: [syncLogHeaders] },
  ];

  const batchRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: updateData,
      }),
    }
  );
  handleSheetsAuthStatus(batchRes);

  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`ซิงค์ข้อมูลไปยัง Google Sheets ไม่สำเร็จ: ${errText}`);
  }

  // Append new row to SyncLog
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/SyncLog!A2:H:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [newSyncLogRow],
      }),
    }
  ).catch((e) => console.warn('Could not append to SyncLog:', e));
};

// 5. Read Full Database from Sheets (Sync DOWN)
export const readFullDatabaseFromSheets = async (
  accessToken: string,
  spreadsheetId: string
): Promise<{
  branches: Branch[];
  stores: StoreFitting[];
  users: User[];
  documents: DrawingDocument[];
}> => {
  await ensureRequiredSheets(accessToken, spreadsheetId);

  const ranges = [
    'Users!A1:Q1000',
    'Stores!A1:AG1000',
    'Branches!A1:J100',
    'Documents!A1:V1000',
  ];
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&')}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  handleSheetsAuthStatus(res);

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ดึงข้อมูลจาก Google Sheets ไม่สำเร็จ: ${err}`);
  }

  const resData = await res.json();
  const valueRanges = resData.valueRanges || [];

  // Parse Users
  const userRaw = valueRanges[0]?.values || [];
  const parsedUsers: User[] = [];
  if (userRaw.length > 1) {
    for (let i = 1; i < userRaw.length; i++) {
      const r = userRaw[i];
      if (!r[0] && !r[1]) continue;
      parsedUsers.push({
        id: r[0] || `usr-${Date.now()}-${i}`,
        username: (r[1] || '').trim(),
        password: (r[2] || '').trim(),
        name: r[3] || '',
        role: (r[4] === 'admin' ? 'admin' : 'branch_staff') as 'admin' | 'branch_staff',
        branchId: r[5] || undefined,
        position: r[6] || undefined,
        department: r[7] || undefined,
        discipline: r[8] || 'all',
        employeeId: r[9] || undefined,
        phone: r[10] || undefined,
        email: r[11] || undefined,
        lineId: r[12] || undefined,
        avatar: r[13] || undefined,
        status: (r[14] as any) || 'active',
        notes: r[15] || undefined,
        createdAt: r[16] || undefined,
      });
    }
  }

  // Parse Stores
  const storeRaw = valueRanges[1]?.values || [];
  const parsedStores: StoreFitting[] = [];
  if (storeRaw.length > 1) {
    for (let i = 1; i < storeRaw.length; i++) {
      const r = storeRaw[i];
      if (!r[0] && !r[2]) continue;
      const hasPrevProgress = [r[27], r[28], r[29], r[30], r[31]].some(
        (v) => v !== undefined && v !== null && String(v).trim() !== ''
      );
      parsedStores.push({
        id: r[0] || `store-${Date.now()}-${i}`,
        branchId: r[1] || 'CMA',
        storeName: r[2] || '',
        unitNo: r[3] || '',
        zone: r[4] || '',
        category: r[5] || 'General',
        grandOpeningDate: r[6] || '',
        status: (r[7] as any) || 'under_construction',
        progress: {
          electrical: parseFloat(r[8]) || 0,
          hvac: parseFloat(r[9]) || 0,
          sanitary: parseFloat(r[10]) || 0,
          overallSystems: parseFloat(r[11]) || 0,
          architectural: parseFloat(r[12]) || 0,
        },
        previousProgress: hasPrevProgress
          ? {
              electrical: parseFloat(r[27]) || 0,
              hvac: parseFloat(r[28]) || 0,
              sanitary: parseFloat(r[29]) || 0,
              overallSystems: parseFloat(r[30]) || 0,
              architectural: parseFloat(r[31]) || 0,
            }
          : undefined,
        previousSubmittedAt: r[32] || undefined,
        contractorName: r[14] || '',
        contractorPhone: r[15] || '',
        reporterName: r[16] || undefined,
        sitePhotoUrl: r[17] || undefined,
        lastSubmittedAt: r[18] || undefined,
        notes: r[19] || '',
        updatedAt: r[20] || new Date().toISOString().split('T')[0],
        sitePhotoDriveFileId: r[21] || undefined,
        sitePhotoDriveViewLink: r[22] || undefined,
        sitePhotoFileName: r[23] || undefined,
        sitePhotoMimeType: r[24] || undefined,
        isPartitionOpened: r[25] === 'TRUE' || r[25] === true,
        partitionOpenedAt: r[26] || undefined,
        milestones: [],
      });
    }
  }

  // Parse Branches
  const branchRaw = valueRanges[2]?.values || [];
  const parsedBranches: Branch[] = [];
  if (branchRaw.length > 1) {
    for (let i = 1; i < branchRaw.length; i++) {
      const r = branchRaw[i];
      if (!r[0] && !r[1]) continue;
      parsedBranches.push({
        id: r[0] || '',
        code: r[1] || r[0] || '',
        nameTh: r[2] || '',
        nameEn: r[3] || '',
        headerBgClass: r[4] || 'bg-blue-600 text-white',
        headerColor: r[5] || '#2563eb',
        metrics: {
          drawingCount: parseInt(r[6], 10) || 0,
          drawingReviewCount: parseInt(r[7], 10) || 0,
          appointmentCount: parseInt(r[8], 10) || 0,
          totalDecoratingShops: parseInt(r[9], 10) || 0,
        },
      });
    }
  }

  // Parse Documents
  const docRaw = valueRanges[3]?.values || [];
  const parsedDocs: DrawingDocument[] = [];
  if (docRaw.length > 1) {
    for (let i = 1; i < docRaw.length; i++) {
      const r = docRaw[i];
      if (!r[0] && !r[5]) continue;
      parsedDocs.push({
        id: r[0] || `doc-${Date.now()}-${i}`,
        storeId: r[1] || '',
        storeName: r[2] || '',
        branchId: r[3] || '',
        unitNo: r[4] || undefined,
        fileName: r[5] || 'document.pdf',
        fileType: (r[6] as any) || 'pdf',
        fileSize: r[7] || '1.0 MB',
        category: (r[8] as any) || 'shop_drawing',
        status: (r[9] as any) || 'pending_review',
        revision: r[10] || 'Rev.00',
        uploadedAt: r[11] || '',
        uploadedTime: r[12] || '',
        uploadedBy: r[13] || '',
        notes: r[14] || '',
        inspectorComments: r[15] || undefined,
        approvalDate: r[16] || undefined,
        approvedBy: r[17] || undefined,
        mimeType: r[18] || getMimeTypeForFile(r[5] || ''),
        driveFileId: r[19] || undefined,
        driveViewLink: r[20] || undefined,
        driveDownloadLink: r[21] || undefined,
      });
    }
  }

  return {
    users: parsedUsers,
    stores: parsedStores,
    branches: parsedBranches,
    documents: parsedDocs,
  };
};

// 6. Online Authentication check against Google Sheets
export const checkOnlineAuthFromGoogleSheet = async (
  username: string,
  password?: string
): Promise<{ success: boolean; user?: User; message?: string }> => {
  const token = getStoredAccessToken();
  const spreadsheetId = getStoredSpreadsheetId();

  if (!token || !spreadsheetId) {
    return { success: false, message: 'Google Sheets ยังไม่เชื่อมต่อ' };
  }

  try {
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Users!A1:Q1000`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    handleSheetsAuthStatus(res);

    if (!res.ok) {
      return { success: false, message: 'ไม่สามารถอ่านข้อมูลผู้ใช้จาก Google Sheets ได้' };
    }

    const json = await res.json();
    const rows = json.values || [];
    if (rows.length <= 1) {
      return { success: false, message: 'ไม่มีข้อมูลผู้ใช้ใน Google Sheets' };
    }

    const cleanUsername = username.trim().toLowerCase();
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const uName = (r[1] || '').trim().toLowerCase();
      if (uName === cleanUsername) {
        const storedPass = (r[2] || '').trim();
        const role = r[4] === 'admin' ? 'admin' : 'branch_staff';
        const expectedPass = storedPass || (role === 'admin' ? 'admin1234' : '1234');

        if (password !== undefined && password.trim() !== expectedPass) {
          return {
            success: false,
            message: 'รหัสผ่านไม่ถูกต้อง',
          };
        }

        const foundUser: User = {
          id: r[0] || `usr-${Date.now()}`,
          username: r[1] || cleanUsername,
          password: storedPass,
          name: r[3] || cleanUsername,
          role,
          branchId: r[5] || undefined,
          position: r[6] || undefined,
          department: r[7] || undefined,
          discipline: r[8] || 'all',
          employeeId: r[9] || undefined,
          phone: r[10] || undefined,
          email: r[11] || undefined,
          lineId: r[12] || undefined,
          avatar: r[13] || undefined,
          status: r[14] || 'active',
          notes: r[15] || undefined,
          createdAt: r[16] || undefined,
        };

        return { success: true, user: foundUser };
      }
    }

    return { success: false, message: 'ไม่พบบัญชีผู้ใช้นี้ใน Google Sheets Database' };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์ออนไลน์',
    };
  }
};
