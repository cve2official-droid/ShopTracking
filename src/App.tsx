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
            {/* Google Sheets Database Banner (Admin Only) */}
            {syncConfig.isConnected ? (
              <div className="mb-4 px-3.5 py-2.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-start space-x-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0 mt-1.5" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-emerald-800 truncate">
                      เชื่อมต่อฐานข้อมูล Google Sheet แล้ว ({users.length} ผู้ใช้)
                    </p>
                    <p className="text-[10px] text-emerald-700/80">
                      หน้าเว็บนี้ใช้สำหรับกรอก/อัปเดตข้อมูลเท่านั้น ข้อมูลทั้งหมดเก็บบน Google Sheet
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5 shrink-0 self-end sm:self-center">
                  {syncConfig.spreadsheetUrl && (
                    <a
                      href={syncConfig.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold transition"
                    >
                      <span>เปิด Sheet</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAdminSyncModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100/70 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold transition cursor-pointer"
                  >
                    จัดการ
                  </button>
                </div>
              </div>
            ) : (
              <div className="mb-4 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-700">
                <div className="flex items-start space-x-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-slate-800">
                      ฐานข้อมูล Google Sheet (Data Input Portal)
                    </p>
                    <p className="text-[10px] text-slate-500 leading-snug">
                      หน้าเว็บนี้ใช้สำหรับ Input / อัปเดตข้อมูลเท่านั้น กดเพื่อสร้างหรือเชื่อมต่อ Google Sheet
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleAdminConnectSheet()}
                  disabled={isAdminConnectingDb || syncConfig.status === 'syncing'}
                  className="text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-3 py-1.5 rounded-xl transition shrink-0 cursor-pointer self-end sm:self-center shadow-2xs"
                >
                  {isAdminConnectingDb || syncConfig.status === 'syncing'
                    ? 'กำลังสร้าง/เชื่อม...'
                    : 'สร้าง / เชื่อมต่อ Sheet'}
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
