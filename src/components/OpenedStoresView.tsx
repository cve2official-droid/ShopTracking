import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting } from '../types';
import { BranchLogo } from './BranchLogo';
import { getStorePartitionStatus } from '../utils/partitionHelper';
import { 
  Store, 
  DoorOpen, 
  CheckCircle2, 
  Search, 
  Calendar, 
  Building2, 
  HardHat, 
  Zap, 
  Wind, 
  Droplet, 
  SlidersHorizontal, 
  Clock, 
  Sparkles, 
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Layers,
  ChevronRight,
  Phone,
  User as UserIcon
} from 'lucide-react';

export const OpenedStoresView: React.FC = () => {
  const { 
    branches, 
    stores, 
    currentUser, 
    selectedBranchId, 
    setSelectedBranchId, 
    setActiveView, 
    updateStore, 
    updateStoreProgress 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(() => {
    if (currentUser?.role === 'branch_staff' && currentUser.branchId) {
      return currentUser.branchId;
    }
    return 'ALL';
  });

  const [activeSubTab, setActiveSubTab] = useState<'all_opened' | 'archived' | 'opened_today'>('all_opened');

  // Filter stores that are opened
  const allOpenedStores = stores.filter((s) => {
    const status = getStorePartitionStatus(s);
    return status.isOpened;
  });

  const filteredStores = allOpenedStores.filter((s) => {
    if (selectedBranchFilter !== 'ALL' && s.branchId !== selectedBranchFilter) {
      return false;
    }

    const partitionInfo = getStorePartitionStatus(s);
    if (activeSubTab === 'opened_today' && !partitionInfo.isDay1) {
      return false;
    }
    if (activeSubTab === 'archived' && !partitionInfo.isMovedToOpenedMenu) {
      return false;
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = s.storeName.toLowerCase().includes(q);
      const matchUnit = s.unitNo.toLowerCase().includes(q);
      const matchContractor = (s.contractorName || '').toLowerCase().includes(q);
      const matchZone = (s.zone || '').toLowerCase().includes(q);
      if (!matchName && !matchUnit && !matchContractor && !matchZone) {
        return false;
      }
    }

    return true;
  });

  // Reopen / revert partition status helper
  const handleRevertPartition = (store: StoreFitting) => {
    if (window.confirm(`ต้องการยกเลิกสถานะเปิด Partition ของร้าน "${store.storeName}" และนำกลับไปหน้ากำลังตกแต่งหรือไม่?`)) {
      updateStore(store.id, {
        isPartitionOpened: false,
        status: 'under_construction',
        partitionOpenedAt: undefined,
        partitionOpenedTimestamp: undefined,
        partitionOpenedDate: undefined,
        partitionOpenedBy: undefined,
        isArchivedFromDashboard: false,
      });
    }
  };

  // Toggle simulate Day 1 vs Day 2+ for testing
  const handleSimulateDayToggle = (store: StoreFitting) => {
    const info = getStorePartitionStatus(store);
    if (info.isDay1) {
      // Simulate moving to day 2 (archived)
      const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
      updateStore(store.id, {
        partitionOpenedTimestamp: twoDaysAgo,
        isArchivedFromDashboard: true,
      });
    } else {
      // Reset back to Day 1 (opened today)
      updateStore(store.id, {
        partitionOpenedTimestamp: Date.now(),
        isArchivedFromDashboard: false,
      });
    }
  };

  const todayOpenedCount = allOpenedStores.filter((s) => getStorePartitionStatus(s).isDay1).length;
  const archivedOpenedCount = allOpenedStores.filter((s) => getStorePartitionStatus(s).isMovedToOpenedMenu).length;

  return (
    <div className="space-y-6 pb-12">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-emerald-950 border-2 border-emerald-400/60 rounded-2xl p-4 sm:p-6 shadow-xl text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <span className="p-2 bg-emerald-500/20 text-emerald-300 rounded-xl border border-emerald-400/40">
                <DoorOpen className="w-6 h-6 text-emerald-300" />
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>เมนูร้านค้าที่เปิดทำการแล้ว</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-black bg-emerald-400 text-slate-950">
                    {allOpenedStores.length} ร้าน
                  </span>
                </h2>
                <p className="text-xs text-emerald-200/80 mt-1 font-medium">
                  รายการร้านค้าที่เปิด Partition และผ่านการตกแต่งสมบูรณ์ 100% (หลังจากแสดงบน Dashboard ครบ 1 วันแล้ว)
                </p>
              </div>
            </div>
          </div>

          {/* Action to switch back to active fit-out dashboard */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className="px-3.5 py-2 bg-blue-900/80 hover:bg-blue-800 text-amber-300 text-xs font-bold rounded-xl border border-amber-400/40 flex items-center space-x-1.5 transition shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>กลับสู่ Dashboard งานตกแต่ง</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('progress_input')}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-black rounded-xl border border-amber-300 flex items-center space-x-1.5 transition shadow-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>ฟอร์มบันทึกความก้าวหน้า</span>
            </button>
          </div>
        </div>

        {/* 3 Summary Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-emerald-800/60">
          <div className="bg-slate-950/60 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 font-bold block">ร้านค้าเปิดทำการแล้วทั้งหมด</span>
              <span className="text-xl font-black text-white font-mono">{allOpenedStores.length} ร้าน</span>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <Store className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-400/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-amber-300 font-bold block">เปิด Partition วันนี้ (แสดงบนบอร์ด 1 วัน)</span>
              <span className="text-xl font-black text-amber-300 font-mono">{todayOpenedCount} ร้าน</span>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-400/20 text-amber-300 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-slate-950/60 border border-teal-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-teal-300 font-bold block">ย้ายเข้าเมนูร้านค้าเปิดแล้ว (ครบ 1 วัน)</span>
              <span className="text-xl font-black text-teal-300 font-mono">{archivedOpenedCount} ร้าน</span>
            </div>
            <div className="w-9 h-9 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Control Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        
        {/* Branch Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-slate-700 whitespace-nowrap mr-1">สาขา:</span>
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setSelectedBranchFilter('ALL')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                selectedBranchFilter === 'ALL'
                  ? 'bg-emerald-800 text-amber-300 shadow-sm font-black'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              ทุกสาขา ({allOpenedStores.length})
            </button>
          )}

          {branches.map((b) => {
            if (currentUser?.role === 'branch_staff' && currentUser.branchId && b.id !== currentUser.branchId) {
              return null;
            }
            const count = allOpenedStores.filter((s) => s.branchId === b.id).length;
            const isSelected = selectedBranchFilter === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBranchFilter(b.id)}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 whitespace-nowrap ${
                  isSelected
                    ? 'bg-emerald-800 text-amber-300 shadow-sm font-black'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <BranchLogo branchCode={b.code} size="xs" variant="badge" />
                <span>{b.code}</span>
                <span className="text-[10px] opacity-80 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาร้านค้าที่เปิดแล้ว..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>
      </div>

      {/* Stores List / Cards Grid */}
      {filteredStores.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <DoorOpen className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black text-slate-800">ยังไม่มีร้านค้าในรายการที่เลือก</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            เมื่อร้านค้าเปิด Partition ในหน้ากรอกความก้าวหน้า ระบบจะบันทึกข้อมูลงาน 100% และแสดงที่นี่
          </p>
          <button
            type="button"
            onClick={() => setActiveView('progress_input')}
            className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition"
          >
            ไปที่หน้ากรอกความก้าวหน้า (Progress Entry)
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredStores.map((store) => {
            const branchObj = branches.find((b) => b.id === store.branchId);
            const partitionInfo = getStorePartitionStatus(store);

            return (
              <div
                key={store.id}
                className="bg-white border border-slate-200/90 hover:border-emerald-400 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 relative overflow-hidden group"
              >
                {/* Top Header */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xs shrink-0 border border-emerald-200">
                        <Store className="w-4 h-4 text-emerald-700" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-black text-slate-900 truncate group-hover:text-emerald-700 transition">
                          {store.storeName}
                        </h4>
                        <div className="flex items-center space-x-1.5 text-[10px] text-slate-500">
                          <span className="font-bold text-slate-700">{branchObj?.code} ({branchObj?.nameTh})</span>
                          <span>•</span>
                          <span className="font-mono">{store.unitNo || 'ไม่ระบุห้อง'}</span>
                          {store.zone && <span>• {store.zone}</span>}
                        </div>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 border ${partitionInfo.badgeClass}`}>
                      {partitionInfo.isDay1 ? '🎉 เปิดวันนี้ (วันที่ 1)' : '🏪 เปิดแล้ว'}
                    </span>
                  </div>

                  {/* Status Banner */}
                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2 text-[11px] text-emerald-950 space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center space-x-1 text-emerald-800">
                        <DoorOpen className="w-3.5 h-3.5 text-emerald-600" />
                        <span>เปิด Partition เมื่อ:</span>
                      </span>
                      <span className="font-mono text-slate-800">{store.partitionOpenedAt || store.updatedAt || 'ระบุแล้ว'}</span>
                    </div>
                    {store.partitionOpenedBy && (
                      <div className="flex items-center justify-between text-[10px] text-slate-600">
                        <span>ผู้รับแจ้ง / บันทึก:</span>
                        <span className="font-medium text-slate-800">{store.partitionOpenedBy}</span>
                      </div>
                    )}
                    {store.grandOpeningDate && (
                      <div className="flex items-center justify-between text-[10px] text-slate-600">
                        <span>กำหนด Grand Opening:</span>
                        <span className="font-bold text-emerald-700">{store.grandOpeningDate}</span>
                      </div>
                    )}
                  </div>

                  {/* 100% Progress Badges */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 mb-1">
                      <span>งานตกแต่งทุกหมวด:</span>
                      <span className="text-emerald-700 font-black">100% สมบูรณ์</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1 text-center">
                      <div className="bg-amber-50 border border-amber-200 rounded p-1">
                        <span className="text-[8.5px] block text-amber-800 font-bold">ไฟฟ้า</span>
                        <span className="text-[10px] font-black text-amber-900 font-mono">100%</span>
                      </div>
                      <div className="bg-sky-50 border border-sky-200 rounded p-1">
                        <span className="text-[8.5px] block text-sky-800 font-bold">แอร์</span>
                        <span className="text-[10px] font-black text-sky-900 font-mono">100%</span>
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded p-1">
                        <span className="text-[8.5px] block text-blue-800 font-bold">สุขาภิบาล</span>
                        <span className="text-[10px] font-black text-blue-900 font-mono">100%</span>
                      </div>
                      <div className="bg-indigo-50 border border-indigo-200 rounded p-1">
                        <span className="text-[8.5px] block text-indigo-800 font-bold">รวมระบบ</span>
                        <span className="text-[10px] font-black text-indigo-900 font-mono">100%</span>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 rounded p-1">
                        <span className="text-[8.5px] block text-emerald-800 font-bold">อาคาร</span>
                        <span className="text-[10px] font-black text-emerald-900 font-mono">100%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions & Simulation */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  {/* Simulation Helper */}
                  <button
                    type="button"
                    onClick={() => handleSimulateDayToggle(store)}
                    title="คลิกเพื่อสลับจำลองการแสดงผล วันที่ 1 บน Dashboard กับ วันถัดไป (ย้ายเข้าเมนูร้านค้าเปิดแล้ว)"
                    className="text-[10px] font-bold text-slate-600 hover:text-emerald-700 flex items-center space-x-1 transition"
                  >
                    <Clock className="w-3 h-3 text-amber-500" />
                    <span>{partitionInfo.isDay1 ? 'จำลองเป็นวันถัดไป' : 'จำลองเป็นวันแรก'}</span>
                  </button>

                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => handleRevertPartition(store)}
                      title="ยกเลิกสถานะเปิด Partition"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBranchId(store.branchId);
                        setActiveView('progress_input');
                      }}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1 transition shadow-2xs"
                    >
                      <span>ดูรายละเอียด</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
