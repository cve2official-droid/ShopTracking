import { Branch, StoreFitting, User, DrawingDocument } from '../types';

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string; expires_in?: number }) => void;
            error_callback?: (err: any) => void;
          }) => {
            requestAccessToken: (options?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

// Config constants
export const GOOGLE_OAUTH_CLIENT_ID = '341203159679-qpkn8hr82bcrsu8pck9uufcfjssktj54.apps.googleusercontent.com';
export const GOOGLE_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ');

const LS_TOKEN_KEY = 'cpn_google_access_token_v1';
const LS_TOKEN_EXPIRES_KEY = 'cpn_google_token_expires_v1';
const LS_SPREADSHEET_ID_KEY = 'cpn_google_spreadsheet_id_v1';
const LS_USER_PROFILE_KEY = 'cpn_google_user_profile_v1';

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
  syncedAt?: string;
  data?: {
    branches?: Branch[];
    stores?: StoreFitting[];
    users?: User[];
    documents?: DrawingDocument[];
  };
}

// 1. Get stored or active Access Token
export const getStoredAccessToken = (): string | null => {
  const token = localStorage.getItem(LS_TOKEN_KEY);
  const expiresAt = localStorage.getItem(LS_TOKEN_EXPIRES_KEY);
  if (!token || !expiresAt) return null;

  const expTime = parseInt(expiresAt, 10);
  if (Date.now() > expTime - 60000) {
    // Expired or about to expire in 1 minute
    localStorage.removeItem(LS_TOKEN_KEY);
    localStorage.removeItem(LS_TOKEN_EXPIRES_KEY);
    return null;
  }
  return token;
};

export const saveAccessToken = (token: string, expiresInSeconds: number = 3500) => {
  localStorage.setItem(LS_TOKEN_KEY, token);
  localStorage.setItem(LS_TOKEN_EXPIRES_KEY, (Date.now() + expiresInSeconds * 1000).toString());
};

export const clearGoogleAuth = () => {
  localStorage.removeItem(LS_TOKEN_KEY);
  localStorage.removeItem(LS_TOKEN_EXPIRES_KEY);
  localStorage.removeItem(LS_USER_PROFILE_KEY);
};

export const getStoredSpreadsheetId = (): string | null => {
  return localStorage.getItem(LS_SPREADSHEET_ID_KEY);
};

export const saveSpreadsheetId = (id: string) => {
  localStorage.setItem(LS_SPREADSHEET_ID_KEY, id);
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

// 2. Request Google OAuth Token Client (Client-Side GIS)
export const requestGoogleLogin = (): Promise<{ accessToken: string; userProfile: GoogleUserProfile }> => {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services SDK ยังโหลดไม่เสร็จสิ้น กรุณารอสักครู่แล้วลองใหม่'));
      return;
    }

    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_OAUTH_CLIENT_ID,
        scope: GOOGLE_OAUTH_SCOPES,
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            reject(new Error(`Google Authentication Error: ${tokenResponse.error}`));
            return;
          }
          if (tokenResponse.access_token) {
            saveAccessToken(tokenResponse.access_token, tokenResponse.expires_in || 3500);

            // Fetch Google User Profile
            try {
              const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              let profile: GoogleUserProfile = {
                email: 'connected.user@google.com',
                name: 'Google User',
              };
              if (profileRes.ok) {
                const profileData = await profileRes.json();
                profile = {
                  email: profileData.email || '',
                  name: profileData.name || profileData.email || 'Google User',
                  picture: profileData.picture || '',
                };
                localStorage.setItem(LS_USER_PROFILE_KEY, JSON.stringify(profile));
              }
              resolve({ accessToken: tokenResponse.access_token, userProfile: profile });
            } catch {
              resolve({
                accessToken: tokenResponse.access_token,
                userProfile: { email: 'user@google.com', name: 'Google Connected' },
              });
            }
          } else {
            reject(new Error('ไม่ได้รับ Access Token จาก Google'));
          }
        },
        error_callback: (err) => {
          reject(err);
        },
      });

      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err) {
      reject(err);
    }
  });
};

