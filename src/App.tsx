import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { MatrixDashboard } from './components/MatrixDashboard';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { BranchView } from './components/BranchView';
import { ProgressInputView } from './components/ProgressInputView';
import { AdminPanel } from './components/AdminPanel';
import { DrawingDocumentManager } from './components/DrawingDocumentManager';
import { BranchStaffManager } from './components/BranchStaffManager';
import { StoreModal } from './components/StoreModal';
import { LoginScreen } from './components/LoginScreen';
import { OpenedStoresView } from './components/OpenedStoresView';
import { GoogleSheetsSyncModal } from './components/GoogleSheetsSyncModal';
import { StoreFitting } from './types';
import { Building2, FileSpreadsheet, ExternalLink } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const { currentUser, activeView, syncConfig, users, connectGoogleSheets } = useApp();
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreFitting | null>(null);
  const [modalBranchId, setModalBranchId] = useState<string>('CMA');
  const [showAdminSyncModal, setShowAdminSyncModal] = useState(false);
  const [isAdminConnectingDb, setIsAdminConnectingDb] = useState(false);
  const [adminDbFeedback, setAdminDbFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const handleAdminConnectSheet = async () => {
    setAdminDbFeedback(null);
    setIsAdminConnectingDb(true);
    try {
      const res = await connectGoogleSheets();
      setAdminDbFeedback({
        type: res.success ? 'ok' : 'error',
        text: res.message,
      });
    } finally {
      setIsAdminConnectingDb(false);
    }
  };

  // If not logged in, enforce full login screen (No data displayed without authentication)
  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans antialiased bg-dark-grid">
      {/* Navbar with Royal Blue & Gold Theme */}
      <Navbar onOpenLogin={() => {}} />

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Render Active View Cleanly and Minimally */}
        {isStoreModalOpen ? (
          <StoreModal
            variant="page"
            isOpen={isStoreModalOpen}
            onClose={() => {
              setIsStoreModalOpen(false);
              setEditingStore(null);
            }}
            branchId={modalBranchId}
            initialStore={editingStore}
          />
        ) : currentUser.role !== 'admin' ? (
          activeView === 'branch' ? (
            <BranchView
              onOpenAddStore={(bId) => {
                setModalBranchId(bId);
                setEditingStore(null);
                setIsStoreModalOpen(true);
              }}
              onOpenEditStore={(st) => {
                setModalBranchId(st.branchId);
                setEditingStore(st);
                setIsStoreModalOpen(true);
              }}
            />
          ) : (
            <ProgressInputView />
          )
        ) : (
          <>
            {/* Google Sheets Database Icon-Only Controls (Admin Only) */}
            {syncConfig.isConnected ? (
              <div className="mb-2 flex items-center justify-end gap-1.5">
                {syncConfig.spreadsheetUrl && (
                  <a
                    href={syncConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="เปิด Google Sheet"
                    aria-label="เปิด Google Sheet"
                    className="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shadow-xs transition active:scale-95"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowAdminSyncModal(true)}
                  title={`เชื่อมต่อฐานข้อมูล Google Sheet แล้ว (${users.length} ผู้ใช้) • คลิกเพื่อจัดการ`}
                  aria-label="จัดการฐานข้อมูล Google Sheet"
                  className="relative w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border-2 border-white" />
                  </span>
                </button>
              </div>
            ) : (
              <div className="mb-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => void handleAdminConnectSheet()}
                  disabled={isAdminConnectingDb || syncConfig.status === 'syncing'}
                  title={
                    isAdminConnectingDb || syncConfig.status === 'syncing'
                      ? 'กำลังสร้างหรือเชื่อมต่อ Google Sheet...'
                      : 'ยังไม่ได้เชื่อมต่อ Google Sheet • คลิกเพื่อสร้าง / เชื่อมต่อ Sheet'
                  }
                  aria-label="สร้างหรือเชื่อมต่อ Google Sheet"
                  className="relative w-8 h-8 rounded-full bg-slate-50 hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-slate-600 hover:text-emerald-700 disabled:opacity-60 flex items-center justify-center shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <FileSpreadsheet
                    className={`w-4 h-4 ${
                      isAdminConnectingDb || syncConfig.status === 'syncing'
                        ? 'animate-pulse text-amber-600'
                        : ''
                    }`}
                  />
                  <span
                    className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                      isAdminConnectingDb || syncConfig.status === 'syncing'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-rose-500'
                    }`}
                  />
                </button>
              </div>
            )}

            {adminDbFeedback && (
              <div
                className={`mb-4 px-3.5 py-2 rounded-2xl text-[11px] font-bold border animate-fade-in ${
                  adminDbFeedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {adminDbFeedback.text}
              </div>
            )}

            {(activeView === 'analytics' || activeView === 'all_in_one') && (
              <AnalyticsDashboard />
            )}
            {activeView === 'progress_input' && <ProgressInputView />}
            {activeView === 'matrix' && (
              <MatrixDashboard 
                onAddNewStoreForBranch={(bId) => {
                  setModalBranchId(bId || 'CMA');
                  setEditingStore(null);
                  setIsStoreModalOpen(true);
                }}
                onSelectStoreForEdit={(st) => {
                  setModalBranchId(st.branchId);
                  setEditingStore(st);
                  setIsStoreModalOpen(true);
                }}
              />
            )}
            {activeView === 'branch' && (
              <BranchView
                onOpenAddStore={(bId) => {
                  setModalBranchId(bId);
                  setEditingStore(null);
                  setIsStoreModalOpen(true);
                }}
                onOpenEditStore={(st) => {
                  setModalBranchId(st.branchId);
                  setEditingStore(st);
                  setIsStoreModalOpen(true);
                }}
              />
            )}
            {activeView === 'drawing_docs' && <DrawingDocumentManager />}
            {activeView === 'opened_stores' && <OpenedStoresView />}
            {activeView === 'staff' && <BranchStaffManager />}
            {activeView === 'admin' && <AdminPanel />}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-600">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-blue-900" />
            <span className="font-bold text-slate-800">
              Design & Fit-Out Compliance  |  Central Pattana Centralized R3
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            Central Pattana Centralized R3 Management 2026
          </p>
        </div>
      </footer>

      {/* Google Sheets Sync Modal (Admin Only) */}
      {currentUser.role === 'admin' && (
        <GoogleSheetsSyncModal
          isOpen={showAdminSyncModal}
          onClose={() => setShowAdminSyncModal(false)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
