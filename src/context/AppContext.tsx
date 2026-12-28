import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  Branch,
  StoreFitting,
  User,
  WorkProgress,
  BranchMetrics,
  DrawingDocument,
  GoogleSheetsSyncConfig,
} from '../types';
import { INITIAL_BRANCHES, INITIAL_STORES, DEMO_USERS, INITIAL_DOCUMENTS } from '../data/initialData';
import {
  initGoogleAuth,
  getGoogleAccessToken,
  GoogleAuthExpiredError,
} from '../services/firebaseAuth';
import {
  uploadFileToDrive,
  deleteFileFromDrive,
  getDriveFolderUrl,
  getStoredDriveRootFolderId,
  formatFileSize,
  getMimeTypeForFile,
  UploadedDriveFile,
} from '../services/googleDriveService';
import {
  getStoredAccessToken,
  getStoredSpreadsheetId,
  getStoredUserProfile,
  saveSpreadsheetId,
  clearGoogleAuth,
  requestGoogleLogin,
  findOrCreateMasterSpreadsheet,
  writeFullDatabaseToSheets,
  readFullDatabaseFromSheets,
  getSpreadsheetUrl,
  MASTER_SPREADSHEET_TITLE,
} from '../services/googleSheetsService';

type ViewMode =
  | 'all_in_one'
  | 'matrix'
  | 'analytics'
  | 'branch'
  | 'progress_input'
  | 'admin'
  | 'drawing_docs'
  | 'staff'
  | 'opened_stores';

interface AppContextType {
  currentUser: User | null;
  branches: Branch[];
  stores: StoreFitting[];
  users: User[];
  documents: DrawingDocument[];
  activeView: ViewMode;
  selectedBranchId: string; // 'ALL' or specific branch code
  login: (username: string, password?: string) => Promise<{ success: boolean; message?: string }> | { success: boolean; message?: string };
  logout: () => void;
  switchUser: (user: User) => void;
  setActiveView: (view: ViewMode) => void;
  setSelectedBranchId: (branchId: string) => void;

  // Google Sheets & Drive Cloud Database Sync
  syncConfig: GoogleSheetsSyncConfig;
  connectGoogleSheets: (customSpreadsheetId?: string) => Promise<{ success: boolean; message: string; users?: User[] }>;
  disconnectGoogleSheets: () => void;
  syncWithGoogleSheets: (direction?: 'both' | 'push' | 'pull') => Promise<{ success: boolean; message: string }>;
  refreshLatestData: () => Promise<{ success: boolean; message: string }>;
  toggleAutoSync: () => void;
  uploadFileToGoogleDrive: (
    file: File,
    targetFolder: 'documents' | 'photos',
    meta?: {
      customFileName?: string;
      description?: string;
      branchId?: string;
      monthFolder?: string;
      uploadDate?: Date;
    }
  ) => Promise<UploadedDriveFile | null>;

  // User Management (Admin only)
  addUser: (user: Omit<User, 'id'>) => { success: boolean; message?: string };
  updateUser: (id: string, user: Partial<User>) => void;
  deleteUser: (id: string) => void;

  // Store CRUD
  addStore: (store: Omit<StoreFitting, 'id' | 'updatedAt'>) => void;
  updateStore: (id: string, store: Partial<StoreFitting>) => void;
  updateStoreProgress: (id: string, progress: WorkProgress) => void;
  deleteStore: (id: string) => void;

  // Branch & Metrics Operations
  updateBranchMetrics: (branchId: string, metrics: Partial<BranchMetrics>) => void;
  addBranch: (branch: Omit<Branch, 'metrics'>) => void;
  updateBranch: (branchId: string, updated: Partial<Branch>) => void;

  // Document Operations
  addDocument: (
    doc: Omit<DrawingDocument, 'id' | 'uploadedAt' | 'uploadedTime'> & {
      uploadedAt?: string;
      uploadedTime?: string;
    }
  ) => void;
  updateDocument: (id: string, updated: Partial<DrawingDocument>) => void;
  deleteDocument: (id: string, deleteFromDrive?: boolean) => Promise<void>;

  // Helper calculations
  getBranchStores: (branchId: string) => StoreFitting[];
  getBranchAverageProgress: (branchId: string) => number;