// 3. Search or Create Master Database Google Sheet
export const findOrCreateMasterSpreadsheet = async (
  accessToken: string,
  initialData: {
    branches: Branch[];
    stores: StoreFitting[];
    users: User[];
    documents: DrawingDocument[];
  }
): Promise<{ spreadsheetId: string; spreadsheetUrl: string; isNew: boolean }> => {
  // Check if we have a valid saved spreadsheet ID
  const savedId = getStoredSpreadsheetId();
  if (savedId) {
    try {
      const checkRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${savedId}?fields=spreadsheetId,properties.title`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (checkRes.ok) {
        return {
          spreadsheetId: savedId,
          spreadsheetUrl: getSpreadsheetUrl(savedId),
          isNew: false,
        };
      }
    } catch (e) {
      console.warn('Existing spreadsheet check error, creating new one...', e);
    }
  }

  // Create new Master Spreadsheet
  const title = 'CPN Fit Out Tracker - Central Database (Online)';
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title,
        locale: 'th_TH',
        autoRecalc: 'ON_CHANGE',
      },
      sheets: [
        { properties: { title: 'Users', tabColor: { red: 0.96, green: 0.65, blue: 0.14 } } },
        { properties: { title: 'Stores', tabColor: { red: 0.16, green: 0.5, blue: 0.95 } } },
        { properties: { title: 'Branches', tabColor: { red: 0.1, green: 0.74, blue: 0.61 } } },
        { properties: { title: 'Documents', tabColor: { red: 0.65, green: 0.33, blue: 0.96 } } },
        { properties: { title: 'SyncLog', tabColor: { red: 0.45, green: 0.53, blue: 0.64 } } },
      ],
    }),
  });

  if (!createRes.ok) {
    const errorText = await createRes.text();
    throw new Error(`ไม่สามารถสร้าง Google Sheets Database ได้: ${errorText}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  saveSpreadsheetId(spreadsheetId);

  // Initialize all sheets with tables, headers and initial data
  await writeFullDatabaseToSheets(accessToken, spreadsheetId, initialData);

  return {
    spreadsheetId,
    spreadsheetUrl: getSpreadsheetUrl(spreadsheetId),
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
  // Format 1: Users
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
    u.password || (u.role === 'admin' ? 'fitout1234' : '1234'),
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
    u.avatar || '',
    u.status || 'active',
    u.notes || '',
    u.createdAt || new Date().toISOString().split('T')[0],
  ]);

  // Format 2: Stores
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
      s.sitePhotoUrl || '',
      s.lastSubmittedAt || '',
      s.notes || '',
      s.updatedAt || new Date().toISOString().split('T')[0],
    ];
  });

  // Format 3: Branches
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

  // Format 4: Documents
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
  ]);

  // Format 5: SyncLog Entry
  const nowStr = new Date().toLocaleString('th-TH');
  const syncLogHeaders = ['Timestamp', 'Action', 'StoresCount', 'BranchesCount', 'UsersCount', 'DocumentsCount', 'Status'];
  const newSyncLogRow = [
    nowStr,
    'Auto/Manual Sync to Cloud',
    data.stores.length,
    data.branches.length,
    data.users.length,
    data.documents.length,
    'SUCCESS',
  ];

  // Batch Update Values to Google Sheets
  const updateData = [
    { range: 'Users!A1:Q1000', values: [userHeaders, ...userRows] },
    { range: 'Stores!A1:U1000', values: [storeHeaders, ...storeRows] },
    { range: 'Branches!A1:J100', values: [branchHeaders, ...branchRows] },
    { range: 'Documents!A1:R1000', values: [documentHeaders, ...documentRows] },
    { range: 'SyncLog!A1:G1', values: [syncLogHeaders] },
  ];

  // First, clear existing content if needed or directly batch update
  const batchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: updateData,
    }),
  });

  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`ซิงค์ข้อมูลไปยัง Google Sheets ไม่สำเร็จ: ${errText}`);
  }

  // Append new row to SyncLog
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/SyncLog!A2:G:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      values: [newSyncLogRow],
    }),
  }).catch((e) => console.warn('Could not append to SyncLog:', e));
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
  const ranges = ['Users!A1:Q1000', 'Stores!A1:U1000', 'Branches!A1:J100', 'Documents!A1:R1000'];
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&')}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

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
        contractorName: r[14] || '',
        contractorPhone: r[15] || '',
        reporterName: r[16] || undefined,
        sitePhotoUrl: r[17] || undefined,
        lastSubmittedAt: r[18] || undefined,
        notes: r[19] || '',
        updatedAt: r[20] || new Date().toISOString().split('T')[0],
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
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Users!A1:Q1000`, {
      headers: { Authorization: `Bearer ${token}` },
    });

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
        const expectedPass = storedPass || (role === 'admin' ? 'fitout1234' : '1234');

        if (password !== undefined && password.trim() !== expectedPass) {
          return {
            success: false,
            message:
              role === 'admin'
                ? 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน Admin เริ่มต้นคือ fitout1234)'
                : 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน User เริ่มต้นคือ 1234)',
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
    return { success: false, message: err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์ออนไลน์' };
  }
};
