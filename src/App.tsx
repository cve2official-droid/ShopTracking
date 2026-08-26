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
import { StoreFitting } from './types';
import { Building2 } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const { currentUser, activeView } = useApp();
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreFitting | null>(null);
  const [modalBranchId, setModalBranchId] = useState<string>('CMA');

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
        {activeView === 'staff' && currentUser.role === 'admin' && <BranchStaffManager />}
        {activeView === 'admin' && currentUser.role === 'admin' && <AdminPanel />}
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

      {/* Store Add / Edit Modal */}
      <StoreModal 
        isOpen={isStoreModalOpen} 
        onClose={() => {
          setIsStoreModalOpen(false);
          setEditingStore(null);
        }}
        branchId={modalBranchId}
        initialStore={editingStore}
      />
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
