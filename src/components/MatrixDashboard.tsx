import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, Branch } from '../types';
import { BranchLogo } from './BranchLogo';
import { exportStoresToCSV } from '../utils/exportUtils';
import { getStorePartitionStatus } from '../utils/partitionHelper';
import { 
  Search, 
  Filter, 
  Printer, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  Edit3,
  Layers,
  Store,
  Download,
  Building2,
  DoorOpen,
  LayoutList,
  LayoutGrid,
  Columns3,
  Zap,
  Wind,
  Droplet,
  Cpu,
  Sliders,
  Home,
  Check,
  Lock,
  Tag
} from 'lucide-react';

interface MatrixDashboardProps {
  onSelectStoreForEdit?: (store: StoreFitting) => void;
  onAddNewStoreForBranch?: (branchId: string) => void;
}

type MatrixViewLayout = 'row_list' | 'grid_cards' | 'columns';

export const MatrixDashboard: React.FC<MatrixDashboardProps> = ({
  onSelectStoreForEdit,
  onAddNewStoreForBranch,
}) => {
  const { branches, stores, currentUser, updateBranchMetrics } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('ALL');
  const [partitionFilter, setPartitionFilter] = useState<'ALL' | 'fitting' | 'opened'>('ALL');
  const [isEditingMetrics, setIsEditingMetrics] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';
  const userBranchId = currentUser?.role === 'branch_staff' ? currentUser.branchId : undefined;

  // Set default view layout: 'row_list' is prioritized for clear store separation and readability
  const [viewLayout, setViewLayout] = useState<MatrixViewLayout>('row_list');

  // Selected store for detail preview or highlight
  const [highlightedStoreId, setHighlightedStoreId] = useState<string | null>(null);

  // Extract floor display helper (e.g., "3", "G", "1", "2")
  const getFloorDisplay = (s: StoreFitting) => {
    if (s.zone) {
      const match = s.zone.match(/ชั้น\s*([A-Za-z0-9/]+)/i);
      if (match) return match[1];
      if (/ชั้น\s*G/i.test(s.zone)) return 'G';
      if (s.zone.includes('G') || s.zone.includes('GF')) return 'G';
      if (s.zone.includes('1')) return '1';
      if (s.zone.includes('2')) return '2';
      if (s.zone.includes('3')) return '3';
      if (s.zone.includes('4')) return '4';
      if (s.zone.includes('5')) return '5';
    }
    if (s.unitNo) {
      const unitMatch = s.unitNo.match(/^([A-Za-z]|\d)/);
      if (unitMatch) return unitMatch[1].toUpperCase();
    }
    return '1';
  };

  // Status badge styling helper matching Progress page
  const getStatusBadge = (st?: string) => {
    switch (st) {
      case 'opened':
        return { label: 'เปิดแล้ว', full: 'เปิดบริการแล้ว', bg: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700', dot: '#10b981' };
      case 'ready_for_opening':
        return { label: 'พร้อมเปิด', full: 'พร้อมเปิดบริการ', bg: 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-700', dot: '#0d9488' };
      case 'delayed':
        return { label: 'ล่าช้า', full: 'ล่าช้ากว่าแผน', bg: 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700', dot: '#ef4444' };
      case 'drawing_review':
        return { label: 'ตรวจแบบ', full: 'ตรวจและอนุมัติแบบ', bg: 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700', dot: '#3b82f6' };
      default:
        return { label: 'กำลังตกแต่ง', full: 'กำลังตกแต่ง', bg: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700', dot: '#f59e0b' };
    }
  };

  // Minimal clean pure white background with subtle dividers between tasks
  const getStoreRowStyle = (index: number, isSelected: boolean, isPartitionOpened: boolean) => {
    if (isSelected) {
      return 'bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-300 dark:border-amber-800 ring-1 ring-amber-400/40 shadow-xs';
    }

    return 'bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50/80 dark:hover:bg-slate-800/60';
  };

  // Filter branches visible: Admin sees all (or filtered by selected branch), regular user sees only their branch
  const visibleBranches = isAdmin 
    ? (selectedBranchFilter === 'ALL' ? branches : branches.filter((b) => b.id === selectedBranchFilter))
    : branches.filter((b) => b.id === userBranchId);

  // Filter stores based on search query and category
  const getFilteredBranchStores = (branchId: string) => {
    return stores.filter((s) => {
      if (s.branchId !== branchId) return false;
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesName = s.storeName.toLowerCase().includes(query);
        const matchesUnit = s.unitNo.toLowerCase().includes(query);
        if (!matchesName && !matchesUnit) return false;
      }
      if (selectedCategory !== 'ALL' && s.category !== selectedCategory) {
        return false;
      }
      if (partitionFilter === 'fitting' && s.isPartitionOpened) {
        return false;
      }
      if (partitionFilter === 'opened' && !s.isPartitionOpened) {
        return false;
      }
      return true;
    });
  };

  // Color mappings matching spreadsheet style
  const getBranchHeaderColor = (code: string) => {
    switch (code) {
      case 'CMA':
        return {
          bg: 'bg-pink-300 border-pink-400 text-slate-900',
          text: 'text-pink-900',
          badge: 'bg-pink-100 text-pink-800 border-pink-300',
          accent: 'border-l-4 border-l-pink-500',
          headerBg: 'bg-gradient-to-r from-pink-950/80 via-slate-900 to-pink-900/40 border-pink-500/40 text-pink-200',
        };
      case 'CMI':
        return {
          bg: 'bg-sky-300 border-sky-400 text-slate-900',
          text: 'text-sky-900',
          badge: 'bg-sky-100 text-sky-800 border-sky-300',
          accent: 'border-l-4 border-l-sky-500',
          headerBg: 'bg-gradient-to-r from-sky-950/80 via-slate-900 to-sky-900/40 border-sky-500/40 text-sky-200',
        };
      case 'CRI':
        return {
          bg: 'bg-emerald-300 border-emerald-400 text-slate-900',
          text: 'text-emerald-900',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          accent: 'border-l-4 border-l-emerald-500',
          headerBg: 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-emerald-900/40 border-emerald-500/40 text-emerald-200',
        };
      case 'LPG':
        return {
          bg: 'bg-lime-300 border-lime-400 text-slate-900',
          text: 'text-lime-900',
          badge: 'bg-lime-100 text-lime-800 border-lime-300',
          accent: 'border-l-4 border-l-lime-500',
          headerBg: 'bg-gradient-to-r from-lime-950/80 via-slate-900 to-lime-900/40 border-lime-500/40 text-lime-200',
        };
      case 'PNL':
        return {
          bg: 'bg-fuchsia-300 border-fuchsia-400 text-slate-900',
          text: 'text-fuchsia-900',
          badge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
          accent: 'border-l-4 border-l-fuchsia-500',
          headerBg: 'bg-gradient-to-r from-fuchsia-950/80 via-slate-900 to-fuchsia-900/40 border-fuchsia-500/40 text-fuchsia-200',
        };
      case 'NKW':
        return {
          bg: 'bg-amber-300 border-amber-400 text-slate-900',
          text: 'text-amber-900',
          badge: 'bg-amber-100 text-amber-800 border-amber-300',
          accent: 'border-l-4 border-l-amber-500',
          headerBg: 'bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-900/40 border-amber-500/40 text-amber-200',
        };
      default:
        return {
          bg: 'bg-slate-300 border-slate-400 text-slate-900',
          text: 'text-slate-900',
          badge: 'bg-slate-100 text-slate-800 border-slate-300',
          accent: 'border-l-4 border-l-slate-500',
          headerBg: 'bg-gradient-to-r from-slate-950/80 via-slate-900 to-slate-900/40 border-slate-700 text-slate-200',
        };
    }
  };

  const categories = Array.from(new Set(stores.map((s) => s.category))).filter(Boolean);

  const calculateStoreAverageProgress = (store: StoreFitting) => {
    const { electrical, hvac, sanitary, architectural } = store.progress;
    return Math.round((electrical + hvac + sanitary + architectural) / 4);
  };

  // Helper for progress badge colors
  const getProgressBadgeStyle = (pct: number) => {
    if (pct >= 100) return 'bg-emerald-100 text-emerald-900 border-emerald-400 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700';
    if (pct >= 75) return 'bg-teal-100 text-teal-900 border-teal-400 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-700';
    if (pct >= 50) return 'bg-sky-100 text-sky-900 border-sky-400 dark:bg-sky-950/80 dark:text-sky-300 dark:border-sky-700';
    if (pct >= 25) return 'bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700';
    return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner & Control Bar */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-2 border-amber-400/60 rounded-2xl p-4 sm:p-6 shadow-xl text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-amber-400/20 text-amber-300 rounded-lg border border-amber-400/40">
                <Layers className="w-5 h-5 text-amber-300" />
              </span>
              <h2 className="text-xl font-black tracking-tight text-white">
                ตารางสรุปการติดตามงานตกแต่งร้านค้า (Matrix Dashboard)
              </h2>
            </div>
            <p className="text-xs text-amber-200/80 mt-1 font-medium">
              {currentUser?.role === 'branch_staff' 
                ? `กระจายงานร้านค้าในสาขาของคุณแบบชัดเจน จัดหมวดหมู่งานระบบไฟฟ้า แอร์ สุขาภิบาล อาคาร และวันเปิด Grand Opening`
                : `แสดงสถานะ แบบแปลน นัดหมาย วันเปิดให้บริการ และความก้าวหน้างานระบบแยกรายร้านค้าทุกสาขา`}
            </p>
          </div>

          {/* View Mode Layout Switcher Tabs */}
          <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-700 shadow-inner shrink-0">
            <button
              onClick={() => setViewLayout('row_list')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewLayout === 'row_list'
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="แสดงผลแบบตารางแถวรายชื่อร้าน (Row List View) - ดูง่าย ชัดเจน แยกทีละร้าน"
            >
              <LayoutList className="w-4 h-4" />
              <span>แถวรายร้าน (Row List)</span>
            </button>

            <button
              onClick={() => setViewLayout('grid_cards')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewLayout === 'grid_cards'
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="แสดงผลแบบการ์ดกระจายร้านค้า (Expanded Cards Grid)"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>การ์ดกว้าง (Grid)</span>
            </button>

            <button
              onClick={() => setViewLayout('columns')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewLayout === 'columns'
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="แสดงผลแบบคอลัมน์ Spreadsheet ดั้งเดิม (Spreadsheet Matrix View)"
            >
              <Columns3 className="w-4 h-4" />
              <span>คอลัมน์เทียบสาขา (Columns)</span>
            </button>
          </div>
        </div>

        {/* Filter & Action Controls Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
            {/* Search Box */}
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อร้าน หรือเลขห้อง..."
                className="w-full bg-blue-900/60 border border-amber-400/40 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-amber-200/50 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Branch Filter (Only for Admin) */}
            {isAdmin && (
              <select
                value={selectedBranchFilter}
                onChange={(e) => setSelectedBranchFilter(e.target.value)}
                className="bg-blue-900/60 border border-amber-400/40 rounded-xl px-3 py-1.5 text-xs text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="ALL" className="bg-slate-900 text-white">ทุกสาขา (6 สาขา)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                    {b.code} - {b.nameTh}
                  </option>
                ))}
              </select>
            )}

            {/* Category Filter */}
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-blue-900/60 border border-amber-400/40 rounded-xl px-3 py-1.5 text-xs text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="ALL" className="bg-slate-900 text-white">ทุกหมวดหมู่ร้านค้า</option>
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-slate-900 text-white">
                    {c}
                  </option>
                ))}
              </select>
            )}

            {/* Partition Status Filter */}
            <select
              value={partitionFilter}
              onChange={(e) => setPartitionFilter(e.target.value as any)}
              className="bg-blue-900/60 border border-amber-400/40 rounded-xl px-3 py-1.5 text-xs text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="ALL" className="bg-slate-900 text-white">ทุกสถานะร้านค้า</option>
              <option value="fitting" className="bg-slate-900 text-white">อยู่ระหว่างตกแต่ง (ปิด Partition)</option>
              <option value="opened" className="bg-slate-900 text-white">เปิด Partition / เปิดบริการแล้ว</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => {
                const storesToExport = isAdmin ? stores : stores.filter((s) => s.branchId === userBranchId);
                const branchesToExport = isAdmin ? branches : branches.filter((b) => b.id === userBranchId);
                exportStoresToCSV(storesToExport, branchesToExport);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-sm"
              title="ส่งออกข้อมูลร้านค้าเป็นไฟล์ CSV / Excel"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold transition border border-amber-300 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์รายงาน</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. ROW LIST VIEW (โหมดแถวแนวนอนแยกตามร้าน ดูง่าย ชัดเจน ไม่เบียดกัน) */}
      {/* ========================================================================= */}
      {viewLayout === 'row_list' && (
        <div className="space-y-8">
          {visibleBranches.map((branch) => {
            const style = getBranchHeaderColor(branch.code);
            const branchStores = getFilteredBranchStores(branch.id);
            const totalBranchStoresCount = stores.filter((s) => s.branchId === branch.id).length;
            const canEdit =
              currentUser?.role === 'admin' ||
              (currentUser?.role === 'branch_staff' && currentUser?.branchId === branch.id);

            return (
              <div 
                key={branch.id} 
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-md overflow-hidden"
              >
                {/* Branch Header Banner */}
                <div className={`p-3.5 sm:p-4 border-b ${style.headerBg} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                  <div className="flex items-center space-x-3">
                    <BranchLogo branchCode={branch.code} size="sm" variant="badge" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-black tracking-wide text-white uppercase">
                          {branch.code}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-950/60 border border-slate-700 text-amber-300">
                          {branch.nameTh}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 opacity-90 mt-0.5 font-medium">
                        CENTRAL {branch.nameEn} • รวมร้านค้า {branchStores.length} จากทั้งหมด {totalBranchStoresCount} ร้าน
                      </p>
                    </div>
                  </div>

                  {/* Branch Summary Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center space-x-2 bg-slate-950/70 border border-slate-700 px-3 py-1 rounded-xl text-xs text-slate-200">
                      <span>Drawing: <strong className="text-sky-300">{branch.metrics.drawingCount}</strong></span>
                      <span className="text-slate-600">•</span>
                      <span>ตรวจแบบ: <strong className="text-emerald-300">{branch.metrics.drawingReviewCount}</strong></span>
                      <span className="text-slate-600">•</span>
                      <span>นัดหมาย: <strong className="text-amber-300">{branch.metrics.appointmentCount}</strong></span>
                    </div>

                    {canEdit && onAddNewStoreForBranch && (
                      <button
                        onClick={() => onAddNewStoreForBranch(branch.id)}
                        className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>เพิ่มร้านค้า</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Store Rows Table / List */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {branchStores.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center p-4 text-slate-400">
                      <Store className="w-10 h-10 opacity-30 mb-2" />
                      <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                        ไม่พบร้านค้าที่ตรงกับเงื่อนไขการค้นหาในสาขานี้
                      </p>
                      {canEdit && onAddNewStoreForBranch && (
                        <button
                          onClick={() => onAddNewStoreForBranch(branch.id)}
                          className="mt-3 px-3.5 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>เพิ่มร้านค้าแรกของสาขา {branch.code}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    branchStores.map((store, index) => {
                      const partitionInfo = getStorePartitionStatus(store);
                      const avgProgress = calculateStoreAverageProgress(store);
                      const isHighlighted = highlightedStoreId === store.id;
                      const rowStyleClass = getStoreRowStyle(index, isHighlighted, store.isPartitionOpened);
                      const statusBadge = getStatusBadge(store.status);
                      const storeFloor = getFloorDisplay(store);

                      return (
                        <div
                          key={store.id}
                          onClick={() => setHighlightedStoreId(isHighlighted ? null : store.id)}
                          className={`p-3.5 sm:p-4 transition-all duration-200 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 ${rowStyleClass}`}
                        >
                          {/* Store Info & Status */}
                          <div className="flex-1 min-w-[240px] space-y-1.5 lg:border-r lg:border-slate-200/80 dark:lg:border-slate-800/80 lg:pr-4">
                            {/* Top row: Unit No, Store Name, Floor, Category, Status */}
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="px-2 py-0.5 rounded bg-blue-900 text-amber-300 text-[10px] sm:text-[11px] font-mono font-bold border border-amber-400/40 shadow-2xs">
                                Unit {store.unitNo || '-'}
                              </span>

                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-slate-700">
                                ชั้น {storeFloor}
                              </span>

                              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center space-x-1.5">
                                <span>{store.storeName}</span>
                                {isHighlighted && (
                                  <span className="text-[9.5px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full font-black uppercase tracking-wider shadow-2xs">
                                    เลือกอยู่
                                  </span>
                                )}
                              </h4>

                              {store.category && (
                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
                                  {store.category}
                                </span>
                              )}

                              {/* Status Badge Pill */}
                              <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusBadge.bg}`}>
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusBadge.dot }} />
                                <span>{statusBadge.label}</span>
                              </span>
                            </div>

                            {/* Sub-info: Opening date & Partition status */}
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
                              <span className="flex items-center space-x-1 bg-slate-50 dark:bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-200/90 dark:border-slate-700/80 text-[11px]">
                                <Calendar className="w-3 h-3 text-rose-500 shrink-0" />
                                <span>Grand Opening:</span>
                                <strong className="text-slate-900 dark:text-slate-100 ml-1 font-bold">
                                  {store.grandOpeningDate || '-'}
                                </strong>
                              </span>

                              {store.isPartitionOpened ? (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[11px] font-bold shadow-2xs">
                                  <DoorOpen className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>เปิด Partition แล้ว</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-[11px] font-medium">
                                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span>ปิด Partition</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 5 Systems Progress Grid / Columns styled like Progress view */}
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1 lg:max-w-2xl">
                            {/* 1. ไฟฟ้า (Electrical) */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-amber-200/90 dark:border-amber-900/60 overflow-hidden shadow-2xs flex flex-col justify-between transition">
                              <div className="p-2 flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                <span className="flex items-center space-x-1.5 truncate">
                                  <div className="w-4 h-4 rounded bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                    <Zap className="w-3 h-3" />
                                  </div>
                                  <span className="truncate">ไฟฟ้า</span>
                                </span>
                                <strong className="text-amber-900 dark:text-amber-300 font-mono ml-1">{store.progress.electrical}%</strong>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700/70 h-1.5 overflow-hidden">
                                <div 
                                  className="bg-amber-500 h-full transition-all duration-500" 
                                  style={{ width: `${store.progress.electrical}%` }}
                                />
                              </div>
                            </div>

                            {/* 2. ปรับอากาศ (HVAC) */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-cyan-200/90 dark:border-cyan-900/60 overflow-hidden shadow-2xs flex flex-col justify-between transition">
                              <div className="p-2 flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                <span className="flex items-center space-x-1.5 truncate">
                                  <div className="w-4 h-4 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                                    <Wind className="w-3 h-3" />
                                  </div>
                                  <span className="truncate">แอร์</span>
                                </span>
                                <strong className="text-cyan-900 dark:text-cyan-300 font-mono ml-1">{store.progress.hvac}%</strong>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700/70 h-1.5 overflow-hidden">
                                <div 
                                  className="bg-cyan-500 h-full transition-all duration-500" 
                                  style={{ width: `${store.progress.hvac}%` }}
                                />
                              </div>
                            </div>

                            {/* 3. สุขาภิบาล (Sanitary) */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-teal-200/90 dark:border-teal-900/60 overflow-hidden shadow-2xs flex flex-col justify-between transition">
                              <div className="p-2 flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                <span className="flex items-center space-x-1.5 truncate">
                                  <div className="w-4 h-4 rounded bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                                    <Droplet className="w-3 h-3" />
                                  </div>
                                  <span className="truncate">สุขาภิบาล</span>
                                </span>
                                <strong className="text-teal-900 dark:text-teal-300 font-mono ml-1">{store.progress.sanitary}%</strong>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700/70 h-1.5 overflow-hidden">
                                <div 
                                  className="bg-teal-600 h-full transition-all duration-500" 
                                  style={{ width: `${store.progress.sanitary}%` }}
                                />
                              </div>
                            </div>

                            {/* 4. รวมระบบ (Overall Systems) */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-indigo-200/90 dark:border-indigo-900/60 overflow-hidden shadow-2xs flex flex-col justify-between transition">
                              <div className="p-2 flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                <span className="flex items-center space-x-1.5 truncate">
                                  <div className="w-4 h-4 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    <Cpu className="w-3 h-3" />
                                  </div>
                                  <span className="truncate">รวมระบบ</span>
                                </span>
                                <strong className="text-indigo-900 dark:text-indigo-300 font-mono ml-1">{store.progress.overallSystems}%</strong>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700/70 h-1.5 overflow-hidden">
                                <div 
                                  className="bg-indigo-600 h-full transition-all duration-500" 
                                  style={{ width: `${store.progress.overallSystems}%` }}
                                />
                              </div>
                            </div>

                            {/* 5. อาคาร/สถาปัตย์ (Architectural) */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-rose-200/90 dark:border-rose-900/60 overflow-hidden shadow-2xs flex flex-col justify-between transition">
                              <div className="p-2 flex items-center justify-between text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                <span className="flex items-center space-x-1.5 truncate">
                                  <div className="w-4 h-4 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                                    <Building2 className="w-3 h-3" />
                                  </div>
                                  <span className="truncate">อาคาร</span>
                                </span>
                                <strong className="text-rose-900 dark:text-rose-300 font-mono ml-1">{store.progress.architectural}%</strong>
                              </div>
                              <div className="w-full bg-slate-100 dark:bg-slate-700/70 h-1.5 overflow-hidden">
                                <div 
                                  className="bg-rose-600 h-full transition-all duration-500" 
                                  style={{ width: `${store.progress.architectural}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Total Average Progress & Quick Actions */}
                          <div className="flex items-center space-x-3 shrink-0 self-end lg:self-center lg:border-l lg:border-slate-200/80 dark:lg:border-slate-800/80 lg:pl-4">
                            <div className="text-right">
                              <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none mb-1">เฉลี่ยรวม</span>
                              <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-blue-950 text-amber-300 border border-amber-400/40 font-mono shadow-xs">
                                {avgProgress}%
                              </span>
                            </div>

                            {canEdit && onSelectStoreForEdit && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectStoreForEdit(store);
                                }}
                                className="px-2.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl border border-amber-300 transition shadow-2xs font-bold text-xs flex items-center space-x-1 active:scale-95"
                                title="แก้ไขข้อมูลความคืบหน้าร้านนี้"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>แก้ไข</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EXPANDED GRID CARDS VIEW (โหมดการ์ดกว้าง กระจายตามร้านค้า 2-3 คอลัมน์) */}
      {/* ========================================================================= */}
      {viewLayout === 'grid_cards' && (
        <div className="space-y-8">
          {visibleBranches.map((branch) => {
            const style = getBranchHeaderColor(branch.code);
            const branchStores = getFilteredBranchStores(branch.id);
            const canEdit =
              currentUser?.role === 'admin' ||
              (currentUser?.role === 'branch_staff' && currentUser?.branchId === branch.id);

            return (
              <div key={branch.id} className="space-y-4">
                {/* Branch Header Banner */}
                <div className={`p-3.5 rounded-2xl border ${style.headerBg} flex items-center justify-between`}>
                  <div className="flex items-center space-x-3">
                    <BranchLogo branchCode={branch.code} size="sm" variant="badge" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-base font-black text-white uppercase">{branch.code}</span>
                        <span className="text-xs text-amber-300 font-semibold">{branch.nameTh}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 opacity-90">
                        ร้านค้าตกแต่ง {branchStores.length} รายการ
                      </p>
                    </div>
                  </div>

                  {canEdit && onAddNewStoreForBranch && (
                    <button
                      onClick={() => onAddNewStoreForBranch(branch.id)}
                      className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มร้านค้า</span>
                    </button>
                  )}
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {branchStores.map((store, index) => {
                    const avgProgress = calculateStoreAverageProgress(store);
                    const isHighlighted = highlightedStoreId === store.id;
                    const statusBadge = getStatusBadge(store.status);
                    const storeFloor = getFloorDisplay(store);

                    return (
                      <div
                        key={store.id}
                        onClick={() => setHighlightedStoreId(isHighlighted ? null : store.id)}
                        className={`rounded-2xl border transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between ${
                          isHighlighted
                            ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 ring-2 ring-amber-400/50 shadow-md -translate-y-0.5'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md hover:-translate-y-0.5'
                        }`}
                      >
                        <div>
                          {/* Store Header */}
                          <div className={`p-3.5 border-b flex items-start justify-between ${
                            isHighlighted 
                              ? 'bg-amber-100/60 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800' 
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                          }`}>
                            <div className="min-w-0 flex-1 pr-2">
                              <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
                                <span className="px-2 py-0.5 bg-blue-900 text-amber-300 text-[10px] font-bold rounded font-mono border border-amber-400/40 shadow-2xs">
                                  Unit {store.unitNo || '-'}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
                                  ชั้น {storeFloor}
                                </span>
                                {store.category && (
                                  <span className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold px-2 py-0.5 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 truncate">
                                    {store.category}
                                  </span>
                                )}
                              </div>
                              <h4 className="font-black text-sm text-slate-900 dark:text-white leading-tight truncate">
                                {store.storeName}
                              </h4>
                            </div>

                            <div className="flex flex-col items-end shrink-0">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold leading-none mb-1 border ${statusBadge.bg}`}>
                                {statusBadge.label}
                              </span>
                              <span className="px-2 py-0.5 rounded-lg text-xs font-black font-mono bg-blue-950 text-amber-300 border border-amber-400/40 shadow-xs">
                                {avgProgress}%
                              </span>
                            </div>
                          </div>

                          {/* Grand Opening & Partition */}
                          <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between">
                            <span className="flex items-center space-x-1 text-slate-600 dark:text-slate-400 text-[11px]">
                              <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              <span>{store.grandOpeningDate || '-'}</span>
                            </span>

                            {store.isPartitionOpened ? (
                              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 flex items-center space-x-1">
                                <DoorOpen className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span>เปิด Partition แล้ว</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 flex items-center space-x-1">
                                <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                <span>ปิด Partition</span>
                              </span>
                            )}
                          </div>

                          {/* 5 Compact Progress Items */}
                          <div className="p-3 space-y-1.5 text-xs">
                            {/* Electrical */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/70 rounded-lg p-1.5 border border-amber-200/80 dark:border-amber-900/50 flex items-center justify-between">
                              <span className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
                                <div className="w-4 h-4 rounded bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                  <Zap className="w-3 h-3" />
                                </div>
                                <span>1. ไฟฟ้า</span>
                              </span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                  <div className="bg-amber-500 h-full rounded-full" style={{ width: `${store.progress.electrical}%` }} />
                                </div>
                                <span className="font-mono text-xs font-bold w-7 text-right text-amber-900 dark:text-amber-300">{store.progress.electrical}%</span>
                              </div>
                            </div>

                            {/* HVAC */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/70 rounded-lg p-1.5 border border-cyan-200/80 dark:border-cyan-900/50 flex items-center justify-between">
                              <span className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
                                <div className="w-4 h-4 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                                  <Wind className="w-3 h-3" />
                                </div>
                                <span>2. ปรับอากาศ</span>
                              </span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                  <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${store.progress.hvac}%` }} />
                                </div>
                                <span className="font-mono text-xs font-bold w-7 text-right text-cyan-900 dark:text-cyan-300">{store.progress.hvac}%</span>
                              </div>
                            </div>

                            {/* Sanitary */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/70 rounded-lg p-1.5 border border-teal-200/80 dark:border-teal-900/50 flex items-center justify-between">
                              <span className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
                                <div className="w-4 h-4 rounded bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                                  <Droplet className="w-3 h-3" />
                                </div>
                                <span>3. สุขาภิบาล</span>
                              </span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                  <div className="bg-teal-600 h-full rounded-full" style={{ width: `${store.progress.sanitary}%` }} />
                                </div>
                                <span className="font-mono text-xs font-bold w-7 text-right text-teal-900 dark:text-teal-300">{store.progress.sanitary}%</span>
                              </div>
                            </div>

                            {/* Overall Systems */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/70 rounded-lg p-1.5 border border-indigo-200/80 dark:border-indigo-900/50 flex items-center justify-between">
                              <span className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
                                <div className="w-4 h-4 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                  <Cpu className="w-3 h-3" />
                                </div>
                                <span>4. รวมระบบ</span>
                              </span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                  <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${store.progress.overallSystems}%` }} />
                                </div>
                                <span className="font-mono text-xs font-bold w-7 text-right text-indigo-900 dark:text-indigo-300">{store.progress.overallSystems}%</span>
                              </div>
                            </div>

                            {/* Architectural */}
                            <div className="bg-slate-50/80 hover:bg-slate-50 dark:bg-slate-800/70 rounded-lg p-1.5 border border-rose-200/80 dark:border-rose-900/50 flex items-center justify-between">
                              <span className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
                                <div className="w-4 h-4 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                                  <Building2 className="w-3 h-3" />
                                </div>
                                <span>5. อาคาร</span>
                              </span>
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                  <div className="bg-rose-600 h-full rounded-full" style={{ width: `${store.progress.architectural}%` }} />
                                </div>
                                <span className="font-mono text-xs font-bold w-7 text-right text-rose-900 dark:text-rose-300">{store.progress.architectural}%</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Footer Action */}
                        {canEdit && onSelectStoreForEdit && (
                          <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectStoreForEdit(store);
                              }}
                              className="w-full py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center space-x-1.5 transition shadow-2xs border border-amber-300 active:scale-95"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>แก้ไขความคืบหน้า</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MULTI-COLUMN SPREADSHEET VIEW (โหมดคอลัมน์เทียบสาขา 6 คอลัมน์) */}
      {/* ========================================================================= */}
      {viewLayout === 'columns' && (
        <div className="overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
          <div className="inline-flex min-w-full space-x-3 items-start p-1">
            {visibleBranches.map((branch) => {
              const style = getBranchHeaderColor(branch.code);
              const branchStores = getFilteredBranchStores(branch.id);
              const totalBranchStoresCount = stores.filter((s) => s.branchId === branch.id).length;
              const canEdit =
                currentUser?.role === 'admin' ||
                (currentUser?.role === 'branch_staff' && currentUser?.branchId === branch.id);

              return (
                <div
                  key={branch.id}
                  className="w-[280px] sm:w-[310px] flex-shrink-0 bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-800 rounded-xl shadow-md overflow-hidden"
                >
                  {/* Branch Header Banner */}
                  <div className={`p-2.5 px-3 border-b-2 font-black tracking-wide flex items-center justify-between ${style.bg}`}>
                    <div className="flex items-center space-x-2">
                      <BranchLogo branchCode={branch.code} size="xs" variant="badge" />
                      <div>
                        <div className="text-base font-extrabold uppercase leading-tight drop-shadow-sm">
                          {branch.code}
                        </div>
                        <div className="text-[9px] font-semibold opacity-90 leading-none">
                          CENTRAL {branch.nameEn}
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] font-bold bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 px-2 py-0.5 rounded-lg border border-slate-400 shadow-sm">
                      หน่วย
                    </div>
                  </div>

                  {/* Upper Metrics Section */}
                  <div className="bg-emerald-100/90 dark:bg-emerald-950/40 border-b-2 border-emerald-300 dark:border-emerald-800 text-slate-900 dark:text-emerald-100 p-2.5 text-xs font-semibold space-y-1 relative">
                    {canEdit && (
                      <button
                        onClick={() =>
                          setIsEditingMetrics(isEditingMetrics === branch.id ? null : branch.id)
                        }
                        className="absolute top-2 right-2 text-emerald-800 dark:text-emerald-300 hover:text-emerald-950 p-1 rounded hover:bg-emerald-200/60 transition"
                        title="แก้ไขตัวเลขอัตโนมัติ"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800/60 pb-1">
                      <span>- Drawing :</span>
                      <span className="font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-emerald-300 text-emerald-900 dark:text-emerald-200">
                        {branch.metrics.drawingCount} งาน
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800/60 pb-1">
                      <span>- งานตรวจแบบ :</span>
                      <span className="font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-emerald-300 text-emerald-900 dark:text-emerald-200">
                        {branch.metrics.drawingReviewCount} งาน
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800/60 pb-1">
                      <span>- นัดหมาย :</span>
                      <span className="font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-emerald-300 text-emerald-900 dark:text-emerald-200">
                        {branch.metrics.appointmentCount} งาน
                      </span>
                    </div>

                    <div className="flex items-center justify-between font-bold text-emerald-950 dark:text-emerald-300 pt-0.5">
                      <span>- ร้านค้าตกแต่ง ทั้งหมด :</span>
                      <span className="bg-emerald-300 dark:bg-emerald-800 text-emerald-950 dark:text-emerald-100 px-2.5 py-0.5 rounded-full font-black border border-emerald-400">
                        {totalBranchStoresCount} งาน
                      </span>
                    </div>

                    {/* Inline Metrics Quick Editor */}
                    {isEditingMetrics === branch.id && (
                      <div className="mt-2 p-2 bg-white dark:bg-slate-800 rounded-lg border border-emerald-400 space-y-2 text-[11px] shadow-lg animate-fade-in">
                        <p className="font-bold text-slate-800 dark:text-slate-200 border-b pb-1">
                          ปรับตัวเลขสรุป {branch.code}
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          <div>
                            <label className="text-[10px] text-slate-500">Drawing</label>
                            <input
                              type="number"
                              value={branch.metrics.drawingCount}
                              onChange={(e) =>
                                updateBranchMetrics(branch.id, {
                                  drawingCount: parseInt(e.target.value) || 0,
                                })
                              }
                              className="w-full border rounded px-1.5 py-0.5 text-xs text-slate-900 dark:text-white dark:bg-slate-900"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">ตรวจแบบ</label>
                            <input
                              type="number"
                              value={branch.metrics.drawingReviewCount}
                              onChange={(e) =>
                                updateBranchMetrics(branch.id, {
                                  drawingReviewCount: parseInt(e.target.value) || 0,
                                })
                              }
                              className="w-full border rounded px-1.5 py-0.5 text-xs text-slate-900 dark:text-white dark:bg-slate-900"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">นัดหมาย</label>
                            <input
                              type="number"
                              value={branch.metrics.appointmentCount}
                              onChange={(e) =>
                                updateBranchMetrics(branch.id, {
                                  appointmentCount: parseInt(e.target.value) || 0,
                                })
                              }
                              className="w-full border rounded px-1.5 py-0.5 text-xs text-slate-900 dark:text-white dark:bg-slate-900"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => setIsEditingMetrics(null)}
                          className="w-full py-1 bg-emerald-600 text-white rounded font-medium hover:bg-emerald-500"
                        >
                          เสร็จสิ้น
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Stores List for this Branch */}
                  <div className="p-2 space-y-3 min-h-[400px] bg-slate-50 dark:bg-slate-950/60">
                    {branchStores.length === 0 ? (
                      <div className="h-48 flex flex-col items-center justify-center text-center p-4 text-slate-400">
                        <Store className="w-8 h-8 opacity-30 mb-2" />
                        <p className="text-xs font-medium">ยังไม่มีร้านค้าตกแต่งในสาขานี้</p>
                        {canEdit && onAddNewStoreForBranch && (
                          <button
                            onClick={() => onAddNewStoreForBranch(branch.id)}
                            className="mt-3 px-3 py-1 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-semibold flex items-center space-x-1 shadow transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>เพิ่มร้านค้า</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      branchStores.map((store) => {
                        const partitionInfo = getStorePartitionStatus(store);
                        return (
                          <div
                            key={store.id}
                            className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg shadow-sm overflow-hidden hover:shadow-md transition group relative"
                          >
                            {/* Partition Status Banner */}
                            {store.isPartitionOpened && (
                              <div className={`px-2 py-1 text-[10px] font-black flex items-center justify-between border-b ${
                                partitionInfo.isDay1 
                                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-500' 
                                  : 'bg-teal-900 text-teal-200 border-teal-800'
                              }`}>
                                <span className="flex items-center space-x-1">
                                  <DoorOpen className="w-3 h-3 text-emerald-300" />
                                  <span>{partitionInfo.isDay1 ? '🎉 เปิด Partition วันนี้ (งาน 100%)' : '🏪 เปิดทำการแล้ว'}</span>
                                </span>
                                <span className="text-[9px] bg-slate-950/80 text-emerald-300 px-1 py-0.2 rounded font-mono">
                                  {partitionInfo.isDay1 ? 'แสดงบนบอร์ด 1 วัน' : 'ในเมนูเปิดแล้ว'}
                                </span>
                              </div>
                            )}

                            {/* Store Title Bar */}
                            <div className="bg-slate-50 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 p-2.5 flex items-start justify-between">
                              <div className="min-w-0 pr-2 flex-1">
                                <div className="flex items-center space-x-1 mb-1 flex-wrap gap-y-1">
                                  <span className="px-1.5 py-0.2 rounded bg-blue-900 text-amber-300 text-[10px] font-mono font-bold border border-amber-400/40">
                                    {store.unitNo || '-'}
                                  </span>
                                  <span className="text-[10px] px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                                    ชั้น {getFloorDisplay(store)}
                                  </span>
                                </div>
                                <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                  {store.storeName}
                                </h4>
                              </div>

                              {canEdit && onSelectStoreForEdit && (
                                <button
                                  onClick={() => onSelectStoreForEdit(store)}
                                  className="p-1 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg border border-amber-300 transition shadow-2xs"
                                  title="แก้ไขข้อมูลร้านนี้"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            {/* Grand Opening Date Header */}
                            <div className="px-2 py-1 bg-slate-100/70 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 flex items-center justify-between">
                              <span className="flex items-center space-x-1">
                                <Calendar className="w-3 h-3 text-rose-500" />
                                <span>Grand Opening:</span>
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white font-mono text-[10.5px]">
                                {store.grandOpeningDate || '-'}
                              </span>
                            </div>

                            {/* Work Progress System Matrix Table */}
                            <div className="p-1.5 space-y-1 text-xs">
                              {/* Electrical System */}
                              <div className="flex items-center justify-between p-1 rounded bg-slate-50 dark:bg-slate-800/50 border border-amber-200/60 dark:border-amber-900/40">
                                <span className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px] flex items-center space-x-1">
                                  <div className="w-3.5 h-3.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center shrink-0">
                                    <Zap className="w-2.5 h-2.5" />
                                  </div>
                                  <span>ไฟฟ้า:</span>
                                </span>
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-14 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-amber-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${store.progress.electrical}%` }}
                                    />
                                  </div>
                                  <span className="font-bold font-mono text-[10.5px] w-7 text-right text-amber-900 dark:text-amber-300">
                                    {store.progress.electrical}%
                                  </span>
                                </div>
                              </div>

                              {/* HVAC System */}
                              <div className="flex items-center justify-between p-1 rounded bg-slate-50 dark:bg-slate-800/50 border border-cyan-200/60 dark:border-cyan-900/40">
                                <span className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px] flex items-center space-x-1">
                                  <div className="w-3.5 h-3.5 rounded bg-cyan-100 dark:bg-cyan-950 text-cyan-600 flex items-center justify-center shrink-0">
                                    <Wind className="w-2.5 h-2.5" />
                                  </div>
                                  <span>แอร์:</span>
                                </span>
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-14 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${store.progress.hvac}%` }}
                                    />
                                  </div>
                                  <span className="font-bold font-mono text-[10.5px] w-7 text-right text-cyan-900 dark:text-cyan-300">
                                    {store.progress.hvac}%
                                  </span>
                                </div>
                              </div>

                              {/* Sanitary System */}
                              <div className="flex items-center justify-between p-1 rounded bg-slate-50 dark:bg-slate-800/50 border border-teal-200/60 dark:border-teal-900/40">
                                <span className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px] flex items-center space-x-1">
                                  <div className="w-3.5 h-3.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-600 flex items-center justify-center shrink-0">
                                    <Droplet className="w-2.5 h-2.5" />
                                  </div>
                                  <span>สุขาภิบาล:</span>
                                </span>
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-14 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-teal-600 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${store.progress.sanitary}%` }}
                                    />
                                  </div>
                                  <span className="font-bold font-mono text-[10.5px] w-7 text-right text-teal-900 dark:text-teal-300">
                                    {store.progress.sanitary}%
                                  </span>
                                </div>
                              </div>

                              {/* Overall MEP Systems */}
                              <div className="flex items-center justify-between p-1 rounded bg-slate-50 dark:bg-slate-800/50 border border-indigo-200/60 dark:border-indigo-900/40">
                                <span className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px] flex items-center space-x-1">
                                  <div className="w-3.5 h-3.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center shrink-0">
                                    <Cpu className="w-2.5 h-2.5" />
                                  </div>
                                  <span>รวมระบบ:</span>
                                </span>
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-14 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${store.progress.overallSystems}%` }}
                                    />
                                  </div>
                                  <span className="font-bold font-mono text-[10.5px] w-7 text-right text-indigo-900 dark:text-indigo-300">
                                    {store.progress.overallSystems}%
                                  </span>
                                </div>
                              </div>

                              {/* Architectural System */}
                              <div className="flex items-center justify-between p-1 rounded bg-slate-50 dark:bg-slate-800/50 border border-rose-200/60 dark:border-rose-900/40">
                                <span className="text-slate-800 dark:text-slate-200 font-bold text-[10.5px] flex items-center space-x-1">
                                  <div className="w-3.5 h-3.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center shrink-0">
                                    <Building2 className="w-2.5 h-2.5" />
                                  </div>
                                  <span>อาคาร:</span>
                                </span>
                                <div className="flex items-center space-x-1.5">
                                  <div className="w-14 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      className="bg-rose-600 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${store.progress.architectural}%` }}
                                    />
                                  </div>
                                  <span className="font-bold font-mono text-[10.5px] w-7 text-right text-rose-900 dark:text-rose-300">
                                    {store.progress.architectural}%
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Footer Card Info */}
                            {store.unitNo && (
                              <div className="px-2 py-1 bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                                <span>ห้อง: {store.unitNo}</span>
                                <span>{store.category}</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}

                    {/* Add Store Button for Branch */}
                    {canEdit && onAddNewStoreForBranch && (
                      <button
                        onClick={() => onAddNewStoreForBranch(branch.id)}
                        className="w-full py-2 bg-slate-200 hover:bg-sky-500 hover:text-white dark:bg-slate-800 dark:hover:bg-sky-600 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center space-x-1.5 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>เพิ่มร้านค้า {branch.code}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
