import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DrawingDocument, DocumentCategory, DocumentStatus } from '../types';
import { DocumentUploadModal } from './DocumentUploadModal';
import { DocumentPreviewModal } from './DocumentPreviewModal';
import { getGoogleAccessToken } from '../services/firebaseAuth';
import { fetchDriveFileAsBlob } from '../services/googleDriveService';
import { 
  FileText, 
  UploadCloud, 
  Search, 
  Filter, 
  Calendar, 
  Store, 
  Building2, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Tag, 
  Download, 
  Eye, 
  FileCode, 
  FileSpreadsheet, 
  Sparkles, 
  FileQuestion, 
  Layers, 
  Grid, 
  List, 
  Trash2, 
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  FolderOpen,
  Cloud
} from 'lucide-react';

export const DrawingDocumentManager: React.FC = () => {
  const { documents, branches, stores, currentUser, deleteDocument } = useApp();

  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [selectedDocForPreview, setSelectedDocForPreview] = useState<DrawingDocument | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(
    currentUser?.role === 'branch_staff' && currentUser.branchId ? currentUser.branchId : 'ALL'
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedFileTypeFilter, setSelectedFileTypeFilter] = useState<string>('ALL');
  
  // Date Filters (Search by Date / Month / Year)
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'specific_date' | 'month_year'>('all');
  const [specificDate, setSpecificDate] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(''); // e.g. "08/2026"
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  // Filtered Documents computation
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // 1. Search Query (matches fileName, storeName, unitNo, notes, or uploadedBy)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = doc.fileName.toLowerCase().includes(q);
        const matchStore = doc.storeName.toLowerCase().includes(q);
        const matchUnit = (doc.unitNo || '').toLowerCase().includes(q);
        const matchNotes = (doc.notes || '').toLowerCase().includes(q);
        const matchUploader = (doc.uploadedBy || '').toLowerCase().includes(q);
        const matchCategory = (doc.categoryLabel || doc.category).toLowerCase().includes(q);
        const matchRevision = doc.revision.toLowerCase().includes(q);

        if (!matchName && !matchStore && !matchUnit && !matchNotes && !matchUploader && !matchCategory && !matchRevision) {
          return false;
        }
      }

      // 2. Branch Filter
      if (selectedBranchFilter !== 'ALL' && doc.branchId !== selectedBranchFilter) {
        return false;
      }

      // 3. Category Filter
      if (selectedCategoryFilter !== 'ALL' && doc.category !== selectedCategoryFilter) {
        return false;
      }

      // 4. Status Filter
      if (selectedStatusFilter !== 'ALL' && doc.status !== selectedStatusFilter) {
        return false;
      }

      // 5. File Type Filter
      if (selectedFileTypeFilter !== 'ALL' && doc.fileType !== selectedFileTypeFilter) {
        return false;
      }

      // 6. Date / Month / Year Filter
      // doc.uploadedAt is typically "DD/MM/YYYY" or "YYYY-MM-DD"
      if (dateFilterMode === 'specific_date' && specificDate) {
        // specificDate is in "YYYY-MM-DD"
        const [sYear, sMonth, sDay] = specificDate.split('-');
        const formattedSearchDate = `${sDay}/${sMonth}/${sYear}`;
        if (!doc.uploadedAt.includes(formattedSearchDate) && doc.uploadedAt !== specificDate) {
          return false;
        }
      } else if (dateFilterMode === 'month_year') {
        if (selectedMonth) {
          // selectedMonth e.g. "08" or "08/2026"
          const monthQuery = selectedMonth.includes('/') ? selectedMonth : `/${selectedMonth}/${selectedYear}`;
          if (!doc.uploadedAt.includes(monthQuery) && !doc.uploadedAt.includes(`-${selectedMonth}-`)) {
            return false;
          }
        } else if (selectedYear) {
          if (!doc.uploadedAt.includes(selectedYear)) {
            return false;
          }
        }
      }

      return true;
    });
  }, [
    documents,
    searchQuery,
    selectedBranchFilter,
    selectedCategoryFilter,
    selectedStatusFilter,
    selectedFileTypeFilter,
    dateFilterMode,
    specificDate,
    selectedMonth,
    selectedYear,
  ]);

  // Statistics
  const stats = useMemo(() => {
    const total = documents.length;
    const approved = documents.filter(d => d.status === 'approved').length;
    const pending = documents.filter(d => d.status === 'pending_review').length;
    const revising = documents.filter(d => d.status === 'rejected_revising').length;
    const pdfCount = documents.filter(d => d.fileType === 'pdf').length;
    const dwgCount = documents.filter(d => d.fileType === 'dwg').length;
    return { total, approved, pending, revising, pdfCount, dwgCount };
  }, [documents]);

  const handleDownloadFile = async (e: React.MouseEvent, doc: DrawingDocument) => {
    e.stopPropagation();
    if (doc.fileDataUrl) {
      const link = window.document.createElement('a');
      link.href = doc.fileDataUrl;
      link.download = doc.fileName;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      return;
    }
    if (doc.driveFileId) {
      const token = getGoogleAccessToken();
      if (token) {
        try {
          const blob = await fetchDriveFileAsBlob(token, doc.driveFileId);
          const url = URL.createObjectURL(blob);
          const link = window.document.createElement('a');
          link.href = url;
          link.download = doc.fileName;
          window.document.body.appendChild(link);
          link.click();
          window.document.body.removeChild(link);
          URL.revokeObjectURL(url);
          return;
        } catch {
          // fallback to link
        }
      }
      if (doc.driveDownloadLink || doc.driveViewLink) {
        const link = window.document.createElement('a');
        link.href = doc.driveDownloadLink || doc.driveViewLink!;
        link.target = '_blank';
        link.rel = 'noreferrer';
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
      }
      return;
    }
    const blob = new Blob([
      `CENTRAL RETAIL FIT-OUT ARCHIVE\n` +
      `File: ${doc.fileName}\n` +
      `Store: ${doc.storeName} (${doc.unitNo || '-'})\n` +
      `Branch: ${doc.branchId}\n` +
      `Category: ${doc.categoryLabel || doc.category}\n` +
      `Revision: ${doc.revision}\n` +
      `Status: ${doc.status}\n` +
      `Uploaded: ${doc.uploadedAt} ${doc.uploadedTime} by ${doc.uploadedBy}\n` +
      `Notes: ${doc.notes}\n` +
      `Inspector Comments: ${doc.inspectorComments || '-'}`
    ], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement('a');
    link.href = url;
    link.download = doc.fileName.endsWith('.txt') ? doc.fileName : `${doc.fileName}.txt`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: DocumentStatus) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>อนุมัติแล้ว</span>
          </span>
        );
      case 'pending_review':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 border border-blue-300 text-[11px] font-bold">
            <Clock className="w-3 h-3 text-blue-600" />
            <span>รอตรวจแบบ</span>
          </span>
        );
      case 'rejected_revising':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-bold">
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            <span>ต้องแก้ไข</span>
          </span>
        );
      case 'acknowledged':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold">
            <Tag className="w-3 h-3 text-slate-500" />
            <span>รับทราบ</span>
          </span>
        );
    }
  };

  const getFileIcon = (fileType: string) => {
    switch (fileType) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-rose-600" />;
      case 'dwg':
        return <FileCode className="w-5 h-5 text-blue-600" />;
      case 'sheet':
        return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
      case 'doc':
        return <FileText className="w-5 h-5 text-indigo-600" />;
      case 'image':
        return <Sparkles className="w-5 h-5 text-amber-600" />;
      default:
        return <FileQuestion className="w-5 h-5 text-slate-500" />;
    }
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    if (currentUser?.role !== 'branch_staff') {
      setSelectedBranchFilter('ALL');
    }
    setSelectedCategoryFilter('ALL');
    setSelectedStatusFilter('ALL');
    setSelectedFileTypeFilter('ALL');
    setDateFilterMode('all');
    setSpecificDate('');
    setSelectedMonth('');
    setSelectedYear('2026');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 sm:p-6 border-2 border-amber-400/80 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-bold font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>CENTRAL FIT-OUT DRAWING ARCHIVE & INSPECTION</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center space-x-2">
              <span>ระบบจัดเก็บและตรวจสอบไฟล์ตรวจแบบ</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              ศูนย์รวมไฟล์ Shop Drawing, แบบระบบ MEP, รายงานผลการตรวจแบบ และใบอนุญาตเข้าพื้นที่ ค้นหาได้สะดวกรวดเร็วตามชื่อไฟล์ วันเดือนปี และชื่อร้านค้า
            </p>
          </div>

          {/* Action Button */}
          <div className="flex items-center space-x-3 shrink-0">
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:shadow-amber-400/30 transition flex items-center space-x-2"
            >
              <UploadCloud className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>อัปโหลดไฟล์ตรวจแบบ</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Mini Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-4 border-t border-slate-700/80">
          <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium">ไฟล์เอกสารทั้งหมด</p>
              <p className="text-lg sm:text-xl font-black font-mono text-white mt-0.5">{stats.total} <span className="text-xs font-normal text-slate-400">ไฟล์</span></p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
              <FolderOpen className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-slate-900/80 border border-emerald-500/40 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-emerald-400 font-medium">อนุมัติผ่านแล้ว</p>
              <p className="text-lg sm:text-xl font-black font-mono text-emerald-300 mt-0.5">{stats.approved} <span className="text-xs font-normal text-slate-400">แบบ</span></p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-slate-900/80 border border-blue-500/40 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-blue-400 font-medium">รอตรวจแบบ</p>
              <p className="text-lg sm:text-xl font-black font-mono text-blue-300 mt-0.5">{stats.pending} <span className="text-xs font-normal text-slate-400">แบบ</span></p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-slate-900/80 border border-rose-500/40 rounded-xl p-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] sm:text-xs text-rose-400 font-medium">ต้องแก้ไข (Revise)</p>
              <p className="text-lg sm:text-xl font-black font-mono text-rose-300 mt-0.5">{stats.revising} <span className="text-xs font-normal text-slate-400">แบบ</span></p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Search & Multi-Filter Control Hub */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        
        {/* Primary Row: Search Bar & View Mode Toggle */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          
          {/* Main Search Input (Matches file name & store name) */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4 text-blue-900" />
            </div>
            <input
              type="text"
              placeholder="🔍 ค้นหาชื่อไฟล์, ชื่อร้านค้า, ยูนิต, ผู้บันทึก หรือหมายเหตุ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* View Toggle */}
          <div className="flex items-center space-x-2 shrink-0 self-end md:self-auto">
            <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 flex items-center">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                  viewMode === 'grid' ? 'bg-white shadow text-blue-900' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="มุมมองแบบการ์ด (Grid View)"
              >
                <Grid className="w-4 h-4" />
                <span className="hidden sm:inline">การ์ด</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1 ${
                  viewMode === 'table' ? 'bg-white shadow text-blue-900' : 'text-slate-500 hover:text-slate-800'
                }`}
                title="มุมมองแบบตาราง (Table View)"
              >
                <List className="w-4 h-4" />
                <span className="hidden sm:inline">ตาราง</span>
              </button>
            </div>

            {(searchQuery || selectedBranchFilter !== 'ALL' || selectedCategoryFilter !== 'ALL' || selectedStatusFilter !== 'ALL' || selectedFileTypeFilter !== 'ALL' || dateFilterMode !== 'all') && (
              <button
                onClick={clearAllFilters}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold transition flex items-center space-x-1"
                title="ล้างตัวกรองทั้งหมด"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>รีเซ็ต</span>
              </button>
            )}
          </div>
        </div>

        {/* Secondary Row: Specific Filters (Branch, Category, Status, File Type, Date/Month/Year) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          
          {/* Branch Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center space-x-1">
              <Building2 className="w-3 h-3 text-blue-900" />
              <span>สาขา</span>
            </label>
            <select
              value={selectedBranchFilter}
              onChange={(e) => setSelectedBranchFilter(e.target.value)}
              disabled={currentUser?.role === 'branch_staff' && !!currentUser.branchId}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              <option value="ALL">🏢 ทุกสาขา ({branches.length} สาขา)</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>
                  [{b.code}] {b.nameTh}
                </option>
              ))}
            </select>
          </div>

          {/* Document Category Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center space-x-1">
              <Layers className="w-3 h-3 text-amber-600" />
              <span>หมวดหมู่แบบ</span>
            </label>
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              <option value="ALL">📑 ทุกหมวดหมู่แบบ</option>
              <option value="shop_drawing">แบบ Shop Drawing (สถาปัตย์)</option>
              <option value="mep_system">แบบงานระบบ MEP (ไฟฟ้า/แอร์)</option>
              <option value="inspection_report">รายงานผลการตรวจแบบ</option>
              <option value="handover_permit">ใบอนุญาตเข้าตกแต่ง (Permit)</option>
              <option value="fire_safety">ระบบป้องกันอัคคีภัย/ดับเพลิง</option>
              <option value="as_built">แบบ As-Built สรุปจบงาน</option>
              <option value="other">เอกสารอื่นๆ</option>
            </select>
          </div>

          {/* Inspection Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>สถานะการตรวจ</span>
            </label>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              <option value="ALL">🚦 ทุกสถานะ</option>
              <option value="approved">✅ อนุมัติผ่านแล้ว (Approved)</option>
              <option value="pending_review">⏳ รอตรวจแบบ (Pending)</option>
              <option value="rejected_revising">⚠️ ต้องแก้ไขแบบ (Revise)</option>
              <option value="acknowledged">📋 รับทราบ / หลักฐาน</option>
            </select>
          </div>

          {/* File Format Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center space-x-1">
              <FileText className="w-3 h-3 text-indigo-600" />
              <span>ชนิดไฟล์</span>
            </label>
            <select
              value={selectedFileTypeFilter}
              onChange={(e) => setSelectedFileTypeFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-900"
            >
              <option value="ALL">📄 ทุกชนิดไฟล์</option>
              <option value="pdf">PDF Document (.pdf)</option>
              <option value="dwg">AutoCAD Drawing (.dwg)</option>
              <option value="sheet">Excel Spreadsheet (.xlsx)</option>
              <option value="doc">Word Document (.docx)</option>
              <option value="image">รูปภาพ (.jpg, .png, .heic)</option>
            </select>
          </div>

          {/* Date Search / Filter (วัน เดือน ปี) */}
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
              <span className="flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-rose-600" />
                <span>ค้นหาวันเดือนปี</span>
              </span>
              <div className="space-x-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setDateFilterMode('all')}
                  className={`px-1 py-0.2 rounded font-medium ${dateFilterMode === 'all' ? 'bg-blue-900 text-white' : 'text-slate-400'}`}
                >
                  ทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterMode('specific_date')}
                  className={`px-1 py-0.2 rounded font-medium ${dateFilterMode === 'specific_date' ? 'bg-blue-900 text-white' : 'text-slate-400'}`}
                >
                  ระบุวัน
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilterMode('month_year')}
                  className={`px-1 py-0.2 rounded font-medium ${dateFilterMode === 'month_year' ? 'bg-blue-900 text-white' : 'text-slate-400'}`}
                >
                  เดือน/ปี
                </button>
              </div>
            </label>

            {dateFilterMode === 'specific_date' ? (
              <input
                type="date"
                value={specificDate}
                onChange={(e) => setSpecificDate(e.target.value)}
                className="w-full bg-slate-50 border border-rose-300 rounded-lg px-2 py-1 text-xs text-slate-800 font-bold focus:bg-white focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
            ) : dateFilterMode === 'month_year' ? (
              <div className="flex space-x-1">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-1/2 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1.5 text-xs font-bold text-slate-800"
                >
                  <option value="">ทุกเดือน</option>
                  <option value="01">ม.ค. (01)</option>
                  <option value="02">ก.พ. (02)</option>
                  <option value="03">มี.ค. (03)</option>
                  <option value="04">เม.ย. (04)</option>
                  <option value="05">พ.ค. (05)</option>
                  <option value="06">มิ.ย. (06)</option>
                  <option value="07">ก.ค. (07)</option>
                  <option value="08">ส.ค. (08)</option>
                  <option value="09">ก.ย. (09)</option>
                  <option value="10">ต.ค. (10)</option>
                  <option value="11">พ.ย. (11)</option>
                  <option value="12">ธ.ค. (12)</option>
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-1/2 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1.5 text-xs font-bold text-slate-800 font-mono"
                >
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2027">2027</option>
                </select>
              </div>
            ) : (
              <div className="bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 font-medium truncate">
                ทุกช่วงวันเดือนปี
              </div>
            )}
          </div>

        </div>

        {/* Results Counter Bar */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <div>
            ผลการค้นหา: พบ <span className="font-bold text-blue-900 font-mono">{filteredDocuments.length}</span> จากทั้งหมด <span className="font-mono">{documents.length}</span> รายการ
          </div>
          {filteredDocuments.length !== documents.length && (
            <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-medium text-[11px] border border-amber-200">
              กำลังแสดงข้อมูลตามเงื่อนไขที่กำหนด
            </span>
          )}
        </div>
      </div>

      {/* Main Document Content Area */}
      {filteredDocuments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
            <Search className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">ไม่พบไฟล์ตรวจแบบตามเงื่อนไขที่ระบุ</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              ลองปรับเปลี่ยนคำค้นหาชื่อไฟล์ ชื่อร้านค้า หรือรีเซ็ตตัวกรองวันเดือนปีและหมวดหมู่
            </p>
          </div>
          <div className="flex items-center justify-center space-x-3 pt-2">
            <button
              onClick={clearAllFilters}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition"
            >
              ล้างตัวกรองทั้งหมด
            </button>
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="px-4 py-2 bg-blue-900 hover:bg-blue-800 rounded-xl text-xs font-bold text-white transition flex items-center space-x-1.5"
            >
              <UploadCloud className="w-4 h-4" />
              <span>อัปโหลดไฟล์ใหม่</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        
        /* 1. GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => {
            const branchObj = branches.find(b => b.id === doc.branchId);
            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDocForPreview(doc)}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-blue-400 transition-all p-4.5 flex flex-col justify-between space-y-3 cursor-pointer group relative overflow-hidden"
              >
                {/* Accent Top Border based on category */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-900 via-indigo-600 to-amber-400" />

                {/* Card Header: Type Icon, File Name, Revision */}
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 group-hover:scale-105 transition shadow-xs">
                    {getFileIcon(doc.fileType)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {doc.revision}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {doc.driveFileId && (
                          <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                            <Cloud className="w-2.5 h-2.5" />
                            Drive
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-400">
                          {doc.fileSize}
                        </span>
                      </div>
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate mt-1 group-hover:text-blue-900 transition" title={doc.fileName}>
                      {doc.fileName}
                    </h3>
                  </div>
                </div>

                {/* Store & Branch Information */}
                <div className="bg-slate-50/80 rounded-xl p-2.5 border border-slate-100 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center space-x-1">
                      <Store className="w-3.5 h-3.5 text-blue-900" />
                      <span className="font-bold text-slate-800 truncate max-w-[150px]">{doc.storeName}</span>
                    </span>
                    {doc.unitNo && (
                      <span className="font-mono font-bold text-slate-600 text-[11px]">
                        ห้อง {doc.unitNo}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5 border-t border-slate-200/60">
                    <span className="truncate">
                      [{doc.branchId}] {branchObj?.nameTh || doc.branchId}
                    </span>
                    <span className="font-medium text-amber-800 truncate max-w-[130px]">
                      {doc.categoryLabel || doc.category}
                    </span>
                  </div>
                </div>

                {/* Notes snippet */}
                {doc.notes && (
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                    {doc.notes}
                  </p>
                )}

                {/* Card Footer: Status & Date & Actions */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {getStatusBadge(doc.status)}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {doc.uploadedAt}
                    </span>
                    <button
                      onClick={(e) => handleDownloadFile(e, doc)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                      title="ดาวน์โหลดไฟล์"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setSelectedDocForPreview(doc)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 hover:bg-blue-50 transition"
                      title="ดูรายละเอียด & ผลตรวจแบบ"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (

        /* 2. TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4">ไฟล์ / ชนิด</th>
                  <th className="py-3 px-4">ร้านค้า & ยูนิต</th>
                  <th className="py-3 px-4">สาขา</th>
                  <th className="py-3 px-4">หมวดหมู่แบบ</th>
                  <th className="py-3 px-4 text-center">Revision</th>
                  <th className="py-3 px-4">สถานะผลตรวจ</th>
                  <th className="py-3 px-4">วันที่บันทึก</th>
                  <th className="py-3 px-4 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 font-medium">
                {filteredDocuments.map((doc) => {
                  const branchObj = branches.find(b => b.id === doc.branchId);
                  return (
                    <tr 
                      key={doc.id}
                      onClick={() => setSelectedDocForPreview(doc)}
                      className="hover:bg-blue-50/50 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                            {getFileIcon(doc.fileType)}
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <p className="font-bold text-slate-900 truncate group-hover:text-blue-900">{doc.fileName}</p>
                            <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                              <span>{doc.fileSize}</span>
                              {doc.driveFileId && (
                                <span className="inline-flex items-center gap-0.5 text-emerald-700 font-sans font-bold">
                                  <Cloud className="w-2.5 h-2.5" /> Drive
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{doc.storeName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">ห้อง {doc.unitNo || '-'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[11px]">
                          [{doc.branchId}] {branchObj?.nameTh}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {doc.categoryLabel || doc.category}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-blue-900">
                        {doc.revision}
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(doc.status)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 text-[11px]">
                        <div>{doc.uploadedAt}</div>
                        <div className="text-[10px] text-slate-400">{doc.uploadedTime}</div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={(e) => handleDownloadFile(e, doc)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                            title="ดาวน์โหลดไฟล์"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setSelectedDocForPreview(doc)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 hover:bg-blue-50 transition"
                            title="ดูตัวอย่างเอกสาร"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <DocumentUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        initialBranchId={selectedBranchFilter !== 'ALL' ? selectedBranchFilter : undefined}
      />

      {/* Preview & Inspection Detail Modal */}
      <DocumentPreviewModal
        document={selectedDocForPreview}
        onClose={() => setSelectedDocForPreview(null)}
      />

    </div>
  );
};
