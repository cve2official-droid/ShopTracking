import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Branch, StoreFitting, User, WorkProgress, BranchMetrics, DrawingDocument, GoogleSheetsSyncConfig, GoogleSyncStatus } from '../types';
import { INITIAL_BRANCHES, INITIAL_STORES, DEMO_USERS, INITIAL_DOCUMENTS } from '../data/initialData';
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
  checkOnlineAuthFromGoogleSheet,
  getSpreadsheetUrl,
} from '../services/googleSheetsService';

type ViewMode = 'all_in_one' | 'matrix' | 'analytics' | 'branch' | 'progress_input' | 'admin' | 'drawing_docs' | 'staff' | 'opened_stores';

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
  
  // Google Sheets Cloud Database Sync
  syncConfig: GoogleSheetsSyncConfig;
  connectGoogleSheets: () => Promise<{ success: boolean; message: string }>;
  disconnectGoogleSheets: () => void;
  syncWithGoogleSheets: (direction?: 'both' | 'push' | 'pull') => Promise<{ success: boolean; message: string }>;
  refreshLatestData: () => Promise<{ success: boolean; message: string }>;
  toggleAutoSync: () => void;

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
  addDocument: (doc: Omit<DrawingDocument, 'id' | 'uploadedAt' | 'uploadedTime'> & { uploadedAt?: string; uploadedTime?: string }) => void;
  updateDocument: (id: string, updated: Partial<DrawingDocument>) => void;
  deleteDocument: (id: string) => void;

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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load initial state from LocalStorage if available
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
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return DEMO_USERS;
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
    // Must login before accessing system
    return null;
  });

  const [activeView, setActiveView] = useState<ViewMode>('analytics');
  const [selectedBranchId, setSelectedBranchIdState] = useState<string>('ALL');

  // Google Sheets Cloud Sync State (Always Online & Real-time Auto-Sync for Admin & Users)
  const [syncConfig, setSyncConfig] = useState<GoogleSheetsSyncConfig>(() => {
    const token = getStoredAccessToken();
    const spreadsheetId = getStoredSpreadsheetId() || 'cpn-fitout-central-db-master';
    const userProfile = getStoredUserProfile();
    const autoSyncSaved = localStorage.getItem(LOCAL_STORAGE_KEY_AUTOSYNC) !== 'false';

    return {
      isConnected: true,
      spreadsheetId: spreadsheetId,
      spreadsheetUrl: spreadsheetId ? getSpreadsheetUrl(spreadsheetId) : null,
      spreadsheetTitle: 'CPN Fit Out Tracker - Central Database (Online Realtime)',
      userEmail: userProfile?.email || 'central.database@cpn.co.th',
      userName: userProfile?.name || 'CPN Central Cloud Sync',
      lastSyncedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
      autoSync: autoSyncSaved,
      status: 'connected',
      errorMessage: null,
    };
  });

  const isSyncingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Enforce selected branch based on role
  const setSelectedBranchId = (branchId: string) => {
    if (currentUser?.role === 'branch_staff' && currentUser.branchId) {
      // Branch staff is restricted to their assigned branch
      setSelectedBranchIdState(currentUser.branchId);
    } else {
      setSelectedBranchIdState(branchId);
    }
  };

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_BRANCHES, JSON.stringify(branches));
  }, [branches]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_STORES, JSON.stringify(stores));
  }, [stores]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_DOCUMENTS, JSON.stringify(documents));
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
          errorMessage: 'กรุณาเชื่อมต่อบัญชี Google และสร้าง Google Sheets Database ก่อน',
        }));
        return { success: false, message: 'Google Sheets ยังไม่พร้อมเชื่อมต่อ' };
      }

      if (isSyncingRef.current) {
        return { success: false, message: 'กำลังอยู่ระหว่างการซิงค์ข้อมูล...' };
      }

      try {
        isSyncingRef.current = true;
        setSyncConfig((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));

        if (direction === 'push') {
          // Push local state to Google Sheets
          await writeFullDatabaseToSheets(token, spreadsheetId, {
            branches,
            stores,
            users,
            documents,
          });
        } else if (direction === 'pull') {
          // Pull from Google Sheets to local state
          const remoteData = await readFullDatabaseFromSheets(token, spreadsheetId);
          if (remoteData.branches.length > 0) setBranches(remoteData.branches);
          if (remoteData.stores.length > 0) setStores(remoteData.stores);
          if (remoteData.users.length > 0) setUsers(remoteData.users);
          if (remoteData.documents.length > 0) setDocuments(remoteData.documents);
        } else {
          // Both: Push current latest state then verify
          await writeFullDatabaseToSheets(token, spreadsheetId, {
            branches,
            stores,
            users,
            documents,
          });
        }

        const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: true,
          status: 'connected',
          lastSyncedAt: now,
          errorMessage: null,
        }));

        return { success: true, message: `ซิงค์ฐานข้อมูล Google Sheets เรียบร้อยแล้ว (${now})` };
      } catch (err: any) {
        const errMsg = err.message || 'เกิดข้อผิดพลาดในการซิงค์ Google Sheets';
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
    [branches, stores, users, documents]
  );

  const connectGoogleSheets = async (): Promise<{ success: boolean; message: string }> => {
    try {
      setSyncConfig((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
      const { accessToken, userProfile } = await requestGoogleLogin();

      // Find or create Master Database Google Sheets
      const sheetResult = await findOrCreateMasterSpreadsheet(accessToken, {
        branches,
        stores,
        users,
        documents,
      });

      saveSpreadsheetId(sheetResult.spreadsheetId);

      const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      setSyncConfig({
        isConnected: true,
        spreadsheetId: sheetResult.spreadsheetId,
        spreadsheetUrl: sheetResult.spreadsheetUrl,
        spreadsheetTitle: 'CPN Fit Out Tracker - Central Database',
        userEmail: userProfile.email,
        userName: userProfile.name,
        lastSyncedAt: now,
        autoSync: true,
        status: 'connected',
        errorMessage: null,
      });

      return {
        success: true,
        message: sheetResult.isNew
          ? 'สร้างและเชื่อมต่อ Google Sheets Database สำเร็จ พร้อมบันทึกตารางข้อมูลครบถ้วน'
          : 'เชื่อมต่อฐานข้อมูล Google Sheets Database เดิมสำเร็จ',
      };
    } catch (err: any) {
      const errMsg = err.message || 'ไม่สามารถเชื่อมต่อ Google ได้';
      setSyncConfig((prev) => ({
        ...prev,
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
    }));
  };

  const refreshLatestData = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    return await syncWithGoogleSheets('pull');
  }, [syncWithGoogleSheets]);

  const toggleAutoSync = () => {
    setSyncConfig((prev) => {
      const next = !prev.autoSync;
      localStorage.setItem(LOCAL_STORAGE_KEY_AUTOSYNC, String(next));
      return { ...prev, autoSync: next };
    });
  };

  // Fast debounced auto-sync when local state updates (1.2s for prompt real-time push)
  useEffect(() => {
    if (!syncConfig.isConnected || !syncConfig.autoSync || !syncConfig.spreadsheetId) return;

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
            const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            setSyncConfig((prev) => ({ ...prev, lastSyncedAt: now, status: 'connected', errorMessage: null }));
          })
          .catch((err) => {
            console.warn('Auto-sync notice:', err);
          });
      }
    }, 1200);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [branches, stores, users, documents, syncConfig.isConnected, syncConfig.autoSync, syncConfig.spreadsheetId]);

  // Multi-tab Live Sync: Instant updates across different tabs/windows when another user/admin edits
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
        try { setUsers(JSON.parse(e.newValue)); } catch (err) { console.error(err); }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Periodic background pull for multi-user collaboration & Tab Focus check (Continuous Live Sync)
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
          setUsers((currentUsers) => {
            const isDifferent = JSON.stringify(currentUsers) !== JSON.stringify(remoteData.users);
            return isDifferent ? remoteData.users : currentUsers;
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
            const isDifferent = JSON.stringify(currentDocs) !== JSON.stringify(remoteData.documents);
            return isDifferent ? remoteData.documents : currentDocs;
          });
        }
        const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: now, status: 'connected', errorMessage: null }));
      } catch (e) {
        console.warn('Background database sync check:', e);
      }
    };

    // Poll every 8s for continuous multi-user / multi-admin real-time collaboration
    const interval = setInterval(pullFreshData, 8000);

    // Fetch fresh database state immediately when user switches tabs/focuses window
    const handleFocus = () => {
      pullFreshData();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [syncConfig.isConnected, syncConfig.autoSync, syncConfig.spreadsheetId]);

  // Auth Functions - Connects to Database and synchronizes on every login
  const login = async (username: string, password?: string): Promise<{ success: boolean; message?: string }> => {
    const cleanUsername = username.trim().toLowerCase();

    // 1. Trigger fresh Database connection & pull on every login attempt
    const token = getStoredAccessToken();
    const spreadsheetId = syncConfig.spreadsheetId || getStoredSpreadsheetId();

    if (token && spreadsheetId) {
      try {
        setSyncConfig((prev) => ({ ...prev, status: 'syncing' }));
        const remoteData = await readFullDatabaseFromSheets(token, spreadsheetId);
        
        if (remoteData.stores.length > 0) setStores(remoteData.stores);
        if (remoteData.users.length > 0) setUsers(remoteData.users);
        if (remoteData.branches.length > 0) setBranches(remoteData.branches);
        if (remoteData.documents.length > 0) setDocuments(remoteData.documents);

        const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setSyncConfig((prev) => ({
          ...prev,
          isConnected: true,
          status: 'connected',
          spreadsheetId,
          lastSyncedAt: now,
          errorMessage: null,
        }));

        // Check online authentication directly with fresh remote user list
        const remoteUser = remoteData.users.find((u) => u.username.toLowerCase() === cleanUsername);
        if (remoteUser) {
          const expectedPass = remoteUser.password || (remoteUser.role === 'admin' ? 'fitout1234' : '1234');
          if (password !== undefined && password.trim() !== expectedPass) {
            return {
              success: false,
              message: remoteUser.role === 'admin'
                ? 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน Admin เริ่มต้นคือ fitout1234)'
                : 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน User เริ่มต้นคือ 1234)',
            };
          }
          setCurrentUser(remoteUser);
          if (remoteUser.role === 'branch_staff' && remoteUser.branchId) {
            setSelectedBranchId(remoteUser.branchId);
          }
          return { success: true };
        }
      } catch (err) {
        console.warn('Database pull on login warning:', err);
      }
    }

    // 2. Standard authentication against current user state (Local fallback or already loaded)
    const found = users.find((u) => u.username.toLowerCase() === cleanUsername);

    if (!found) {
      return { success: false, message: 'ไม่พบชื่อผู้ใช้นี้ในระบบ' };
    }

    const requiredPassword = found.password || (found.role === 'admin' ? 'fitout1234' : '1234');

    if (password !== undefined && password.trim() !== requiredPassword) {
      return { 
        success: false, 
        message: found.role === 'admin' 
          ? 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน Admin เริ่มต้นคือ fitout1234)' 
          : 'รหัสผ่านไม่ถูกต้อง (รหัสผ่าน User เริ่มต้นคือ 1234)' 
      };
    }

    setCurrentUser(found);
    if (found.role === 'branch_staff' && found.branchId) {
      setSelectedBranchId(found.branchId);
    }

    // If connected, sync database in background
    if (token && spreadsheetId && !isSyncingRef.current) {
      readFullDatabaseFromSheets(token, spreadsheetId).then((data) => {
        if (data.stores.length > 0) setStores(data.stores);
        if (data.users.length > 0) setUsers(data.users);
      }).catch(console.warn);
    }

    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchUser = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'branch_staff' && user.branchId) {
      setSelectedBranchId(user.branchId);
    }
  };

  // User Management (Admin only)
  const addUser = (userData: Omit<User, 'id'>): { success: boolean; message?: string } => {
    const cleanUsername = userData.username.trim().toLowerCase();
    if (users.some(u => u.username.toLowerCase() === cleanUsername)) {
      return { success: false, message: `ชื่อผู้ใช้ "${userData.username}" มีอยู่ในระบบแล้ว` };
    }

    const defaultPass = userData.role === 'admin' ? 'fitout1234' : '1234';
    const newUser: User = {
      ...userData,
      id: `usr-${Date.now()}`,
      password: userData.password?.trim() || defaultPass,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setUsers(prev => [newUser, ...prev]);
    return { success: true };
  };

  const updateUser = (id: string, updated: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updated } : u));
    if (currentUser?.id === id) {
      setCurrentUser(prev => prev ? { ...prev, ...updated } : null);
    }
  };

  const deleteUser = (id: string) => {
    if (currentUser?.id === id) {
      alert('ไม่สามารถลบบัญชีที่กำลังล็อกอินใช้งานอยู่ได้');
      return;
    }
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  // Helper Functions
  const getBranchStores = (branchId: string) => {
    return stores.filter((s) => s.branchId === branchId);
  };

  const getBranchAverageProgress = (branchId: string): number => {
    const branchStores = getBranchStores(branchId);
    if (branchStores.length === 0) return 0;
    const totalAvg = branchStores.reduce((acc, curr) => {
      const storeAvg = (curr.progress.electrical + curr.progress.hvac + curr.progress.sanitary + curr.progress.overallSystems + curr.progress.architectural) / 5;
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

    // Automatically update branch metric total store count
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

  const updateStore = (id: string, updated: Partial<StoreFitting>) => {
    setStores((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              ...updated,
              updatedAt: new Date().toISOString().split('T')[0],
            }
          : s
      )
    );
  };

  const updateStoreProgress = (id: string, progress: WorkProgress) => {
    setStores((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              progress,
              updatedAt: new Date().toISOString().split('T')[0],
            }
          : s
      )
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
  const addDocument = (docData: Omit<DrawingDocument, 'id' | 'uploadedAt' | 'uploadedTime'> & { uploadedAt?: string; uploadedTime?: string }) => {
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
      id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      uploadedAt: formattedDate,
      uploadedTime: formattedTime,
    };

    setDocuments((prev) => [newDoc, ...prev]);
  };

  const updateDocument = (id: string, updated: Partial<DrawingDocument>) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updated } : d))
    );
  };

  const deleteDocument = (id: string) => {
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
