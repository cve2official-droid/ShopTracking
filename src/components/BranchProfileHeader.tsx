import React from 'react';
import { Branch, StoreFitting } from '../types';
import { BranchLogo } from './BranchLogo';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { 
  Building2, 
  Store, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  PauseCircle, 
  UserCheck, 
  Zap, 
  Wind, 
  Droplet,
  Cpu,
  Layers
} from 'lucide-react';

interface BranchProfileHeaderProps {
  branch: Branch;
  stores: StoreFitting[];
  onAddStore?: () => void;
  reporterName?: string;
}

export const BranchProfileHeader: React.FC<BranchProfileHeaderProps> = ({
  branch,
  stores,
  onAddStore,
  reporterName = 'เจ้าหน้าที่ OP',
}) => {
  // Compute overall stats for this branch only
  const totalStores = stores.length;

  const completedCount = stores.filter((s) => s.status === 'completed').length;
  const inProgressCount = stores.filter((s) => s.status === 'in_progress').length;
  const delayedCount = stores.filter((s) => s.status === 'delayed').length;
  const pendingCount = stores.filter((s) => s.status === 'pending').length;

  // Averages across stores in this branch
  const avgElectrical = totalStores
    ? Math.round(stores.reduce((acc, s) => acc + (s.progress.electrical || 0), 0) / totalStores)
    : 0;
  const avgHvac = totalStores
    ? Math.round(stores.reduce((acc, s) => acc + (s.progress.hvac || 0), 0) / totalStores)
    : 0;
  const avgSanitary = totalStores
    ? Math.round(stores.reduce((acc, s) => acc + (s.progress.sanitary || 0), 0) / totalStores)
    : 0;
  const avgSystems = totalStores
    ? Math.round((avgElectrical + avgHvac + avgSanitary) / 3)
    : 0;
  const avgArch = totalStores
    ? Math.round(stores.reduce((acc, s) => acc + (s.progress.architectural || 0), 0) / totalStores)
    : 0;

  const overallAvg = totalStores
    ? Math.round((avgElectrical + avgHvac + avgSanitary + avgSystems + avgArch) / 5)
    : 0;

  // Pie chart data for Status distribution
  const statusPieData = [
    { name: 'เสร็จสมบูรณ์', value: completedCount, color: '#10b981' }, // Emerald
    { name: 'กำลังดำเนินงาน', value: inProgressCount, color: '#3b82f6' }, // Blue
    { name: 'มีความล่าช้า', value: delayedCount, color: '#ef4444' }, // Red
    { name: 'รอดำเนินการ', value: pendingCount, color: '#f59e0b' }, // Amber
  ].filter((item) => item.value > 0);

  // Fallback pie data if no stores yet
  const pieData = statusPieData.length > 0 ? statusPieData : [
    { name: 'ยังไม่มีข้อมูล', value: 1, color: '#475569' }
  ];

  return (
    <div className="bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border-2 border-amber-400/60 rounded-3xl p-5 sm:p-6 shadow-2xl text-white relative overflow-hidden">
      {/* Glow highlight effect behind logo */}
      <div 
        className="absolute -top-12 -left-12 w-48 h-48 rounded-full blur-3xl opacity-30 pointer-events-none bg-amber-400"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
        
        {/* Left Column: Branch Profile & Photo Header */}
        <div className="lg:col-span-5 flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <div className="shrink-0 p-1 bg-amber-400/20 rounded-2xl border border-amber-400/40">
            <BranchLogo branchCode={branch.code} size="xl" variant="badge" />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center gap-1 shadow-sm">
                <UserCheck className="w-3 h-3 text-amber-400" /> เจ้าหน้าที่ OP ประจำสาขา
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-900/80 text-amber-300 border border-amber-400/30">
                {branch.code}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
              สาขา{branch.nameTh}
            </h2>
            <p className="text-xs text-amber-200/80 font-medium">
              CENTRAL {branch.nameEn} • CPN Fit Out Management
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
              <div className="bg-blue-900/70 px-3 py-1.5 rounded-xl border border-amber-400/30 flex items-center space-x-2 shadow-sm">
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-200">ร้านค้าในสาขา:</span>
                <span className="font-extrabold text-white text-sm">{totalStores} ร้าน</span>
              </div>

              <div className="bg-amber-400/10 border border-amber-400/40 px-3 py-1.5 rounded-xl flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-300 text-[11px] font-bold">ภาพรวมสาขา:</span>
                <span className="font-black text-amber-300 text-sm">{overallAvg}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column: Pie Chart (กราฟวงกลมสรุปสถานะสาขา) */}
        <div className="lg:col-span-4 bg-slate-950/80 border border-amber-400/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
          <div className="w-28 h-28 relative shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={25}
                  outerRadius={45}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#f59e0b',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: '#fff',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xs font-black text-amber-300">{overallAvg}%</span>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 w-full text-xs">
            <div className="text-[10px] uppercase font-bold text-amber-300 tracking-wider mb-1 flex items-center justify-between">
              <span>สรุปสถานะร้าน ({totalStores} ร้าน)</span>
            </div>
            
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <div className="flex items-center space-x-1.5 bg-emerald-950/40 border border-emerald-500/40 p-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-slate-200 text-[10px]">เสร็จสิ้น:</span>
                <span className="font-bold text-emerald-400 ml-auto">{completedCount}</span>
              </div>

              <div className="flex items-center space-x-1.5 bg-blue-950/40 border border-blue-500/40 p-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                <span className="text-slate-200 text-[10px]">กำลังทำ:</span>
                <span className="font-bold text-blue-400 ml-auto">{inProgressCount}</span>
              </div>

              <div className="flex items-center space-x-1.5 bg-rose-950/40 border border-rose-500/40 p-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                <span className="text-slate-200 text-[10px]">ล่าช้า:</span>
                <span className="font-bold text-rose-400 ml-auto">{delayedCount}</span>
              </div>

              <div className="flex items-center space-x-1.5 bg-amber-950/40 border border-amber-500/40 p-1.5 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="text-slate-200 text-[10px]">รอเริ่ม:</span>
                <span className="font-bold text-amber-400 ml-auto">{pendingCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: System Breakdown & Add Store Button */}
        <div className="lg:col-span-3 space-y-3 flex flex-col justify-between h-full">
          <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
            <div className="bg-blue-950/80 border border-amber-400/30 p-2 rounded-xl">
              <span className="text-amber-300 font-semibold flex items-center justify-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" /> ไฟฟ้า
              </span>
              <p className="font-black text-white text-xs mt-0.5">{avgElectrical}%</p>
            </div>

            <div className="bg-blue-950/80 border border-amber-400/30 p-2 rounded-xl">
              <span className="text-amber-300 font-semibold flex items-center justify-center gap-1">
                <Wind className="w-3 h-3 text-cyan-400" /> แอร์
              </span>
              <p className="font-black text-white text-xs mt-0.5">{avgHvac}%</p>
            </div>

            <div className="bg-blue-950/80 border border-amber-400/30 p-2 rounded-xl">
              <span className="text-amber-300 font-semibold flex items-center justify-center gap-1">
                <Droplet className="w-3 h-3 text-sky-400" /> สุขาภิบาล
              </span>
              <p className="font-black text-white text-xs mt-0.5">{avgSanitary}%</p>
            </div>
          </div>

          {onAddStore && (
            <button
              onClick={onAddStore}
              className="w-full py-2.5 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-lg shadow-amber-500/20 transition text-xs flex items-center justify-center space-x-2 border border-amber-300"
            >
              <Plus className="w-4 h-4 text-slate-950" />
              <span>+ เพิ่มร้านค้าใหม่ประจำสาขา {branch.code}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
