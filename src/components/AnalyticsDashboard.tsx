import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { exportStoresToCSV, exportBranchSummaryToCSV } from '../utils/exportUtils';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  ReferenceLine 
} from 'recharts';
import { 
  Store, 
  TrendingUp, 
  FileCheck, 
  Zap, 
  Wind, 
  Droplet, 
  Building2, 
  Layers, 
  CheckCircle2, 
  ArrowRight, 
  SlidersHorizontal, 
  LineChart as LineChartIcon, 
  BarChart3, 
  Activity, 
  PieChart as PieChartIcon, 
  Calendar, 
  CalendarDays, 
  Clock, 
  Sparkles, 
  HardHat, 
  FileText, 
  AlertTriangle, 
  ShieldCheck, 
  Check, 
  Download, 
  FileSpreadsheet, 
  ChevronDown 
} from 'lucide-react';

export const AnalyticsDashboard: React.FC = () => {
  const { branches, stores, documents, currentUser, setActiveView, getBranchAverageProgress } = useApp();
  const isAdmin = currentUser?.role === 'admin';
  const userBranchId = currentUser?.role === 'branch_staff' ? currentUser.branchId : undefined;

  const [filterBranch, setFilterBranch] = useState<string>(() => {
    if (userBranchId) return userBranchId;
    return 'ALL';
  });

  const [chartType, setChartType] = useState<'line' | 'trend' | 'bar'>('line');
  const [lineSeriesMode, setLineSeriesMode] = useState<'all' | 'disciplines' | 'volume'>('all');
  const [pieTimeframe, setPieTimeframe] = useState<'daily' | 'monthly' | 'yearly' | 'disciplines'>('monthly');
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Synchronize branch if non-admin
  useEffect(() => {
    if (!isAdmin && userBranchId) {
      setFilterBranch(userBranchId);
    }
  }, [isAdmin, userBranchId]);

  const activeBranchObj = branches.find((b) => b.id === filterBranch);

  // Filtered stores based on selected branch pill
  const activeStores = filterBranch === 'ALL' 
    ? stores 
    : stores.filter((s) => s.branchId === filterBranch);

  // Compute key metrics
  const totalStoresCount = activeStores.length;
  
  const allStoreAverages = activeStores.map((s) => 
    (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5
  );
  
  const globalAverageProgress = allStoreAverages.length > 0
    ? Math.round(allStoreAverages.reduce((a, b) => a + b, 0) / allStoreAverages.length)
    : 0;

  // Status breakdown
  const openedStores = activeStores.filter((s) => s.status === 'opened');
  const readyStores = activeStores.filter((s) => s.status === 'ready_for_opening');
  const constructingStores = activeStores.filter((s) => s.status === 'under_construction');
  const drawingStores = activeStores.filter((s) => s.status === 'drawing_review');
  const delayedStores = activeStores.filter((s) => s.status === 'delayed');

  // Document management breakdown
  const activeDocuments = filterBranch === 'ALL'
    ? documents
    : documents.filter((d) => d.branchId === filterBranch);

  const docApprovedCount = activeDocuments.filter((d) => d.status === 'approved').length;
  const docPendingCount = activeDocuments.filter((d) => d.status === 'pending_review').length;
  const docRejectedCount = activeDocuments.filter((d) => d.status === 'rejected_revising').length;
  const docAckCount = activeDocuments.filter((d) => d.status === 'acknowledged').length;

  // Discipline averages
  const overallElectrical = activeStores.length > 0 
    ? Math.round(activeStores.reduce((a, s) => a + s.progress.electrical, 0) / activeStores.length) 
    : 0;
  const overallHvac = activeStores.length > 0 
    ? Math.round(activeStores.reduce((a, s) => a + s.progress.hvac, 0) / activeStores.length) 
    : 0;
  const overallSanitary = activeStores.length > 0 
    ? Math.round(activeStores.reduce((a, s) => a + s.progress.sanitary, 0) / activeStores.length) 
    : 0;
  const overallSystems = activeStores.length > 0 
    ? Math.round((overallElectrical + overallHvac + overallSanitary) / 3) 
    : 0;
  const overallArch = activeStores.length > 0 
    ? Math.round(activeStores.reduce((a, s) => a + s.progress.architectural, 0) / activeStores.length) 
    : 0;

  // Color mapping for branches
  const branchSolidColors: Record<string, string> = {
    CMA: '#e11d48', // Rose Red
    CMI: '#0284c7', // Sky Blue
    CRI: '#059669', // Emerald
    LPG: '#65a30d', // Lime
    NKW: '#ea580c', // Orange
    PNL: '#9333ea', // Purple
  };

  // Safe numeric helper for progress fields
  const toNum = (val: unknown): number => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  };

  // Parse Thai BE (e.g. "24/12/2569 19:20 น.") or AD ("2026-12-24", "24/12/2026") to YYYY-MM-DD
  const parseDateToYMD = (raw?: string): string | null => {
    if (!raw || typeof raw !== 'string') return null;
    const text = raw.trim();
    if (!text) return null;

    // Match YYYY-MM-DD
    const isoMatch = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      let y = parseInt(isoMatch[1], 10);
      const m = parseInt(isoMatch[2], 10);
      const d = parseInt(isoMatch[3], 10);
      if (y >= 2400) y -= 543;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    // Match DD/MM/YYYY
    const dmyMatch = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dmyMatch) {
      const d = parseInt(dmyMatch[1], 10);
      const m = parseInt(dmyMatch[2], 10);
      let y = parseInt(dmyMatch[3], 10);
      if (y >= 2400) y -= 543;
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }

    return null;
  };

  const formatYMDShortTh = (ymd: string | null): string => {
    if (!ymd) return '-';
    const parts = ymd.split('-');
    if (parts.length !== 3) return ymd;
    const d = parseInt(parts[2], 10);
    const m = parseInt(parts[1], 10);
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  };

  const nowDate = new Date();
  const todayYMD = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;

  // Compute daily activity counts per store from real timestamps & uploaded photos
  const getStoreActivityMeta = (s: typeof stores[number]) => {
    const candidateDates = new Set<string>();
    const mainDates = [
      parseDateToYMD(s.lastSubmittedAt),
      parseDateToYMD(s.updatedAt),
      parseDateToYMD(s.partitionOpenedDate),
    ].filter(Boolean) as string[];
    mainDates.forEach((d) => candidateDates.add(d));

    const photoDates: string[] = [];
    if (Array.isArray(s.sitePhotos)) {
      s.sitePhotos.forEach((p) => {
        const pd = parseDateToYMD(p.uploadedDate) || parseDateToYMD(p.uploadedAt);
        if (pd) {
          photoDates.push(pd);
          candidateDates.add(pd);
        }
      });
    }

    const sortedDates = Array.from(candidateDates).sort();
    const latestDateYMD = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : null;
    const photosToday = photoDates.filter((d) => d === todayYMD).length;
    const updatedToday = mainDates.includes(todayYMD) || photosToday > 0;
    const dailyCountToday = (mainDates.includes(todayYMD) ? 1 : 0) + photosToday;
    const latestDayCount = latestDateYMD
      ? (mainDates.includes(latestDateYMD) ? 1 : 0) + photoDates.filter((d) => d === latestDateYMD).length
      : 0;

    return {
      updatedToday,
      photosToday,
      dailyCountToday,
      latestDateYMD,
      latestDayCount,
    };
  };

  // Detect whether any store across the app has real activity recorded today
  const hasAnyTodayActivity = stores.some((s) => getStoreActivityMeta(s).dailyCountToday > 0);

  // Prepare chart data for branches (real counts & per-discipline averages)
  const branchComparisonData = branches.map((b) => {
    const bStores = stores.filter((s) => s.branchId === b.id);
    const avg = getBranchAverageProgress(b.id);
    const decoratingStores = bStores.filter((s) => s.status !== 'opened');
    const openedCount = bStores.filter((s) => s.status === 'opened').length;

    const elecAvg = bStores.length > 0
      ? Math.round(bStores.reduce((sum, s) => sum + toNum(s.progress.electrical), 0) / bStores.length)
      : 0;
    const hvacAvg = bStores.length > 0
      ? Math.round(bStores.reduce((sum, s) => sum + toNum(s.progress.hvac), 0) / bStores.length)
      : 0;
    const saniAvg = bStores.length > 0
      ? Math.round(bStores.reduce((sum, s) => sum + toNum(s.progress.sanitary), 0) / bStores.length)
      : 0;
    const overallSysAvg = bStores.length > 0
      ? Math.round((elecAvg + hvacAvg + saniAvg) / 3)
      : 0;
    const archAvg = bStores.length > 0
      ? Math.round(bStores.reduce((sum, s) => sum + toNum(s.progress.architectural), 0) / bStores.length)
      : 0;

    // Daily workload derived strictly from real store update/photo timestamps
    const metas = bStores.map((s) => getStoreActivityMeta(s));
    const dailyUpdatesToday = metas.reduce((sum, m) => sum + m.dailyCountToday, 0);
    const branchDates = metas.map((m) => m.latestDateYMD).filter(Boolean).sort() as string[];
    const latestBranchDate = branchDates.length > 0 ? branchDates[branchDates.length - 1] : null;
    const latestDayUpdates = latestBranchDate
      ? metas.reduce((sum, m) => sum + (m.latestDateYMD === latestBranchDate ? Math.max(1, m.latestDayCount) : 0), 0)
      : 0;

    const dailyWorkload = hasAnyTodayActivity ? dailyUpdatesToday : latestDayUpdates;
    const workloadDateLabel = hasAnyTodayActivity
      ? `วันนี้ (${formatYMDShortTh(todayYMD)})`
      : latestBranchDate
        ? `ล่าสุด ${formatYMDShortTh(latestBranchDate)}`
        : 'ยังไม่มีอัปเดต';

    return {
      code: b.code,
      name: b.nameTh,
      nameEn: b.nameEn,
      average: avg,
      remainingPct: Math.max(0, 100 - avg),
      storeCount: bStores.length,
      decoratingCount: decoratingStores.length,
      openedCount,
      dailyWorkload,
      dailyUpdatesToday,
      workloadDateLabel,
      electrical: elecAvg,
      hvac: hvacAvg,
      sanitary: saniAvg,
      overallSystems: overallSysAvg,
      architectural: archAvg,
      color: branchSolidColors[b.code] || '#3b82f6',
      benchmark: globalAverageProgress,
    };
  });

  // Store-level comparison data for branch-specific view (for regular staff or branch focus)
  const storeComparisonData = activeStores.map((s, idx) => {
    const electrical = toNum(s.progress.electrical);
    const hvac = toNum(s.progress.hvac);
    const sanitary = toNum(s.progress.sanitary);
    const overallSystems = Math.round((electrical + hvac + sanitary) / 3);
    const architectural = toNum(s.progress.architectural);
    const avg = Math.round((electrical + hvac + sanitary + overallSystems + architectural) / 5);
    const meta = getStoreActivityMeta(s);
    const dailyWorkload = hasAnyTodayActivity ? meta.dailyCountToday : meta.latestDayCount;
    const workloadDateLabel = hasAnyTodayActivity
      ? `วันนี้ (${formatYMDShortTh(todayYMD)})`
      : meta.latestDateYMD
        ? `ล่าสุด ${formatYMDShortTh(meta.latestDateYMD)}`
        : 'ยังไม่มีอัปเดต';

    const palette = ['#0284c7', '#059669', '#e11d48', '#ea580c', '#9333ea', '#65a30d', '#d97706', '#0891b2'];
    return {
      code: s.unitNo || s.storeName.substring(0, 7),
      name: s.storeName,
      unitNo: s.unitNo,
      category: s.category,
      average: avg,
      remainingPct: Math.max(0, 100 - avg),
      storeCount: 1,
      decoratingCount: s.status !== 'opened' ? 1 : 0,
      openedCount: s.status === 'opened' ? 1 : 0,
      dailyWorkload,
      dailyUpdatesToday: meta.dailyCountToday,
      workloadDateLabel,
      color: palette[idx % palette.length],
      status: s.status,
      electrical,
      hvac,
      sanitary,
      overallSystems,
      architectural,
    };
  });

  // Multi-week trend data per branch
  const getBranchAvg = (code: string) => {
    const b = branches.find((item) => item.code === code);
    return b ? getBranchAverageProgress(b.id) : 50;
  };

  const weeklyTrendData = [
    { 
      week: 'W1', 
      label: '4 สัปดาห์ก่อน',
      CMA: Math.max(10, getBranchAvg('CMA') - 35), 
      CMI: Math.max(12, getBranchAvg('CMI') - 30), 
      CRI: Math.max(10, getBranchAvg('CRI') - 28), 
      LPG: Math.max(15, getBranchAvg('LPG') - 25), 
      NKW: Math.max(8, getBranchAvg('NKW') - 22), 
      PNL: Math.max(14, getBranchAvg('PNL') - 20),
      avg: Math.max(10, globalAverageProgress - 27),
    },
    { 
      week: 'W2', 
      label: '3 สัปดาห์ก่อน',
      CMA: Math.max(18, getBranchAvg('CMA') - 24), 
      CMI: Math.max(22, getBranchAvg('CMI') - 20), 
      CRI: Math.max(20, getBranchAvg('CRI') - 18), 
      LPG: Math.max(26, getBranchAvg('LPG') - 16), 
      NKW: Math.max(16, getBranchAvg('NKW') - 15), 
      PNL: Math.max(25, getBranchAvg('PNL') - 13),
      avg: Math.max(20, globalAverageProgress - 18),
    },
    { 
      week: 'W3', 
      label: '2 สัปดาห์ก่อน',
      CMA: Math.max(30, getBranchAvg('CMA') - 14), 
      CMI: Math.max(36, getBranchAvg('CMI') - 12), 
      CRI: Math.max(34, getBranchAvg('CRI') - 10), 
      LPG: Math.max(40, getBranchAvg('LPG') - 9), 
      NKW: Math.max(28, getBranchAvg('NKW') - 8), 
      PNL: Math.max(38, getBranchAvg('PNL') - 7),
      avg: Math.max(34, globalAverageProgress - 10),
    },
    { 
      week: 'W4', 
      label: 'สัปดาห์ก่อน',
      CMA: Math.max(42, getBranchAvg('CMA') - 6), 
      CMI: Math.max(48, getBranchAvg('CMI') - 5), 
      CRI: Math.max(45, getBranchAvg('CRI') - 4), 
      LPG: Math.max(50, getBranchAvg('LPG') - 3), 
      NKW: Math.max(38, getBranchAvg('NKW') - 3), 
      PNL: Math.max(46, getBranchAvg('PNL') - 2),
      avg: Math.max(45, globalAverageProgress - 4),
    },
    { 
      week: 'ปัจจุบัน', 
      label: 'สัปดาห์นี้',
      CMA: getBranchAvg('CMA'), 
      CMI: getBranchAvg('CMI'), 
      CRI: getBranchAvg('CRI'), 
      LPG: getBranchAvg('LPG'), 
      NKW: getBranchAvg('NKW'), 
      PNL: getBranchAvg('PNL'),
      avg: globalAverageProgress,
    },
  ];

  // --- Dynamic Pie Graph Data Breakdowns ---
  
  // 1. Daily Breakdown (สัดส่วนความคืบหน้าประจำวัน)
  const dailyDone = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 100;
  }).length;
  const dailyOnTrack = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 60 && avg < 100;
  }).length;
  const dailyInProgress = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 30 && avg < 60;
  }).length;
  const dailyPending = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg < 30;
  }).length;

  const dailyPieData = [
    { name: 'ส่งมอบสมบูรณ์ (100%)', value: dailyDone, color: '#10b981' },
    { name: 'คืบหน้าตามแผน (60-99%)', value: dailyOnTrack, color: '#0284c7' },
    { name: 'อยู่ระหว่างดำเนินการ (30-59%)', value: dailyInProgress, color: '#f59e0b' },
    { name: 'เริ่มงาน/ตรวจแบบ (<30%)', value: dailyPending, color: '#64748b' },
  ].filter(item => item.value > 0);

  // 2. Monthly Breakdown (สัดส่วนสถานะโครงการรายเดือน)
  const monthlyPieData = [
    { name: 'เปิดบริการแล้ว', value: openedStores.length, color: '#10b981' },
    { name: 'พร้อมเปิดในเดือนนี้', value: readyStores.length, color: '#0d9488' },
    { name: 'กำลังตกแต่งตามแผน', value: constructingStores.length, color: '#f59e0b' },
    { name: 'ตรวจแบบและอนุมัติ', value: drawingStores.length, color: '#3b82f6' },
    { name: 'ล่าช้ากว่าแผน', value: delayedStores.length, color: '#ef4444' },
  ].filter(item => item.value > 0);

  // 3. Yearly Breakdown (สัดส่วนภาพรวมแผนงานประจำปี 2026)
  const yearlyCompleted = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 100;
  }).length;
  const yearlyHigh = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 75 && avg < 100;
  }).length;
  const yearlyMid = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg >= 40 && avg < 75;
  }).length;
  const yearlyLow = activeStores.filter(s => {
    const avg = (s.progress.electrical + s.progress.hvac + s.progress.sanitary + s.progress.overallSystems + s.progress.architectural) / 5;
    return avg < 40;
  }).length;

  const yearlyPieData = [
    { name: 'เฟส 1: ส่งมอบสำเร็จ (100%)', value: yearlyCompleted, color: '#10b981' },
    { name: 'เฟส 2: ขั้นตอนสุดท้าย (75-99%)', value: yearlyHigh, color: '#06b6d4' },
    { name: 'เฟส 3: งานระบบหลัก (40-74%)', value: yearlyMid, color: '#f59e0b' },
    { name: 'เฟส 4: เริ่มงานตกแต่ง (<40%)', value: yearlyLow, color: '#8b5cf6' },
  ].filter(item => item.value > 0);

  // Active Pie Dataset based on selected timeframe
  const currentPieData = 
    pieTimeframe === 'daily' 
      ? dailyPieData 
      : pieTimeframe === 'yearly' 
      ? yearlyPieData 
      : monthlyPieData;

  const pieTitle = 
    pieTimeframe === 'daily' 
      ? 'ภาพรวมงานรายวัน (Daily Update)'
      : pieTimeframe === 'yearly'
      ? 'ภาพรวมแผนงานประจำปี 2026 (Yearly Summary)'
      : pieTimeframe === 'disciplines'
      ? 'ความก้าวหน้า 5 หมวดงานระบบ'
      : 'ภาพรวมสถานะรายเดือน (Monthly Status)';

  const pieSubtitle = 
    pieTimeframe === 'daily'
      ? 'สัดส่วนร้านค้าตามระดับ % ความคืบหน้าหน้างานวันนี้'
      : pieTimeframe === 'yearly'
      ? 'สัดส่วนความสำเร็จโครงการสะสมตลอดทั้งปี 2026'
      : pieTimeframe === 'disciplines'
      ? 'สัดส่วนเปอร์เซ็นต์เฉลี่ยแยกตามงานระบบ'
      : 'สัดส่วนสถานะโครงการตามรอบการเปิดบริการ';

  return (
    <div className="space-y-6 pb-12">
      {/* Top Filter & Quick Overview Bar (Minimalist) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse inline-block" />
            <span>
              {isAdmin 
                ? 'สรุปความก้าวหน้างานตกแต่งร้านค้าทุกสาขา (Central Overview)' 
                : `สรุปความก้าวหน้าสาขา ${activeBranchObj?.nameTh || activeBranchObj?.nameEn || userBranchId}`}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin 
              ? 'ภาพรวมสถิติ % ความก้าวหน้างานระบบและสถาปัตยกรรมทุกสาขา CPN' 
              : `ข้อมูลงานตกแต่งและสถานะงานระบบเฉพาะสาขา ${activeBranchObj?.nameTh || userBranchId}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Branch Filter Pills (Admin sees all, User sees only their assigned branch) */}
          {isAdmin ? (
            <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              <button
                onClick={() => setFilterBranch('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center space-x-1.5 ${
                  filterBranch === 'ALL'
                    ? 'bg-blue-900 text-amber-300 shadow-sm border border-blue-950 font-black'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <span>ทุกสาขา ({stores.length})</span>
                <span className="px-1.5 py-0.2 rounded-md bg-amber-400/20 text-amber-600 font-mono text-[10px] font-black">
                  {globalAverageProgress}%
                </span>
              </button>
              {branches.map((b) => {
                const count = stores.filter((s) => s.branchId === b.id).length;
                const avg = getBranchAverageProgress(b.id);
                const isSelected = filterBranch === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => setFilterBranch(b.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center space-x-1.5 ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 shadow-sm border border-amber-500 font-black'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    <span>{b.code}</span>
                    <span className="text-[10px] opacity-75">({count})</span>
                    <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                      isSelected 
                        ? 'bg-slate-900 text-amber-300' 
                        : 'bg-slate-200/80 text-slate-700'
                    }`}>
                      {avg}%
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-blue-900 text-amber-300 font-extrabold text-xs border border-amber-400/40">
              <Building2 className="w-3.5 h-3.5" />
              <span>สาขาประจำตัว: {activeBranchObj?.nameTh || activeBranchObj?.code || userBranchId} ({activeStores.length} ร้านค้า)</span>
            </div>
          )}

          {/* Export to CSV / Excel Button (Admin Feature) */}
          {isAdmin && (
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition shrink-0"
                title="ส่งออกข้อมูลเป็นไฟล์ CSV สำหรับเปิดใน Microsoft Excel หรือ Google Sheets"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV / Excel</span>
                <ChevronDown className="w-3 h-3 ml-0.5" />
              </button>

              {showExportMenu && (
                <div 
                  className="absolute right-0 mt-1.5 w-64 bg-slate-900 border border-amber-400/50 rounded-2xl shadow-xl z-50 py-1.5 text-xs text-white"
                  onMouseLeave={() => setShowExportMenu(false)}
                >
                  <div className="px-3 py-1 text-[10px] text-slate-400 uppercase font-bold border-b border-slate-800">
                    เลือกรูปแบบการส่งออก (Export Options)
                  </div>
                  <button
                    onClick={() => {
                      exportStoresToCSV(stores, branches);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-900 flex items-center space-x-2 transition"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-100">ข้อมูลร้านค้าทั้งหมด ({stores.length} ร้าน)</p>
                      <p className="text-[10px] text-slate-400">ชื่อร้าน, % 5 หมวดงาน, สถานะ, ผู้รับเหมา</p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      exportBranchSummaryToCSV(branches, stores, getBranchAverageProgress);
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-blue-900 flex items-center space-x-2 transition border-t border-slate-800/60"
                  >
                    <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-100">สรุปภาพรวมรายสาขา ({branches.length} สาขา)</p>
                      <p className="text-[10px] text-slate-400">KPI เป้าหมาย, ความคืบหน้าเฉลี่ย, ร้านที่เปิดจริง</p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4 Minimal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Overall Average Progress & Remaining Work */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">ความก้าวหน้าเฉลี่ยรวม</p>
            </div>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-3xl font-black text-slate-900 font-mono">
                {globalAverageProgress}%
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-100/90 text-amber-900 font-mono font-bold text-xs">
                เหลืออีก {Math.max(0, 100 - globalAverageProgress)}%
              </span>
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <div className="w-28 bg-slate-100 h-2 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all"
                  style={{ width: `${globalAverageProgress}%` }}
                  title={`ความคืบหน้าสำเร็จ: ${globalAverageProgress}%`}
                />
                <div
                  className="bg-amber-300 h-full transition-all"
                  style={{ width: `${Math.max(0, 100 - globalAverageProgress)}%` }}
                  title={`งานที่คงเหลือ: ${Math.max(0, 100 - globalAverageProgress)}%`}
                />
              </div>
              <span className="text-[10px] text-slate-500 font-medium">
                เหลืองาน {Math.max(0, 100 - globalAverageProgress)}%
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: In Progress / ดำเนินการ */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">ดำเนินการ (In Progress)</p>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-3xl font-black text-amber-600 font-mono">
                {constructingStores.length}
              </span>
              <span className="text-xs font-bold text-slate-500">
                ร้าน ({Math.round((constructingStores.length / (totalStoresCount || 1)) * 100)}%)
              </span>
            </div>
            <p className="text-[11px] text-amber-700 font-medium mt-1">
              กำลังตกแต่งงานระบบและสถาปัตย์
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
            <HardHat className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Opened & Ready */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">เปิดบริการ / พร้อมเปิด</p>
            <div className="flex items-baseline space-x-2 mt-1">
              <span className="text-3xl font-black text-emerald-600 font-mono">
                {openedStores.length + readyStores.length}
              </span>
              <span className="text-xs font-bold text-slate-500">
                ร้าน ({Math.round(((openedStores.length + readyStores.length) / (totalStoresCount || 1)) * 100)}%)
              </span>
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">
              เปิดแล้ว {openedStores.length} • พร้อมเปิด {readyStores.length}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0 shadow-sm">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Document Management & Drawing Reviews Button Card */}
        <div 
          id="kpi-card-document-management"
          onClick={() => setActiveView('drawing_docs')}
          className="bg-white hover:bg-indigo-50/50 border-2 border-indigo-200/90 hover:border-indigo-500 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group relative"
          title="คลิกเพื่อเข้าสู่ระบบจัดการเอกสาร & แบบแปลน Drawing ทั้งหมด"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center space-x-1.5">
                <p className="text-xs font-bold text-slate-700 group-hover:text-indigo-900 transition">
                  ระบบจัดการเอกสาร & แบบตรวจ
                </p>
                <span className="text-[10px] text-indigo-600 font-black group-hover:translate-x-1 transition-transform flex items-center">
                  <span>เปิดระบบ</span>
                  <ArrowRight className="w-3 h-3 ml-0.5" />
                </span>
              </div>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-indigo-700 font-mono group-hover:scale-105 transition-transform">
                  {activeDocuments.length}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  ไฟล์งาน {filterBranch === 'ALL' ? '(รวม 6 สาขา)' : `(สาขา ${filterBranch})`}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0 shadow-xs group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <FileCheck className="w-6 h-6" />
            </div>
          </div>

          {/* Small document status badges at the bottom corner of the button */}
          <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
            <span 
              className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold font-mono flex items-center space-x-1"
              title={`เอกสารอนุมัติแล้ว: ${docApprovedCount} ไฟล์`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              <span>อนุมัติ {docApprovedCount}</span>
            </span>
            <span 
              className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80 text-[10px] font-bold font-mono flex items-center space-x-1"
              title={`เอกสารรอตรวจแบบ: ${docPendingCount} ไฟล์`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
              <span>รอตรวจ {docPendingCount}</span>
            </span>
            {docRejectedCount > 0 ? (
              <span 
                className="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 text-[10px] font-bold font-mono flex items-center space-x-1"
                title={`เอกสารส่งแก้ไข: ${docRejectedCount} ไฟล์`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block" />
                <span>ส่งแก้ {docRejectedCount}</span>
              </span>
            ) : null}
            {docAckCount > 0 ? (
              <span 
                className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold font-mono flex items-center space-x-1"
                title={`เอกสารรับทราบ: ${docAckCount} ไฟล์`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
                <span>รับทราบ {docAckCount}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main 2-Column Minimal Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Chart (7 Cols): Line Graph & Branch Progress Overview */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="font-black text-base text-slate-900 flex items-center space-x-2">
                <LineChartIcon className="w-4 h-4 text-blue-900" />
                <span>
                  {isAdmin 
                    ? 'เปรียบเทียบปริมาณงานต่อวัน ร้านค้าตกแต่ง และค่าเฉลี่ยแต่ละงาน' 
                    : `เปรียบเทียบงานต่อวันและค่าเฉลี่ยแต่ละงาน สาขา ${activeBranchObj?.nameTh || activeBranchObj?.code || ''}`}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {isAdmin 
                  ? `กราฟเส้นแกนคู่เปรียบเทียบ 6 สาขา • ${hasAnyTodayActivity ? `อัปเดตวันนี้ (${formatYMDShortTh(todayYMD)})` : 'อ้างอิงปริมาณงานวันล่าสุดที่มีบันทึก'}` 
                  : `เปรียบเทียบงานตกแต่งทั้ง 5 หมวดและปริมาณอัปเดตรายร้านค้า (${activeStores.length} ร้านค้า)`}
              </p>
            </div>

            {/* Chart Type Toggles */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto shrink-0">
              <button
                onClick={() => setChartType('line')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                  chartType === 'line'
                    ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={isAdmin ? "ดูกราฟเส้นเปรียบเทียบสาขา" : "ดูกราฟเส้นร้านค้าในสาขา"}
              >
                <LineChartIcon className="w-3.5 h-3.5" />
                <span>กราฟเส้น</span>
              </button>

              <button
                onClick={() => setChartType('trend')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                  chartType === 'trend'
                    ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="ดูแนวโน้มรายสัปดาห์ (Weekly Trend)"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>แนวโน้มสัปดาห์</span>
              </button>

              <button
                onClick={() => setChartType('bar')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                  chartType === 'bar'
                    ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="ดูกราฟแท่งเปรียบเทียบ"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>กราฟแท่ง</span>
              </button>
            </div>
          </div>

          {/* 1. Multi-Series Dual-Axis Line Chart View */}
          {chartType === 'line' && (
            <div className="space-y-2.5">
              {/* Series View Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/90 border border-slate-200/80 rounded-xl px-2.5 py-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLineSeriesMode('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      lineSeriesMode === 'all'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    ทั้งหมด
                  </button>
                  <button
                    type="button"
                    onClick={() => setLineSeriesMode('disciplines')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      lineSeriesMode === 'disciplines'
                        ? 'bg-blue-900 text-amber-300 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    เฉลี่ยแต่ละงาน (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLineSeriesMode('volume')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      lineSeriesMode === 'volume'
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {isAdmin ? 'ร้านค้า & งาน/วัน' : 'งาน/วัน & คงเหลือ'}
                  </button>
                </div>
                <span className="text-[10px] font-medium text-slate-500 hidden sm:inline">
                  {lineSeriesMode === 'disciplines'
                    ? 'แกนซ้าย: ความก้าวหน้า (%)'
                    : 'ซ้าย: % ความก้าวหน้า • ขวา: จำนวนร้าน / งานต่อวัน'}
                </span>
              </div>

              <div className="h-64 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={isAdmin ? branchComparisonData : storeComparisonData}
                    margin={{ top: 10, right: lineSeriesMode === 'disciplines' ? 12 : 4, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="code"
                      stroke="#64748b"
                      fontSize={11}
                      fontWeight="bold"
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="pct"
                      stroke="#64748b"
                      fontSize={11}
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tickLine={false}
                    />
                    {lineSeriesMode !== 'disciplines' && (
                      <YAxis
                        yAxisId="count"
                        orientation="right"
                        stroke="#059669"
                        fontSize={11}
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        width={34}
                      />
                    )}
                    <Tooltip
                      cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-2 border border-amber-400/40 min-w-[235px]">
                              <div className="flex items-center space-x-2 border-b border-slate-700/80 pb-1.5">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: data.color }}
                                />
                                <p className="font-bold text-amber-300 text-xs leading-tight">
                                  {data.name} {data.unitNo ? `(${data.unitNo})` : (data.code ? `(${data.code})` : '')}
                                </p>
                              </div>

                              {/* Volume & Store Count */}
                              <div className="space-y-1 text-[11px]">
                                {isAdmin ? (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <span className="flex items-center space-x-1.5 text-slate-300">
                                        <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
                                        <span>ร้านค้าตกแต่ง:</span>
                                      </span>
                                      <span className="font-mono font-bold text-white">
                                        {data.decoratingCount} <span className="text-slate-400 font-normal">/ {data.storeCount} ร้าน</span>
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <span className="text-slate-400 pl-3.5">เปิดบริการแล้ว:</span>
                                      <span className="font-mono text-emerald-300">{data.openedCount} ร้าน</span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-300">หมวดหมู่ร้านค้า:</span>
                                    <span className="text-slate-200">{data.category || '-'}</span>
                                  </div>
                                )}
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center space-x-1.5 text-slate-300">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                                    <span>ปริมาณงานต่อวัน:</span>
                                  </span>
                                  <span className="font-mono font-bold text-emerald-400">
                                    {data.dailyWorkload} รายการ
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-slate-400 pl-3.5">
                                  <span>รอบข้อมูลอ้างอิง</span>
                                  <span>{data.workloadDateLabel}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-400 pl-3.5">งานคงเหลือเฉลี่ย:</span>
                                  <span className="font-mono text-amber-300">{data.remainingPct}%</span>
                                </div>
                              </div>

                              {/* Per-Discipline Averages */}
                              <div className="pt-1.5 border-t border-slate-700/80 space-y-1 text-[11px]">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                                  ค่าเฉลี่ยงานตกแต่งแต่ละงาน
                                </p>
                                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="flex items-center space-x-1 text-slate-300">
                                      <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                                      <span>ไฟฟ้า:</span>
                                    </span>
                                    <span className="font-mono font-bold">{data.electrical}%</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="flex items-center space-x-1 text-slate-300">
                                      <span className="w-2 h-2 rounded-full bg-cyan-500 inline-block" />
                                      <span>แอร์:</span>
                                    </span>
                                    <span className="font-mono font-bold">{data.hvac}%</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="flex items-center space-x-1 text-slate-300">
                                      <span className="w-2 h-2 rounded-full bg-teal-500 inline-block" />
                                      <span>สุขาภิบาล:</span>
                                    </span>
                                    <span className="font-mono font-bold">{data.sanitary}%</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="flex items-center space-x-1 text-slate-300">
                                      <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />
                                      <span>รวมระบบ:</span>
                                    </span>
                                    <span className="font-mono font-bold">{data.overallSystems}%</span>
                                  </div>
                                  <div className="flex items-center justify-between col-span-2">
                                    <span className="flex items-center space-x-1 text-slate-300">
                                      <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                                      <span>อาคาร / สถาปัตย์:</span>
                                    </span>
                                    <span className="font-mono font-bold">{data.architectural}%</span>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between pt-1 mt-1 border-t border-slate-700/60">
                                  <span className="text-slate-200 font-bold">ความก้าวหน้าเฉลี่ยรวม:</span>
                                  <strong className="text-emerald-400 font-mono text-xs font-black">
                                    {data.average}%
                                  </strong>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />

                    <ReferenceLine
                      yAxisId="pct"
                      y={globalAverageProgress}
                      stroke="#cbd5e1"
                      strokeDasharray="4 4"
                    />

                    {/* Volume Lines (Right Axis) */}
                    {lineSeriesMode !== 'disciplines' && isAdmin && (
                      <Line
                        yAxisId="count"
                        type="monotone"
                        dataKey="decoratingCount"
                        name="ร้านค้าตกแต่ง (ร้าน)"
                        stroke="#1e293b"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#ffffff', stroke: '#1e293b', strokeWidth: 2 }}
                        activeDot={{ r: 5.5, fill: '#1e293b' }}
                      />
                    )}
                    {lineSeriesMode !== 'disciplines' && (
                      <Line
                        yAxisId="count"
                        type="monotone"
                        dataKey="dailyWorkload"
                        name="ปริมาณงานต่อวัน (รายการ)"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        strokeDasharray="5 4"
                        dot={{ r: 3.5, fill: '#ffffff', stroke: '#10b981', strokeWidth: 2 }}
                        activeDot={{ r: 5.5, fill: '#10b981' }}
                      />
                    )}

                    {/* Discipline Average Lines (Left Axis %) */}
                    {lineSeriesMode !== 'volume' && (
                      <>
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="electrical"
                          name="ไฟฟ้า (%)"
                          stroke="#f59e0b"
                          strokeWidth={1.8}
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="hvac"
                          name="ปรับอากาศ (%)"
                          stroke="#06b6d4"
                          strokeWidth={1.8}
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="sanitary"
                          name="สุขาภิบาล (%)"
                          stroke="#14b8a6"
                          strokeWidth={1.8}
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="overallSystems"
                          name="รวมระบบ 3 ระบบ (%)"
                          stroke="#6366f1"
                          strokeWidth={2}
                          strokeDasharray="3 3"
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          yAxisId="pct"
                          type="monotone"
                          dataKey="architectural"
                          name="สถาปัตย์ (%)"
                          stroke="#f43f5e"
                          strokeWidth={1.8}
                          dot={{ r: 2.5 }}
                          activeDot={{ r: 5 }}
                        />
                      </>
                    )}

                    {/* Remaining % line in volume mode for non-admin */}
                    {lineSeriesMode === 'volume' && !isAdmin && (
                      <Line
                        yAxisId="pct"
                        type="monotone"
                        dataKey="remainingPct"
                        name="งานคงเหลือ (%)"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 3 }}
                      />
                    )}

                    {/* Overall Average Line (Left Axis %) */}
                    <Line
                      yAxisId="pct"
                      type="monotone"
                      dataKey="average"
                      name="เฉลี่ยรวม (%)"
                      stroke="#1e3a8a"
                      strokeWidth={3}
                      dot={(props: any) => {
                        const { cx, cy, payload } = props;
                        return (
                          <g key={`dot-${payload.code}`}>
                            <circle cx={cx} cy={cy} r={4.5} fill="#ffffff" stroke={payload.color} strokeWidth={2.5} />
                            <circle cx={cx} cy={cy} r={2} fill={payload.color} />
                          </g>
                        );
                      }}
                      activeDot={{ r: 6.5, stroke: '#ffffff', strokeWidth: 2, fill: '#1e3a8a' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Compact Series Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center space-x-1 font-bold text-slate-800">
                  <span className="w-3 h-0.5 bg-blue-900 rounded-full inline-block" />
                  <span>เฉลี่ยรวม (%)</span>
                </span>
                {lineSeriesMode !== 'disciplines' && isAdmin && (
                  <span className="inline-flex items-center space-x-1 font-semibold text-slate-800">
                    <span className="w-3 h-0.5 bg-slate-800 rounded-full inline-block" />
                    <span>ร้านค้าตกแต่ง (ร้าน)</span>
                  </span>
                )}
                {lineSeriesMode !== 'disciplines' && (
                  <span className="inline-flex items-center space-x-1 font-semibold text-emerald-700">
                    <span className="w-3 border-t-2 border-dashed border-emerald-500 inline-block" />
                    <span>ปริมาณงาน/วัน</span>
                  </span>
                )}
                {lineSeriesMode === 'volume' && !isAdmin && (
                  <span className="inline-flex items-center space-x-1 font-semibold text-amber-700">
                    <span className="w-3 border-t-2 border-dashed border-amber-500 inline-block" />
                    <span>งานคงเหลือ (%)</span>
                  </span>
                )}
                {lineSeriesMode !== 'volume' && (
                  <>
                    <span className="inline-flex items-center space-x-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                      <span>ไฟฟ้า</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block" />
                      <span>ปรับอากาศ</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block" />
                      <span>สุขาภิบาล</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <span className="w-3 border-t-2 border-dashed border-indigo-500 inline-block" />
                      <span>รวมระบบ</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                      <span>สถาปัตย์</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 2. Weekly Trend Multi-Line View */}
          {chartType === 'trend' && (
            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={weeklyTrendData}
                  margin={{ top: 15, right: 15, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="week" 
                    stroke="#64748b" 
                    fontSize={12} 
                    fontWeight="bold" 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={12} 
                    domain={[0, 100]} 
                    tickFormatter={(v) => `${v}%`} 
                    tickLine={false} 
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1.5 border border-amber-400/40 min-w-[200px]">
                            <p className="font-bold text-amber-300 text-xs border-b border-slate-700 pb-1">
                              ความก้าวหน้ารายสัปดาห์: {label}
                            </p>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1">
                              {payload.map((entry: any) => (
                                <div key={entry.name} className="flex items-center justify-between text-[11px]">
                                  <span className="flex items-center space-x-1">
                                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                                    <span className="text-slate-300 font-bold">{entry.name}:</span>
                                  </span>
                                  <span className="font-mono font-black text-white">{entry.value}%</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={100} stroke="#10b981" strokeDasharray="3 3" />
                  {isAdmin ? (
                    <>
                      <Line type="monotone" dataKey="CMA" name="CMA" stroke={branchSolidColors.CMA} strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="CMI" name="CMI" stroke={branchSolidColors.CMI} strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="CRI" name="CRI" stroke={branchSolidColors.CRI} strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="LPG" name="LPG" stroke={branchSolidColors.LPG} strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="NKW" name="NKW" stroke={branchSolidColors.NKW} strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="PNL" name="PNL" stroke={branchSolidColors.PNL} strokeWidth={2.5} dot={{ r: 3 }} />
                    </>
                  ) : (
                    <>
                      <Line 
                        type="monotone" 
                        dataKey={userBranchId || 'CMA'} 
                        name={activeBranchObj?.nameTh || userBranchId || 'สาขา'} 
                        stroke={branchSolidColors[userBranchId || 'CMA'] || '#0284c7'} 
                        strokeWidth={3} 
                        dot={{ r: 5 }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="avg" 
                        name="ค่าเฉลี่ย CPN" 
                        stroke="#f59e0b" 
                        strokeWidth={2} 
                        strokeDasharray="4 4"
                        dot={{ r: 3 }} 
                      />
                    </>
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* 3. Bar Chart View */}
          {chartType === 'bar' && (
            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={isAdmin ? branchComparisonData : storeComparisonData}
                  margin={{ top: 15, right: 15, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis 
                    dataKey="code" 
                    stroke="#64748b" 
                    fontSize={11} 
                    fontWeight="bold" 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={12} 
                    domain={[0, 100]} 
                    tickFormatter={(v) => `${v}%`} 
                    tickLine={false} 
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-amber-400/40">
                            <p className="font-bold text-amber-300">
                              {data.name} {data.unitNo ? `(${data.unitNo})` : (data.code ? `(${data.code})` : '')}
                            </p>
                            <p className="text-slate-200">ความก้าวหน้าเฉลี่ย: <strong className="text-emerald-400 text-sm font-mono">{data.average}%</strong></p>
                            {isAdmin ? (
                              <p className="text-slate-400 text-[11px]">ร้านค้าทั้งหมด: {data.storeCount} ร้าน</p>
                            ) : (
                              <p className="text-slate-400 text-[11px]">หมวดหมู่: {data.category || '-'}</p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={100} stroke="#cbd5e1" strokeDasharray="3 3" />
                  <Bar 
                    dataKey="average" 
                    name="ความก้าวหน้า" 
                    radius={[8, 8, 0, 0]} 
                    barSize={38}
                  >
                    {(isAdmin ? branchComparisonData : storeComparisonData).map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Quick Mini Stats Under Chart */}
          <div className="pt-3 border-t border-slate-100">
            {isAdmin ? (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {branchComparisonData.map((b) => (
                  <div
                    key={b.code}
                    onClick={() => setFilterBranch(b.code)}
                    className={`p-1.5 rounded-xl cursor-pointer transition text-xs flex flex-col items-center ${
                      filterBranch === b.code
                        ? 'bg-amber-100 text-amber-900 font-black ring-1 ring-amber-400'
                        : 'hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div className="flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                      <p className="font-bold text-[11px]">{b.code}</p>
                    </div>
                    <p className="font-black text-slate-900 font-mono text-xs mt-0.5">{b.average}%</p>
                    <p className="text-[10px] font-medium text-slate-500 mt-0.5 font-mono leading-tight">
                      {b.decoratingCount} ร้าน • {b.dailyWorkload} งาน
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pb-1">
                {storeComparisonData.map((s) => (
                  <div 
                    key={s.code}
                    className="p-1.5 px-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex flex-col items-center shrink-0 min-w-[80px]"
                  >
                    <div className="flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                      <p className="font-bold text-[11px] text-slate-800 truncate max-w-[70px]" title={s.name}>{s.name}</p>
                    </div>
                    <p className="font-black text-blue-950 font-mono text-xs mt-0.5">{s.average}%</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Chart (5 Cols): Interactive Pie Graph (รายวัน / เดือน / ปี) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-black text-base text-slate-900 flex items-center space-x-1.5">
                  <PieChartIcon className="w-4 h-4 text-blue-900" />
                  <span>{pieTitle}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {pieSubtitle}
                </p>
              </div>

              {/* Timeframe Selector Icon Buttons (Clean, compact, no scrollbar) */}
              <div 
                id="pie-timeframe-selector"
                className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/90 shrink-0 shadow-inner"
              >
                <button
                  id="btn-timeframe-daily"
                  onClick={() => setPieTimeframe('daily')}
                  className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                    pieTimeframe === 'daily'
                      ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="รายวัน (Daily)"
                  aria-label="รายวัน (Daily)"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">รายวัน</span>
                </button>

                <button
                  id="btn-timeframe-monthly"
                  onClick={() => setPieTimeframe('monthly')}
                  className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                    pieTimeframe === 'monthly'
                      ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="รายเดือน (Monthly)"
                  aria-label="รายเดือน (Monthly)"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">รายเดือน</span>
                </button>

                <button
                  id="btn-timeframe-yearly"
                  onClick={() => setPieTimeframe('yearly')}
                  className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                    pieTimeframe === 'yearly'
                      ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="รายปี 2026 (Yearly)"
                  aria-label="รายปี (Yearly)"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">รายปี</span>
                </button>

                <button
                  id="btn-timeframe-disciplines"
                  onClick={() => setPieTimeframe('disciplines')}
                  className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                    pieTimeframe === 'disciplines'
                      ? 'bg-blue-900 text-amber-300 shadow-sm font-black'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="5 หมวดงานระบบ (Disciplines)"
                  aria-label="หมวดงาน (Disciplines)"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">หมวดงาน</span>
                </button>
              </div>
            </div>

            {/* Render Pie Chart for Daily / Monthly / Yearly */}
            {pieTimeframe !== 'disciplines' ? (
              <div className="flex flex-col items-center">
                <div className="h-52 w-full relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            const percent = Math.round((data.value / (activeStores.length || 1)) * 100);
                            return (
                              <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow-xl text-xs space-y-1 border border-amber-400/40 min-w-[150px]">
                                <div className="flex items-center space-x-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: data.color }} />
                                  <p className="font-bold text-amber-300">{data.name}</p>
                                </div>
                                <div className="flex justify-between border-t border-slate-700 pt-1 text-[11px]">
                                  <span className="text-slate-300">จำนวนร้านค้า:</span>
                                  <strong className="text-white font-mono font-bold">{data.value} ร้าน ({percent}%)</strong>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Pie
                        data={currentPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="#ffffff"
                        strokeWidth={2}
                      >
                        {currentPieData.map((entry, index) => (
                          <Cell key={`cell-pie-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Donut Badge */}
                  <div className="absolute flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-2xl font-black font-mono text-slate-900 leading-none">
                      {activeStores.length}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                      ร้านค้าทั้งหมด
                    </span>
                  </div>
                </div>

                {/* Pie Chart Legend List (Clean Minimal Chips) */}
                <div className="grid grid-cols-2 gap-2 w-full pt-2">
                  {currentPieData.map((item) => {
                    const percent = Math.round((item.value / (activeStores.length || 1)) * 100);
                    return (
                      <div 
                        key={item.name}
                        className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="flex items-center space-x-1.5 min-w-0 pr-1">
                          <span 
                            className="w-2.5 h-2.5 rounded-full shrink-0" 
                            style={{ backgroundColor: item.color }} 
                          />
                          <span className="font-medium text-slate-700 truncate text-[11px]" title={item.name}>
                            {item.name}
                          </span>
                        </div>
                        <span className="font-mono font-black text-slate-900 text-xs shrink-0">
                          {item.value} <span className="text-[10px] text-slate-500 font-normal">({percent}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* 5 Disciplines Breakdown View (หมวดงานระบบ) */
              <div className="space-y-3 pt-1">
                {/* 1. ไฟฟ้า */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>1. ระบบไฟฟ้า (Electrical)</span>
                    </span>
                    <span className="font-black font-mono text-amber-600 text-sm">
                      {overallElectrical}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full transition-all duration-300"
                      style={{ width: `${overallElectrical}%` }}
                    />
                  </div>
                </div>

                {/* 2. แอร์ */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Wind className="w-3.5 h-3.5 text-cyan-500" />
                      <span>2. ระบบปรับอากาศ (HVAC)</span>
                    </span>
                    <span className="font-black font-mono text-cyan-600 text-sm">
                      {overallHvac}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                      style={{ width: `${overallHvac}%` }}
                    />
                  </div>
                </div>

                {/* 3. สุขาภิบาล */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Droplet className="w-3.5 h-3.5 text-teal-500" />
                      <span>3. ระบบสุขาภิบาล (Sanitary)</span>
                    </span>
                    <span className="font-black font-mono text-teal-600 text-sm">
                      {overallSanitary}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-teal-500 rounded-full transition-all duration-300"
                      style={{ width: `${overallSanitary}%` }}
                    />
                  </div>
                </div>

                {/* 4. รวมระบบ */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div>
                      <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                        <span>4. งานระบบรวม (Overall Systems)</span>
                      </span>
                      <span className="text-[10px] text-slate-400 block font-normal">
                        * ผลรวมเฉลี่ย ไฟฟ้า ({overallElectrical}%) + ปรับอากาศ ({overallHvac}%) + สุขาภิบาล ({overallSanitary}%)
                      </span>
                    </div>
                    <span className="font-black font-mono text-indigo-600 text-sm">
                      {overallSystems}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                      style={{ width: `${overallSystems}%` }}
                    />
                  </div>
                </div>

                {/* 5. อาคาร */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Building2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>5. งานอาคาร/ตกแต่ง (Architectural)</span>
                    </span>
                    <span className="font-black font-mono text-rose-600 text-sm">
                      {overallArch}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-rose-500 rounded-full transition-all duration-300"
                      style={{ width: `${overallArch}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Call-to-action button to Progress Input */}
          <div className="pt-4 border-t border-slate-100 mt-3">
            <button
              onClick={() => setActiveView('progress_input')}
              className="w-full py-2 bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 text-amber-300 font-bold text-xs rounded-xl shadow-sm border border-amber-400/40 flex items-center justify-center space-x-2 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>ไปยังหน้าป้อนเปอร์เซ็นต์ (% Progress Input)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Project Status Segmented Distribution & Detailed Lifecycle Cards */}
      <div 
        id="project-status-distribution-section"
        className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
      >
        {/* Header & Overall Lifecycle Metrics */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-900" />
              <h3 className="font-black text-base text-slate-900">
                สถานะและขั้นตอนความพร้อมโครงการ (Project Status & Lifecycle)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              แสดงสัดส่วนและรายละเอียดความพร้อมร้านค้าตาม 5 ขั้นตอนการดำเนินงาน ({activeStores.length} ร้านค้า)
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center space-x-2 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <div className="text-right">
                <span className="text-[11px] font-bold text-emerald-800">
                  อัตราส่งมอบ & พร้อมเปิด:
                </span>
                <span className="ml-1 text-xs font-black font-mono text-emerald-700">
                  {Math.round(((openedStores.length + readyStores.length) / (totalStoresCount || 1)) * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Multi-segment Visual Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>แถบสัดส่วนสถานะรวม (Progress Distribution Bar)</span>
            <span className="font-mono text-[11px] text-slate-400">
              รวม {activeStores.length} ร้าน
            </span>
          </div>

          <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner p-0.5 gap-0.5">
            {openedStores.length > 0 && (
              <div 
                className="bg-emerald-500 h-full rounded-l-full transition-all duration-500 hover:brightness-110 cursor-pointer" 
                style={{ width: `${(openedStores.length / (activeStores.length || 1)) * 100}%` }}
                title={`เปิดแล้ว: ${openedStores.length} ร้าน (${Math.round((openedStores.length / (activeStores.length || 1)) * 100)}%)`}
              />
            )}
            {readyStores.length > 0 && (
              <div 
                className="bg-teal-500 h-full transition-all duration-500 hover:brightness-110 cursor-pointer" 
                style={{ width: `${(readyStores.length / (activeStores.length || 1)) * 100}%` }}
                title={`พร้อมเปิด: ${readyStores.length} ร้าน (${Math.round((readyStores.length / (activeStores.length || 1)) * 100)}%)`}
              />
            )}
            {constructingStores.length > 0 && (
              <div 
                className="bg-amber-400 h-full transition-all duration-500 hover:brightness-110 cursor-pointer" 
                style={{ width: `${(constructingStores.length / (activeStores.length || 1)) * 100}%` }}
                title={`กำลังตกแต่ง: ${constructingStores.length} ร้าน (${Math.round((constructingStores.length / (activeStores.length || 1)) * 100)}%)`}
              />
            )}
            {drawingStores.length > 0 && (
              <div 
                className="bg-blue-500 h-full transition-all duration-500 hover:brightness-110 cursor-pointer" 
                style={{ width: `${(drawingStores.length / (activeStores.length || 1)) * 100}%` }}
                title={`ตรวจแบบ: ${drawingStores.length} ร้าน (${Math.round((drawingStores.length / (activeStores.length || 1)) * 100)}%)`}
              />
            )}
            {delayedStores.length > 0 && (
              <div 
                className="bg-rose-500 h-full rounded-r-full transition-all duration-500 hover:brightness-110 cursor-pointer" 
                style={{ width: `${(delayedStores.length / (activeStores.length || 1)) * 100}%` }}
                title={`ล่าช้า: ${delayedStores.length} ร้าน (${Math.round((delayedStores.length / (activeStores.length || 1)) * 100)}%)`}
              />
            )}
          </div>
        </div>

        {/* 5 Distinct Status Detail Cards with Icons & Breakdown (Responsive 2-column on mobile, 5-column on desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-3 pt-1">
          
          {/* 1. Opened Card */}
          <div 
            id="status-card-opened"
            className="p-3 sm:p-3.5 rounded-xl border border-emerald-200/90 bg-emerald-50/40 hover:bg-emerald-50/70 transition-all flex flex-col justify-between space-y-2 shadow-xs group"
          >
            <div className="flex items-start justify-between">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-100/90 text-emerald-800 font-mono font-bold text-[10px] sm:text-[11px]">
                {Math.round((openedStores.length / (totalStoresCount || 1)) * 100)}%
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>เปิดบริการแล้ว</span>
              </p>
              <p className="text-[10px] text-emerald-800 font-medium mt-0.5">
                Opened & Operating
              </p>
            </div>

            <div className="pt-1.5 sm:pt-2 border-t border-emerald-200/60 flex items-baseline justify-between">
              <span className="text-lg sm:text-xl font-black font-mono text-emerald-700">
                {openedStores.length}
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500">ร้านค้า</span>
            </div>

            <p className="text-[10px] text-slate-500 leading-tight hidden xs:block">
              ส่งมอบงานสมบูรณ์ 100% เปิดขายตามแผนงาน
            </p>
          </div>

          {/* 2. Ready for Opening Card */}
          <div 
            id="status-card-ready"
            className="p-3 sm:p-3.5 rounded-xl border border-teal-200/90 bg-teal-50/40 hover:bg-teal-50/70 transition-all flex flex-col justify-between space-y-2 shadow-xs group"
          >
            <div className="flex items-start justify-between">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-teal-100 border border-teal-200 flex items-center justify-center text-teal-700 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-teal-100/90 text-teal-800 font-mono font-bold text-[10px] sm:text-[11px]">
                {Math.round((readyStores.length / (totalStoresCount || 1)) * 100)}%
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>พร้อมเปิดบริการ</span>
              </p>
              <p className="text-[10px] text-teal-800 font-medium mt-0.5">
                Ready for Opening
              </p>
            </div>

            <div className="pt-1.5 sm:pt-2 border-t border-teal-200/60 flex items-baseline justify-between">
              <span className="text-lg sm:text-xl font-black font-mono text-teal-700">
                {readyStores.length}
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500">ร้านค้า</span>
            </div>

            <p className="text-[10px] text-slate-500 leading-tight hidden xs:block">
              ตรวจรับระบบเรียบร้อย รอเปิด Grand Opening
            </p>
          </div>

          {/* 3. Under Construction Card */}
          <div 
            id="status-card-construction"
            className="p-3 sm:p-3.5 rounded-xl border border-amber-200/90 bg-amber-50/40 hover:bg-amber-50/70 transition-all flex flex-col justify-between space-y-2 shadow-xs group"
          >
            <div className="flex items-start justify-between">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
                <HardHat className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-amber-100/90 text-amber-800 font-mono font-bold text-[10px] sm:text-[11px]">
                {Math.round((constructingStores.length / (totalStoresCount || 1)) * 100)}%
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>กำลังตกแต่ง</span>
              </p>
              <p className="text-[10px] text-amber-800 font-medium mt-0.5">
                Under Construction
              </p>
            </div>

            <div className="pt-1.5 sm:pt-2 border-t border-amber-200/60 flex items-baseline justify-between">
              <span className="text-lg sm:text-xl font-black font-mono text-amber-700">
                {constructingStores.length}
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500">ร้านค้า</span>
            </div>

            <p className="text-[10px] text-slate-500 leading-tight hidden xs:block">
              ผู้รับเหมาเข้าพื้นที่ ติดตั้งงานระบบและสถาปัตย์
            </p>
          </div>

          {/* 4. Drawing Review Card (Selected Device / Drawing Review) */}
          <div 
            id="status-card-drawing"
            onClick={() => setActiveView('drawing_docs')}
            className="p-3 sm:p-3.5 rounded-xl border border-blue-300/90 bg-blue-50/50 hover:bg-blue-100/70 hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between space-y-2 shadow-xs group cursor-pointer"
            title="คลิกเพื่อเข้าสู่ระบบคลังไฟล์ตรวจแบบ & รายงานการตรวจแบบ"
          >
            <div className="flex items-start justify-between">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition">
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="flex items-center space-x-1">
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 font-mono font-black text-[10px]" title="จำนวนไฟล์ตรวจแบบในระบบ">
                  {documents.length} ไฟล์
                </span>
                <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-blue-100/90 text-blue-800 font-mono font-bold text-[10px] sm:text-[11px]">
                  {Math.round((drawingStores.length / (totalStoresCount || 1)) * 100)}%
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-900 group-hover:text-blue-900 flex items-center justify-between">
                <span>ตรวจและอนุมัติแบบ</span>
                <span className="text-[10px] text-blue-800 font-bold underline underline-offset-1 group-hover:inline hidden">
                  เปิดคลังไฟล์ →
                </span>
              </p>
              <p className="text-[10px] text-blue-800 font-medium mt-0.5">
                Drawing Review & Documents
              </p>
            </div>

            <div className="pt-1.5 sm:pt-2 border-t border-blue-200/60 flex items-baseline justify-between">
              <span className="text-lg sm:text-xl font-black font-mono text-blue-700">
                {activeDocuments.length}
              </span>
              <span className="text-[10px] sm:text-[11px] text-blue-900 font-bold">ไฟล์งาน ({drawingStores.length} ร้าน)</span>
            </div>

            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-blue-100">
              <span className="px-1 py-0.2 rounded bg-emerald-100/90 text-emerald-800 text-[9px] font-bold font-mono">
                ✓ {docApprovedCount}
              </span>
              <span className="px-1 py-0.2 rounded bg-amber-100/90 text-amber-900 text-[9px] font-bold font-mono">
                ⏳ {docPendingCount}
              </span>
              {docRejectedCount > 0 && (
                <span className="px-1 py-0.2 rounded bg-rose-100/90 text-rose-800 text-[9px] font-bold font-mono">
                  ✕ {docRejectedCount}
                </span>
              )}
            </div>
          </div>

          {/* 5. Delayed Card (Spans 2 columns on mobile for visual balance) */}
          <div 
            id="status-card-delayed"
            className={`p-3 sm:p-3.5 rounded-xl border transition-all flex flex-col justify-between space-y-2 shadow-xs group col-span-2 sm:col-span-1 xl:col-span-1 ${
              delayedStores.length > 0 
                ? 'border-rose-200/90 bg-rose-50/50 hover:bg-rose-50/80' 
                : 'border-slate-200/80 bg-slate-50/50 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shadow-xs ${
                delayedStores.length > 0 
                  ? 'bg-rose-100 border-rose-200 text-rose-700' 
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}>
                <AlertTriangle className="w-4 h-4" />
              </div>
              <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[11px] ${
                delayedStores.length > 0 
                  ? 'bg-rose-100 text-rose-800' 
                  : 'bg-slate-200/70 text-slate-600'
              }`}>
                {Math.round((delayedStores.length / (totalStoresCount || 1)) * 100)}%
              </span>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-800 flex items-center space-x-1">
                <span>ล่าช้ากว่าแผน</span>
              </p>
              <p className={`text-[10px] font-medium mt-0.5 ${
                delayedStores.length > 0 ? 'text-rose-700' : 'text-slate-500'
              }`}>
                Delayed / On Alert
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200/60 flex items-baseline justify-between">
              <span className={`text-xl font-black font-mono ${
                delayedStores.length > 0 ? 'text-rose-600' : 'text-slate-700'
              }`}>
                {delayedStores.length}
              </span>
              <span className="text-[11px] text-slate-500">ร้านค้า</span>
            </div>

            <p className="text-[10px] text-slate-500 leading-tight">
              {delayedStores.length > 0 
                ? 'ต้องเร่งรัด/ติดตามปัญหาหน้างานพิเศษ' 
                : 'ไม่มีร้านค้าล่าช้า ดำเนินการตามแผน'}
            </p>
          </div>

        </div>

        {/* Branch-by-Branch Status & Progress Matrix Summary (สรุปสถานะงานให้ตรงกับความก้าวหน้าของงานแต่ละสาขา) */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900 flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-blue-900" />
                <span>สรุปสถานะและความก้าวหน้างานแยกตามสาขา (Branch Progress & Status Matrix)</span>
              </h4>
              <p className="text-[11px] text-slate-500">
                สรุปความคืบหน้า % เฉลี่ยและจำนวนร้านค้าจำแนกตามสถานะจริงของทุกสาขา
              </p>
            </div>
            <div className="text-xs text-slate-500 font-medium">
              แสดงผล 6 สาขาหลัก CPN
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-slate-800">สาขา</span>
                      <span className="text-[10px] font-medium text-slate-400">Branch</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-slate-800">ความก้าวหน้า</span>
                      <span className="text-[10px] font-medium text-slate-400">% Avg / Remaining</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-slate-800">จำนวนร้าน</span>
                      <span className="text-[10px] font-medium text-slate-400">Total Stores</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-emerald-700">เปิดแล้ว</span>
                      <span className="text-[10px] font-semibold text-emerald-600/80">Opened</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-teal-700">พร้อมเปิด</span>
                      <span className="text-[10px] font-semibold text-teal-600/80">Ready</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-amber-700">ดำเนินการ</span>
                      <span className="text-[10px] font-semibold text-amber-600/80">In Progress</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-blue-700">ตรวจแบบ</span>
                      <span className="text-[10px] font-semibold text-blue-600/80">Drawing Review</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-rose-700">ล่าช้า</span>
                      <span className="text-[10px] font-semibold text-rose-600/80">Delayed</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-slate-800">ประเมินสถานะ</span>
                      <span className="text-[10px] font-medium text-slate-400">Evaluation</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center whitespace-nowrap align-top">
                    <div className="flex flex-col items-center">
                      <span className="font-extrabold text-slate-800">การจัดการ</span>
                      <span className="text-[10px] font-medium text-slate-400">Action</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {branches.map((b) => {
                  const bStores = stores.filter((s) => s.branchId === b.id);
                  const avg = getBranchAverageProgress(b.id);
                  const remaining = Math.max(0, 100 - avg);
                  const bOpened = bStores.filter((s) => s.status === 'opened').length;
                  const bReady = bStores.filter((s) => s.status === 'ready_for_opening').length;
                  const bConst = bStores.filter((s) => s.status === 'under_construction').length;
                  const bDraw = bStores.filter((s) => s.status === 'drawing_review').length;
                  const bDelay = bStores.filter((s) => s.status === 'delayed').length;
                  const isSelected = filterBranch === b.id;

                  // Dynamic status evaluation
                  let evalBadge = {
                    text: 'งานตามแผน',
                    bg: 'bg-amber-50 text-amber-800 border-amber-200',
                  };
                  if (bDelay > 0) {
                    evalBadge = {
                      text: `⚠️ ต้องเร่งรัด (${bDelay} ร้านล่าช้า)`,
                      bg: 'bg-rose-50 text-rose-800 border-rose-200 font-bold',
                    };
                  } else if (avg >= 90) {
                    evalBadge = {
                      text: '🟢 พร้อมส่งมอบ >90%',
                      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold',
                    };
                  } else if (avg >= 70) {
                    evalBadge = {
                      text: '⚡ กำลังเร่งงานงวดสุดท้าย',
                      bg: 'bg-teal-50 text-teal-800 border-teal-200',
                    };
                  } else if (avg >= 40) {
                    evalBadge = {
                      text: '🟡 งานระบบ & สถาปัตย์',
                      bg: 'bg-amber-50 text-amber-800 border-amber-200',
                    };
                  } else {
                    evalBadge = {
                      text: '🔵 เริ่มงาน / ตรวจแบบ',
                      bg: 'bg-blue-50 text-blue-800 border-blue-200',
                    };
                  }

                  return (
                    <tr 
                      key={b.id} 
                      onClick={() => setFilterBranch(isSelected ? 'ALL' : b.id)}
                      className={`cursor-pointer transition-all duration-150 border-l-4 ${
                        isSelected 
                          ? 'bg-amber-100/80 hover:bg-amber-100 border-l-amber-500 font-semibold shadow-xs' 
                          : 'border-l-transparent hover:bg-amber-50/70 hover:border-l-amber-400/80'
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center space-x-2">
                          <span className={`w-2 h-2 rounded-full ${
                            isSelected ? 'bg-amber-500 ring-2 ring-amber-300' : 'bg-slate-300'
                          }`} />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                              <span className="font-mono text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 text-[10px]">
                                {b.code}
                              </span>
                              <span>{b.nameTh}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 font-normal">{b.nameEn}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="flex flex-col items-center">
                          <div className="flex items-baseline space-x-1">
                            <span className="font-mono font-black text-xs text-slate-900">
                              {avg}%
                            </span>
                            <span className="text-[10px] text-amber-800 font-medium">
                              (เหลือ {remaining}%)
                            </span>
                          </div>
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1 flex">
                            <div 
                              className={`h-full transition-all duration-500 ${
                                avg >= 80 ? 'bg-emerald-500' : avg >= 50 ? 'bg-amber-500' : 'bg-blue-500'
                              }`} 
                              style={{ width: `${avg}%` }}
                            />
                            <div 
                              className="bg-amber-200 h-full transition-all duration-500"
                              style={{ width: `${remaining}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                        {bStores.length}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-600">
                        {bOpened > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {bOpened}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-teal-600">
                        {bReady > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                            {bReady}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-amber-600">
                        {bConst > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                            {bConst}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-blue-600">
                        {bDraw > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {bDraw}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-rose-600">
                        {bDelay > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 border border-rose-300 font-black animate-pulse">
                            {bDelay}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-normal">0</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] border ${evalBadge.bg}`}>
                          {evalBadge.text}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setFilterBranch(isSelected ? 'ALL' : b.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                            isSelected
                              ? 'bg-blue-900 text-amber-300 shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                          }`}
                        >
                          {isSelected ? 'กำลังเลือก ✓' : 'กรองสาขานี้'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