  // Reset Data
  resetToInitialData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_STORES = 'store_fitting_app_stores_v2';
const LOCAL_STORAGE_KEY_BRANCHES = 'store_fitting_app_branches_v2';
const LOCAL_STORAGE_KEY_USERS = 'store_fitting_app_users_v2';
const LOCAL_STORAGE_KEY_DOCUMENTS = 'store_fitting_app_documents_v2';
const LOCAL_STORAGE_KEY_CURRENT_USER = 'store_fitting_app_current_user_v1';
const LOCAL_STORAGE_KEY_AUTOSYNC = 'cpn_google_autosync_v1';
const LOCAL_STORAGE_KEY_DELETED_USERS = 'store_fitting_app_deleted_users_v1';

interface DeletedUserEntry {
  id: string;
  username: string;
}

const loadDeletedUsers = (): DeletedUserEntry[] => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_DELETED_USERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveDeletedUsers = (list: DeletedUserEntry[]) => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_DELETED_USERS, JSON.stringify(list));
  } catch (e) {
    console.warn('LocalStorage deleted users save warning:', e);
  }
};

const filterOutDeletedUsers = (list: User[], protectedUserId?: string): User[] => {
  const deleted = loadDeletedUsers();
  if (deleted.length === 0) return list;
  const deletedIds = new Set(deleted.map((d) => d.id).filter(Boolean));
  const deletedUsernames = new Set(
    deleted.map((d) => (d.username || '').trim().toLowerCase()).filter(Boolean)
  );
  return list.filter((u) => {
    if (protectedUserId && u.id === protectedUserId) return true;
    const uName = (u.username || '').trim().toLowerCase();
    return !deletedIds.has(u.id) && !deletedUsernames.has(uName);
  });
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branches, setBranches] = useState<Branch[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_BRANCHES);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_BRANCHES;
  });

  const [stores, setStores] = useState<StoreFitting[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_STORES);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_STORES;
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_USERS);
    if (saved) {
      try {
        const parsed: User[] = JSON.parse(saved);
        const normalized = parsed.map((u) =>
          u.id === 'usr-admin' && (!u.password || u.password === 'fitout1234')
            ? { ...u, password: 'admin1234' }
            : u
        );
        return filterOutDeletedUsers(normalized);
      } catch (e) { console.error(e); }
    }
    return filterOutDeletedUsers(DEMO_USERS);
  });

  const [documents, setDocuments] = useState<DrawingDocument[]>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_DOCUMENTS);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_DOCUMENTS;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = sessionStorage.getItem(LOCAL_STORAGE_KEY_CURRENT_USER);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return null;
  });

  const [activeView, setActiveView] = useState<ViewMode>('analytics');
  const [selectedBranchId, setSelectedBranchIdState] = useState<string>('ALL');

  // Truthful Google Sheets & Drive sync status — only connected when live OAuth token exists in memory
  const [syncConfig, setSyncConfig] = useState<GoogleSheetsSyncConfig>(() => {
    const token = getStoredAccessToken();
    const spreadsheetId = getStoredSpreadsheetId();
    const driveFolderId = getStoredDriveRootFolderId();
    const userProfile = getStoredUserProfile();
    const autoSyncSaved = localStorage.getItem(LOCAL_STORAGE_KEY_AUTOSYNC) !== 'false';
    const isActuallyConnected = Boolean(token && spreadsheetId);

    return {
      isConnected: isActuallyConnected,
      spreadsheetId,
      spreadsheetUrl: spreadsheetId ? getSpreadsheetUrl(spreadsheetId) : null,
      spreadsheetTitle: MASTER_SPREADSHEET_TITLE,
      driveFolderId,
      driveFolderUrl: getDriveFolderUrl(driveFolderId),
      userEmail: isActuallyConnected ? userProfile?.email || null : null,
      userName: isActuallyConnected ? userProfile?.name || null : null,
      lastSyncedAt: null,
      autoSync: autoSyncSaved,
      status: isActuallyConnected ? 'connected' : 'disconnected',
      errorMessage: null,
      needsReauth: Boolean(spreadsheetId && !isActuallyConnected),
    };
  });

  const isSyncingRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSyncedLoginKeyRef = useRef<string | null>(null);

  // Sync in-memory Firebase Auth state
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (firebaseUser) => {
        const spreadsheetId = getStoredSpreadsheetId();
        const driveFolderId = getStoredDriveRootFolderId();
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: Boolean(spreadsheetId),
          spreadsheetId,
          spreadsheetUrl: spreadsheetId ? getSpreadsheetUrl(spreadsheetId) : prev.spreadsheetUrl,
          driveFolderId,
          driveFolderUrl: getDriveFolderUrl(driveFolderId) || prev.driveFolderUrl,
          userEmail: firebaseUser.email || prev.userEmail,
          userName: firebaseUser.displayName || prev.userName,
          status: spreadsheetId ? 'connected' : 'disconnected',
          needsReauth: false,
        }));
      },
      () => {
        const spreadsheetId = getStoredSpreadsheetId();
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: false,
          status: 'disconnected',
          needsReauth: Boolean(spreadsheetId),
        }));
      }
    );
    return unsubscribe;
  }, []);

  const handleAuthError = useCallback((err: unknown): string => {
    if (err instanceof GoogleAuthExpiredError) {
      setSyncConfig((prev) => ({
        ...prev,
        isConnected: false,
        status: 'error',
        needsReauth: true,
        errorMessage: err.message,
      }));
      return err.message;
    }
    return err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheets / Drive';
  }, []);

  // Enforce selected branch based on role
  const setSelectedBranchId = (branchId: string) => {
    if (currentUser?.role === 'branch_staff' && currentUser.branchId) {
      setSelectedBranchIdState(currentUser.branchId);
    } else {
      setSelectedBranchIdState(branchId);
    }
  };

  // Safe localStorage persistence (strip oversized base64 data URLs to prevent QuotaExceededError)
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_BRANCHES, JSON.stringify(branches));
    } catch (e) {
      console.warn('LocalStorage branches save warning:', e);
    }
  }, [branches]);

  useEffect(() => {
    try {
      const compactStores = stores.map((s) => {
        if (s.sitePhotoDriveFileId && s.sitePhotoUrl && s.sitePhotoUrl.startsWith('data:') && s.sitePhotoUrl.length > 100000) {
          return { ...s, sitePhotoUrl: s.sitePhotoDriveViewLink || s.sitePhotoUrl };
        }
        return s;
      });
      localStorage.setItem(LOCAL_STORAGE_KEY_STORES, JSON.stringify(compactStores));
    } catch (e) {
      console.warn('LocalStorage stores save warning:', e);
    }
  }, [stores]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(users));
    } catch (e) {
      console.warn('LocalStorage users save warning:', e);
    }
  }, [users]);

  useEffect(() => {
    try {
      // Keep Drive-backed metadata lightweight in localStorage
      const compactDocs = documents.map((d) => {
        if (d.driveFileId && d.fileDataUrl && d.fileDataUrl.length > 200000) {
          const { fileDataUrl: _omitted, ...rest } = d;
          return rest;
        }
        return d;
      });
      localStorage.setItem(LOCAL_STORAGE_KEY_DOCUMENTS, JSON.stringify(compactDocs));
    } catch (e) {
      console.warn('LocalStorage documents save warning:', e);
    }
  }, [documents]);

  useEffect(() => {
    if (currentUser) {
      sessionStorage.setItem(LOCAL_STORAGE_KEY_CURRENT_USER, JSON.stringify(currentUser));
      if (currentUser.role === 'branch_staff' && currentUser.branchId) {
        setSelectedBranchId(currentUser.branchId);
      }
    } else {
      sessionStorage.removeItem(LOCAL_STORAGE_KEY_CURRENT_USER);
    }
  }, [currentUser]);

  // Upload a binary file (.pdf, .jpg, .png, .heic, etc.) to Google Drive
  const uploadFileToGoogleDrive = useCallback(
    async (
      file: File,
      targetFolder: 'documents' | 'photos',
      meta?: {
        customFileName?: string;
        description?: string;
        branchId?: string;
        monthFolder?: string;
        uploadDate?: Date;
      }
    ): Promise<UploadedDriveFile | null> => {
      const token = getGoogleAccessToken();
      if (!token) {
        const msg = 'ยังไม่ได้เข้าสู่ระบบ Google หรือเซสชันหมดอายุ กรุณากดเชื่อมต่อ Google ก่อนอัปโหลดรูปเข้า Google Drive';
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: false,
          needsReauth: true,
          errorMessage: msg,
        }));
        throw new Error(msg);
      }

      try {
        const uploaded = await uploadFileToDrive(token, file, {
          targetFolder,
          customFileName: meta?.customFileName,
          description: meta?.description,
          branchId: meta?.branchId,
          monthFolder: meta?.monthFolder,
          uploadDate: meta?.uploadDate,
        });
        return uploaded;
      } catch (err) {
        const msg = handleAuthError(err);
        throw new Error(msg);
      }
    },
    [handleAuthError]
  );

  // Google Sheets Sync Functions
  const syncWithGoogleSheets = useCallback(
    async (direction: 'both' | 'push' | 'pull' = 'both'): Promise<{ success: boolean; message: string }> => {
      const token = getStoredAccessToken();
      const spreadsheetId = getStoredSpreadsheetId();

      if (!token || !spreadsheetId) {
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: false,
          status: 'disconnected',
          needsReauth: true,
          errorMessage: 'กรุณาเข้าสู่ระบบด้วย Google เพื่อเชื่อมต่อ Google Sheets และ Google Drive ก่อน',
        }));
        return {
          success: false,
          message: 'กรุณากด "Sign in with Google" เพื่อเชื่อมต่อฐานข้อมูลก่อนซิงค์ข้อมูล',
        };
      }

      if (isSyncingRef.current) {
        return { success: false, message: 'กำลังอยู่ระหว่างการซิงค์ข้อมูล...' };
      }

      try {
        isSyncingRef.current = true;
        setSyncConfig((prev) => ({ ...prev, status: 'syncing', errorMessage: null, needsReauth: false }));

        if (direction === 'push' || direction === 'both') {
          await writeFullDatabaseToSheets(token, spreadsheetId, {
            branches,
            stores,
            users,
            documents,
          });
        } else if (direction === 'pull') {
          const remoteData = await readFullDatabaseFromSheets(token, spreadsheetId);
          if (remoteData.branches.length > 0) setBranches(remoteData.branches);
          if (remoteData.stores.length > 0) setStores(remoteData.stores);
          if (remoteData.users.length > 0) {
            setUsers(filterOutDeletedUsers(remoteData.users, currentUser?.id));
          }
          if (remoteData.documents.length > 0) {
            setDocuments((prevDocs) => {
              // Preserve temporary local fileDataUrl previews if IDs match
              const localPreviewMap = new Map<string, string>();
              prevDocs.forEach((pd) => {
                if (pd.fileDataUrl) localPreviewMap.set(pd.id, pd.fileDataUrl);
              });
              return remoteData.documents.map((rd) => ({
                ...rd,
                fileDataUrl: localPreviewMap.get(rd.id) || rd.fileDataUrl,
              }));
            });
          }
        }

        const now = new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: true,
          status: 'connected',
          lastSyncedAt: now,
          errorMessage: null,
          needsReauth: false,
        }));

        return {
          success: true,
          message:
            direction === 'pull'
              ? `ดึงข้อมูลล่าสุดจาก Google Sheets เรียบร้อยแล้ว (${now})`
              : `บันทึกข้อมูลและดัชนีไฟล์ไปยัง Google Sheets เรียบร้อยแล้ว (${now})`,
        };
      } catch (err) {
        const errMsg = handleAuthError(err);
        setSyncConfig((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: errMsg,
        }));
        return { success: false, message: errMsg };
      } finally {
        isSyncingRef.current = false;
      }
    },
    [branches, stores, users, documents, handleAuthError]
  );

  const connectGoogleSheets = async (
    customSpreadsheetId?: string
  ): Promise<{ success: boolean; message: string; users?: User[] }> => {
    try {
      setSyncConfig((prev) => ({
        ...prev,
        status: 'syncing',
        errorMessage: null,
        needsReauth: false,
      }));

      let accessToken = getGoogleAccessToken();
      let userProfile = getStoredUserProfile();

      if (!accessToken || !userProfile) {
        const loginRes = await requestGoogleLogin();
        accessToken = loginRes.accessToken;
        userProfile = loginRes.userProfile;
      }

      // Extract ID if user pasted a full Google Sheets URL
      let normalizedCustomId: string | null = null;
      if (customSpreadsheetId?.trim()) {
        const match = customSpreadsheetId.trim().match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
        normalizedCustomId = match ? match[1] : customSpreadsheetId.trim();
      }

      const sheetResult = await findOrCreateMasterSpreadsheet(
        accessToken,
        {
          branches,
          stores,
          users,
          documents,
        },
        normalizedCustomId
      );

      saveSpreadsheetId(sheetResult.spreadsheetId);

      // Pull existing remote data if we connected to an existing spreadsheet
      let pulledUsers: User[] | undefined;
      if (!sheetResult.isNew) {
        try {
          const remoteData = await readFullDatabaseFromSheets(
            accessToken,
            sheetResult.spreadsheetId
          );
          if (remoteData.branches.length > 0) setBranches(remoteData.branches);
          if (remoteData.stores.length > 0) setStores(remoteData.stores);
          if (remoteData.users.length > 0) {
            const visibleRemoteUsers = filterOutDeletedUsers(remoteData.users, currentUser?.id);
            setUsers(visibleRemoteUsers);
            pulledUsers = visibleRemoteUsers;
          }
          if (remoteData.documents.length > 0) setDocuments(remoteData.documents);
        } catch (pullErr) {
          console.warn('Initial pull warning:', pullErr);
        }
      }

      const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      setSyncConfig({
        isConnected: true,
        spreadsheetId: sheetResult.spreadsheetId,
        spreadsheetUrl: sheetResult.spreadsheetUrl,
        spreadsheetTitle: MASTER_SPREADSHEET_TITLE,
        driveFolderId: sheetResult.driveFolderId,
        driveFolderUrl: sheetResult.driveFolderUrl,
        userEmail: userProfile.email,
        userName: userProfile.name,
        lastSyncedAt: now,
        autoSync: true,
        status: 'connected',
        errorMessage: null,
        needsReauth: false,
      });

      return {
        success: true,
        message: sheetResult.isNew
          ? 'สร้างฐานข้อมูล Google Sheets และโฟลเดอร์ Google Drive (.pdf, .jpg, .png, .heic) สำเร็จแล้ว'
          : 'เชื่อมต่อฐานข้อมูล Google Sheets และโฟลเดอร์ Google Drive เดิมสำเร็จแล้ว',
        users: pulledUsers,
      };
    } catch (err) {
      const errMsg = handleAuthError(err);
      setSyncConfig((prev) => ({
        ...prev,
        isConnected: false,
        status: 'error',
        errorMessage: errMsg,
      }));
      return { success: false, message: errMsg };
    }
  };

  const disconnectGoogleSheets = () => {
    clearGoogleAuth();
    setSyncConfig((prev) => ({
      ...prev,
      isConnected: false,
      status: 'disconnected',
      userEmail: null,
      userName: null,
      errorMessage: null,
      needsReauth: false,
    }));
  };

  const refreshLatestData = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    return await syncWithGoogleSheets('pull');
  }, [syncWithGoogleSheets]);

  // Automatically sync latest data from Google Sheets on every login / session restore
  useEffect(() => {
    if (!currentUser) {
      lastSyncedLoginKeyRef.current = null;
      return;
    }
    const token = getStoredAccessToken();
    const spreadsheetId = syncConfig.spreadsheetId || getStoredSpreadsheetId();
    if (!token || !spreadsheetId) return;

    const loginSyncKey = `${currentUser.id}:${spreadsheetId}`;
    if (lastSyncedLoginKeyRef.current === loginSyncKey) return;
    lastSyncedLoginKeyRef.current = loginSyncKey;

    void refreshLatestData();
  }, [currentUser, syncConfig.isConnected, syncConfig.spreadsheetId, refreshLatestData]);

  const toggleAutoSync = () => {
    setSyncConfig((prev) => {
      const next = !prev.autoSync;
      localStorage.setItem(LOCAL_STORAGE_KEY_AUTOSYNC, String(next));
      return { ...prev, autoSync: next };
    });
  };

  // Debounced auto-sync when connected with an active in-memory Google token
  useEffect(() => {
    if (!syncConfig.isConnected || !syncConfig.autoSync || !syncConfig.spreadsheetId) return;
    if (!getStoredAccessToken()) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const token = getStoredAccessToken();
      if (token && syncConfig.spreadsheetId && !isSyncingRef.current) {
        writeFullDatabaseToSheets(token, syncConfig.spreadsheetId, {
          branches,
          stores,
          users,
          documents,
        })
          .then(() => {
            const now = new Date().toLocaleTimeString('th-TH', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setSyncConfig((prev) => ({
              ...prev,
              lastSyncedAt: now,
              status: 'connected',
              errorMessage: null,
              needsReauth: false,
            }));
          })
          .catch((err) => {
            handleAuthError(err);
          });
      }
    }, 1500);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [
    branches,
    stores,
    users,
    documents,
    syncConfig.isConnected,
    syncConfig.autoSync,
    syncConfig.spreadsheetId,
    handleAuthError,
  ]);

  // Multi-tab sync
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY_STORES && e.newValue) {
        try { setStores(JSON.parse(e.newValue)); } catch (err) { console.error(err); }
      }
      if (e.key === LOCAL_STORAGE_KEY_BRANCHES && e.newValue) {
        try { setBranches(JSON.parse(e.newValue)); } catch (err) { console.error(err); }
      }
      if (e.key === LOCAL_STORAGE_KEY_DOCUMENTS && e.newValue) {
        try { setDocuments(JSON.parse(e.newValue)); } catch (err) { console.error(err); }
      }
      if (e.key === LOCAL_STORAGE_KEY_USERS && e.newValue) {
        try { setUsers(filterOutDeletedUsers(JSON.parse(e.newValue))); } catch (err) { console.error(err); }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Periodic background pull when connected with an active in-memory Google token
  useEffect(() => {
    if (!syncConfig.isConnected || !syncConfig.autoSync || !syncConfig.spreadsheetId) return;

    const pullFreshData = async () => {
      if (isSyncingRef.current) return;
      const token = getStoredAccessToken();
      const spreadsheetId = syncConfig.spreadsheetId || getStoredSpreadsheetId();
      if (!token || !spreadsheetId) return;

      try {
        const remoteData = await readFullDatabaseFromSheets(token, spreadsheetId);
        if (remoteData.stores.length > 0) {
          setStores((currentStores) => {
            const isDifferent = JSON.stringify(currentStores) !== JSON.stringify(remoteData.stores);
            return isDifferent ? remoteData.stores : currentStores;
          });
        }
        if (remoteData.users.length > 0) {
          const visibleRemoteUsers = filterOutDeletedUsers(remoteData.users);
          setUsers((currentUsers) => {
            const isDifferent = JSON.stringify(currentUsers) !== JSON.stringify(visibleRemoteUsers);
            return isDifferent ? visibleRemoteUsers : currentUsers;
          });
        }
        if (remoteData.branches.length > 0) {
          setBranches((currentBranches) => {
            const isDifferent = JSON.stringify(currentBranches) !== JSON.stringify(remoteData.branches);
            return isDifferent ? remoteData.branches : currentBranches;
          });
        }
        if (remoteData.documents.length > 0) {
          setDocuments((currentDocs) => {
            const localPreviewMap = new Map<string, string>();
            currentDocs.forEach((d) => {
              if (d.fileDataUrl) localPreviewMap.set(d.id, d.fileDataUrl);
            });
            const merged = remoteData.documents.map((rd) => ({
              ...rd,
              fileDataUrl: localPreviewMap.get(rd.id) || rd.fileDataUrl,
            }));
            const isDifferent =
              JSON.stringify(currentDocs.map(({ fileDataUrl: _, ...r }) => r)) !==
              JSON.stringify(remoteData.documents.map(({ fileDataUrl: _, ...r }) => r));
            return isDifferent ? merged : currentDocs;
          });
        }
        const now = new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setSyncConfig((prev) => ({
          ...prev,
          lastSyncedAt: now,
          status: 'connected',
          errorMessage: null,
          needsReauth: false,
        }));
      } catch (e) {
        handleAuthError(e);
      }
    };

    const interval = setInterval(pullFreshData, 15000);
    const handleFocus = () => {
      void pullFreshData();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [syncConfig.isConnected, syncConfig.autoSync, syncConfig.spreadsheetId, handleAuthError]);

  // Auth Functions - Authenticate directly with configured password without blocking OAuth/permission prompts
  const login = async (
    username: string,
    password?: string
  ): Promise<{ success: boolean; message?: string }> => {
    const cleanUsername = username.trim().toLowerCase();

    const token = getStoredAccessToken();
    const spreadsheetId = syncConfig.spreadsheetId || getStoredSpreadsheetId();
    let candidateUsers: User[] = users;

    // Only pull latest Sheet data silently if an active in-memory Google session already exists
    if (token && spreadsheetId) {
      try {
        setSyncConfig((prev) => ({ ...prev, status: 'syncing' }));
        const remoteData = await readFullDatabaseFromSheets(token, spreadsheetId);

        if (remoteData.stores.length > 0) setStores(remoteData.stores);
        if (remoteData.users.length > 0) {
          const visibleRemoteUsers = filterOutDeletedUsers(remoteData.users);
          setUsers(visibleRemoteUsers);
          candidateUsers = visibleRemoteUsers;
        }
        if (remoteData.branches.length > 0) setBranches(remoteData.branches);
        if (remoteData.documents.length > 0) setDocuments(remoteData.documents);

        const now = new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: true,
          status: 'connected',
          spreadsheetId,
          lastSyncedAt: now,
          errorMessage: null,
          needsReauth: false,
        }));

        const remoteUser = candidateUsers.find((u) => u.username.toLowerCase() === cleanUsername);
        if (remoteUser) {
          const expectedPass = remoteUser.password || (remoteUser.role === 'admin' ? 'admin1234' : '1234');
          if (password !== undefined && password.trim() !== expectedPass) {
            return {
              success: false,
              message: 'รหัสผ่านไม่ถูกต้อง',
            };
          }
          setCurrentUser(remoteUser);
          if (remoteUser.role === 'branch_staff' && remoteUser.branchId) {
            setSelectedBranchId(remoteUser.branchId);
          }
          setActiveView(remoteUser.role === 'admin' ? 'analytics' : 'progress_input');
          return { success: true };
        }
      } catch (err) {
        handleAuthError(err);
      }
    }

    const found = candidateUsers.find((u) => u.username.toLowerCase() === cleanUsername);
    if (!found) {
      return { success: false, message: 'ไม่พบชื่อผู้ใช้นี้ในระบบ' };
    }

    const requiredPassword = found.password || (found.role === 'admin' ? 'admin1234' : '1234');
    if (password !== undefined && password.trim() !== requiredPassword) {
      return {
        success: false,
        message: 'รหัสผ่านไม่ถูกต้อง',
      };
    }

    setCurrentUser(found);
    if (found.role === 'branch_staff' && found.branchId) {
      setSelectedBranchId(found.branchId);
    }
    setActiveView(found.role === 'admin' ? 'analytics' : 'progress_input');

    return { success: true };
  };

  const logout = () => {
    lastSyncedLoginKeyRef.current = null;
    setCurrentUser(null);
    setActiveView('analytics');
  };

  const switchUser = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'branch_staff' && user.branchId) {
      setSelectedBranchId(user.branchId);
    }
    setActiveView(user.role === 'admin' ? 'analytics' : 'progress_input');
  };

  // User Management (Admin only)
  const addUser = (userData: Omit<User, 'id'>): { success: boolean; message?: string } => {
    const cleanUsername = userData.username.trim().toLowerCase();
    if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: `ชื่อผู้ใช้ "${userData.username}" มีอยู่ในระบบแล้ว` };
    }

    const defaultPass = userData.role === 'admin' ? 'admin1234' : '1234';
    const newUser: User = {
      ...userData,
      id: `usr-${Date.now()}`,
      password: userData.password?.trim() || defaultPass,
      createdAt: new Date().toISOString().split('T')[0],
    };

    // If this username was previously deleted, allow re-adding by clearing its tombstone
    const remainingDeleted = loadDeletedUsers().filter(
      (d) => (d.username || '').trim().toLowerCase() !== cleanUsername
    );
    saveDeletedUsers(remainingDeleted);

    setUsers((prev) => [newUser, ...prev]);
    return { success: true };
  };

  const updateUser = (id: string, updated: Partial<User>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...updated } : u)));
    if (currentUser?.id === id) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updated } : null));
    }
  };

  const deleteUser = (id: string) => {
    if (currentUser?.id === id) return;
    const target = users.find((u) => u.id === id);
    if (!target) return;

    // Record permanent deletion tombstone so background pulls / reloads never restore this user
    const targetUsername = (target.username || '').trim().toLowerCase();
    const existingDeleted = loadDeletedUsers();
    const alreadyRecorded = existingDeleted.some(
      (d) => d.id === target.id || (targetUsername && (d.username || '').trim().toLowerCase() === targetUsername)
    );
    if (!alreadyRecorded) {
      saveDeletedUsers([...existingDeleted, { id: target.id, username: targetUsername }]);
    }

    const nextUsers = users.filter((u) => u.id !== id);
    setUsers(nextUsers);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(nextUsers));
    } catch (e) {
      console.warn('LocalStorage users save warning:', e);
    }

    // Cancel any stale debounced sync and immediately remove the user from Google Sheets
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const token = getStoredAccessToken();
    const spreadsheetId = syncConfig.spreadsheetId || getStoredSpreadsheetId();
    if (syncConfig.isConnected && token && spreadsheetId) {
      isSyncingRef.current = true;
      setSyncConfig((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
      writeFullDatabaseToSheets(token, spreadsheetId, {
        branches,
        stores,
        users: nextUsers,
        documents,
      })
        .then(() => {
          const now = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          setSyncConfig((prev) => ({
            ...prev,
            lastSyncedAt: now,
            status: 'connected',
            errorMessage: null,
            needsReauth: false,
          }));
        })
        .catch((err) => {
          handleAuthError(err);
        })
        .finally(() => {
          isSyncingRef.current = false;
        });
    }
  };

  // Helper Functions
  const getBranchStores = (branchId: string) => {
    return stores.filter((s) => s.branchId === branchId);
  };

  const getBranchAverageProgress = (branchId: string): number => {
    const branchStores = getBranchStores(branchId);
    if (branchStores.length === 0) return 0;
    const totalAvg = branchStores.reduce((acc, curr) => {
      const storeAvg =
        (curr.progress.electrical +
          curr.progress.hvac +
          curr.progress.sanitary +
          curr.progress.overallSystems +
          curr.progress.architectural) /
        5;
      return acc + storeAvg;
    }, 0);
    return Math.round(totalAvg / branchStores.length);
  };

  // Store CRUD
  const addStore = (newStoreData: Omit<StoreFitting, 'id' | 'updatedAt'>) => {
    const newStore: StoreFitting = {
      ...newStoreData,
      id: `store-${Date.now()}`,
      updatedAt: new Date().toISOString().split('T')[0],
      milestones: newStoreData.milestones || [],
    };
    setStores((prev) => [newStore, ...prev]);

    setBranches((prev) =>
      prev.map((b) => {
        if (b.id === newStoreData.branchId) {
          const storeCount = stores.filter((s) => s.branchId === b.id).length + 1;
          return {
            ...b,
            metrics: {
              ...b.metrics,
              totalDecoratingShops: storeCount,
            },
          };
        }
        return b;
      })
    );
  };

  const isProgressChanged = (a: WorkProgress, b: WorkProgress) =>
    a.electrical !== b.electrical ||
    a.hvac !== b.hvac ||
    a.sanitary !== b.sanitary ||
    a.overallSystems !== b.overallSystems ||
    a.architectural !== b.architectural;

  const updateStore = (id: string, updated: Partial<StoreFitting>) => {
    setStores((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const shouldCapturePrev =
          updated.progress &&
          updated.previousProgress === undefined &&
          isProgressChanged(s.progress, updated.progress);
        return {
          ...s,
          ...updated,
          previousProgress: shouldCapturePrev
            ? { ...s.progress }
            : updated.previousProgress !== undefined
            ? updated.previousProgress
            : s.previousProgress,
          previousSubmittedAt: shouldCapturePrev
            ? s.lastSubmittedAt || s.updatedAt
            : updated.previousSubmittedAt !== undefined
            ? updated.previousSubmittedAt
            : s.previousSubmittedAt,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const updateStoreProgress = (id: string, progress: WorkProgress) => {
    setStores((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const changed = isProgressChanged(s.progress, progress);
        return {
          ...s,
          previousProgress: changed ? { ...s.progress } : s.previousProgress,
          previousSubmittedAt: changed ? s.lastSubmittedAt || s.updatedAt : s.previousSubmittedAt,
          progress,
          updatedAt: new Date().toISOString().split('T')[0],
        };
      })
    );
  };

  const deleteStore = (id: string) => {
    const targetStore = stores.find((s) => s.id === id);
    setStores((prev) => prev.filter((s) => s.id !== id));

    if (targetStore) {
      setBranches((prev) =>
        prev.map((b) => {
          if (b.id === targetStore.branchId) {
            const countAfter = stores.filter((s) => s.branchId === b.id && s.id !== id).length;
            return {
              ...b,
              metrics: {
                ...b.metrics,
                totalDecoratingShops: countAfter,
              },
            };
          }
          return b;
        })
      );
    }
  };

  // Branch Operations
  const updateBranchMetrics = (branchId: string, metrics: Partial<BranchMetrics>) => {
    setBranches((prev) =>
      prev.map((b) =>
        b.id === branchId
          ? {
              ...b,
              metrics: {
                ...b.metrics,
                ...metrics,
              },
            }
          : b
      )
    );
  };

  const addBranch = (branchData: Omit<Branch, 'metrics'>) => {
    const newBranch: Branch = {
      ...branchData,
      metrics: {
        drawingCount: 0,
        drawingReviewCount: 0,
        appointmentCount: 0,
        totalDecoratingShops: 0,
      },
    };
    setBranches((prev) => [...prev, newBranch]);
  };

  const updateBranch = (branchId: string, updated: Partial<Branch>) => {
    setBranches((prev) =>
      prev.map((b) => (b.id === branchId ? { ...b, ...updated } : b))
    );
  };

  // Document Operations
  const addDocument = (
    docData: Omit<DrawingDocument, 'id' | 'uploadedAt' | 'uploadedTime'> & {
      uploadedAt?: string;
      uploadedTime?: string;
    }
  ) => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    const formattedDate = docData.uploadedAt || `${day}/${month}/${year}`;
    const formattedTime = docData.uploadedTime || `${hours}:${minutes}`;

    const newDoc: DrawingDocument = {
      ...docData,
      mimeType: docData.mimeType || getMimeTypeForFile(docData.fileName),
      fileSize: docData.fileSize || formatFileSize(0),
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      uploadedAt: formattedDate,
      uploadedTime: formattedTime,
    };

    setDocuments((prev) => [newDoc, ...prev]);
  };

  const updateDocument = (id: string, updated: Partial<DrawingDocument>) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...updated } : d)));
  };

  const deleteDocument = async (id: string, deleteFromDrive: boolean = true) => {
    const target = documents.find((d) => d.id === id);
    if (deleteFromDrive && target?.driveFileId) {
      const token = getGoogleAccessToken();
      if (token) {
        try {
          await deleteFileFromDrive(token, target.driveFileId);
        } catch (err) {
          handleAuthError(err);
        }
      }
    }
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const resetToInitialData = () => {
    setBranches(INITIAL_BRANCHES);
    setStores(INITIAL_STORES);
    setUsers(DEMO_USERS);
    setDocuments(INITIAL_DOCUMENTS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_BRANCHES);
    localStorage.removeItem(LOCAL_STORAGE_KEY_STORES);
    localStorage.removeItem(LOCAL_STORAGE_KEY_USERS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_DOCUMENTS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_DELETED_USERS);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        branches,
        stores,
        users,
        documents,
        activeView,
        selectedBranchId,
        syncConfig,
        connectGoogleSheets,
        disconnectGoogleSheets,
        syncWithGoogleSheets,
        refreshLatestData,
        toggleAutoSync,
        uploadFileToGoogleDrive,
        login,
        logout,
        switchUser,
        setActiveView,
        setSelectedBranchId,
        addUser,
        updateUser,
        deleteUser,
        addStore,
        updateStore,
        updateStoreProgress,
        deleteStore,
        updateBranchMetrics,
        addBranch,
        updateBranch,
        addDocument,
        updateDocument,
        deleteDocument,
        getBranchStores,
        getBranchAverageProgress,
        resetToInitialData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
