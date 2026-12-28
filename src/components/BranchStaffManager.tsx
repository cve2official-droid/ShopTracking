import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Branch, User, StaffDiscipline, UserRole } from '../types';
import { BranchLogo } from './BranchLogo';
import { 
  Users, 
  UserPlus, 
  Phone, 
  Mail, 
  MessageSquare, 
  Building2, 
  ShieldCheck, 
  HardHat, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Download, 
  Plus, 
  X, 
  Save, 
  KeyRound, 
  Wrench, 
  Compass, 
  Flame, 
  Briefcase, 
  Check, 
  ExternalLink,
  ChevronRight,
  Sparkles,
  Camera,
  Upload,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react';

interface BranchStaffManagerProps {
  initialBranchId?: string;
  isModal?: boolean;
  onClose?: () => void;
}

export const BranchStaffManager: React.FC<BranchStaffManagerProps> = ({
  initialBranchId,
  isModal = false,
  onClose,
}) => {
  const { 
    branches, 
    users, 
    stores, 
    currentUser, 
    addUser, 
    updateUser, 
    deleteUser 
  } = useApp();

  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(
    initialBranchId && initialBranchId !== 'ALL' ? initialBranchId : 'ALL'
  );
  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Modal / Form state for Add/Edit Staff
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Form fields
  const [formData, setFormData] = useState<{
    name: string;
    username: string;
    password?: string;
    role: UserRole;
    branchId: string;
    position: string;
    department: string;
    discipline: StaffDiscipline;
    employeeId: string;
    phone: string;
    email: string;
    lineId: string;
    avatar?: string;
    status: 'active' | 'on_leave' | 'inactive';
    notes: string;
  }>({
    name: '',
    username: '',
    password: '',
    role: 'branch_staff',
    branchId: 'CMA',
    position: '',
    department: 'Engineering & Fit-Out',
    discipline: 'mep',
    employeeId: '',
    phone: '',
    email: '',
    lineId: '',
    avatar: '',
    status: 'active',
    notes: '',
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<User | null>(null);

  const handleConfirmDeleteUser = () => {
    if (!pendingDeleteUser) return;
    const deletedName = pendingDeleteUser.name;
    deleteUser(pendingDeleteUser.id);
    setPendingDeleteUser(null);
    setFormSuccess(`ลบเจ้าหน้าที่ "${deletedName}" ออกจากระบบเรียบร้อยแล้ว`);
    setTimeout(() => setFormSuccess(null), 3500);
  };

  // Image Upload & Optimization Helper (Compresses to max 320x320 JPEG to keep data fast & light)
  const processImageFile = (file: File, callback: (dataUrl: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพ (.jpg, .png, .webp)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedUrl = canvas.toDataURL('image/jpeg', 0.85);
          callback(optimizedUrl);
        } else {
          callback(rawDataUrl);
        }
      };
      img.onerror = () => {
        callback(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Direct card upload handler
  const handleDirectAvatarUpload = (userId: string, userName: string, file: File) => {
    processImageFile(file, (optimizedUrl) => {
      updateUser(userId, { avatar: optimizedUrl });
      setFormSuccess(`อัปโหลดรูปโปรไฟล์ของ "${userName}" เรียบร้อยแล้ว`);
      setTimeout(() => setFormSuccess(null), 3500);
    });
  };

  const isAdmin = currentUser?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className={`bg-slate-900 border border-slate-800 rounded-2xl text-slate-100 shadow-2xl p-8 text-center space-y-4 ${isModal ? 'm-4' : 'my-6'}`}>
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">สิทธิ์การเข้าถึงเฉพาะผู้ดูแลระบบ (Central Admin Only)</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            เฉพาะผู้ดูแลระบบส่วนกลาง (Admin) เท่านั้นที่สามารถดู จัดการ หรือแก้ไขข้อมูลบัญชีผู้ใช้งานของแต่ละสาขาได้
          </p>
        </div>
        {isModal && onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
          >
            ปิดหน้าต่าง
          </button>
        )}
      </div>
    );
  }

  // Discipline Meta Helper
  const getDisciplineBadge = (discipline?: StaffDiscipline) => {
    switch (discipline) {
      case 'mep':
        return {
          label: 'งานระบบ MEP',
          icon: <Wrench className="w-3.5 h-3.5" />,
          color: 'bg-amber-100 text-amber-900 border-amber-300',
        };
      case 'architectural':
        return {
          label: 'สถาปัตย์ & ดีไซน์',
          icon: <Compass className="w-3.5 h-3.5" />,
          color: 'bg-purple-100 text-purple-900 border-purple-300',
        };
      case 'civil_structure':
        return {
          label: 'โยธา & โครงสร้าง',
          icon: <HardHat className="w-3.5 h-3.5" />,
          color: 'bg-blue-100 text-blue-900 border-blue-300',
        };
      case 'safety':
        return {
          label: 'ความปลอดภัย (Safety)',
          icon: <Flame className="w-3.5 h-3.5" />,
          color: 'bg-rose-100 text-rose-900 border-rose-300',
        };
      case 'tenant_coordinator':
        return {
          label: 'ประสานงานผู้เช่า (TCD)',
          icon: <Briefcase className="w-3.5 h-3.5" />,
          color: 'bg-teal-100 text-teal-900 border-teal-300',
        };
      case 'branch_manager':
        return {
          label: 'ผู้จัดการสาขา (Manager)',
          icon: <ShieldCheck className="w-3.5 h-3.5" />,
          color: 'bg-indigo-100 text-indigo-900 border-indigo-300',
        };
      default:
        return {
          label: 'ส่วนกลาง / ทั่วไป',
          icon: <Building2 className="w-3.5 h-3.5" />,
          color: 'bg-slate-100 text-slate-800 border-slate-300',
        };
    }
  };

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return users.filter((u) => {
      // Branch filter
      if (selectedBranchFilter !== 'ALL') {
        if (selectedBranchFilter === 'HQ') {
          if (u.role !== 'admin' && u.branchId) return false;
        } else if (u.branchId !== selectedBranchFilter) {
          return false;
        }
      }

      // Discipline filter
      if (selectedDisciplineFilter !== 'ALL') {
        if (u.discipline !== selectedDisciplineFilter) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const branchObj = branches.find((b) => b.id === u.branchId);
        const matchName = u.name?.toLowerCase().includes(q);
        const matchUsername = u.username?.toLowerCase().includes(q);
        const matchPos = u.position?.toLowerCase().includes(q);
        const matchPhone = u.phone?.toLowerCase().includes(q);
        const matchEmail = u.email?.toLowerCase().includes(q);
        const matchEmpId = u.employeeId?.toLowerCase().includes(q);
        const matchBranch = branchObj?.nameTh?.toLowerCase().includes(q) || u.branchId?.toLowerCase().includes(q);

        if (!matchName && !matchUsername && !matchPos && !matchPhone && !matchEmail && !matchEmpId && !matchBranch) {
          return false;
        }
      }

      return true;
    });
  }, [users, selectedBranchFilter, selectedDisciplineFilter, searchQuery, branches]);

  // Open form for Create
  const handleOpenCreateForm = (presetBranchId?: string) => {
    setEditingUserId(null);
    setFormData({
      name: '',
      username: '',
      password: '',
      role: 'branch_staff',
      branchId: presetBranchId || (selectedBranchFilter !== 'ALL' && selectedBranchFilter !== 'HQ' ? selectedBranchFilter : 'CMA'),
      position: 'วิศวกรประจำสาขา',
      department: 'Engineering & Fit-Out',
      discipline: 'mep',
      employeeId: `CPN-${Math.floor(10000 + Math.random() * 90000)}`,
      phone: '',
      email: '',
      lineId: '',
      avatar: '',
      status: 'active',
      notes: '',
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  // Open form for Edit
  const handleOpenEditForm = (user: User) => {
    setEditingUserId(user.id);
    setFormData({
      name: user.name || '',
      username: user.username || '',
      password: user.password || '',
      role: user.role || 'branch_staff',
      branchId: user.branchId || 'CMA',
      position: user.position || '',
      department: user.department || 'Engineering & Fit-Out',
      discipline: user.discipline || 'mep',
      employeeId: user.employeeId || '',
      phone: user.phone || '',
      email: user.email || '',
      lineId: user.lineId || '',
      avatar: user.avatar || '',
      status: user.status || 'active',
      notes: user.notes || '',
    });
    setFormError(null);
    setIsFormOpen(true);
  };

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('กรุณาระบุชื่อ-นามสกุลของเจ้าหน้าที่');
      return;
    }
    if (!formData.username.trim()) {
      setFormError('กรุณาระบุ Username สำหรับใช้ล็อกอิน');
      return;
    }

    if (editingUserId) {
      // Update
      updateUser(editingUserId, {
        name: formData.name.trim(),
        username: formData.username.trim().toLowerCase(),
        password: formData.password?.trim() || (formData.role === 'admin' ? 'admin1234' : '1234'),
        role: formData.role,
        branchId: formData.role === 'branch_staff' ? formData.branchId : undefined,
        position: formData.position.trim(),
        department: formData.department.trim(),
        discipline: formData.discipline,
        employeeId: formData.employeeId.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        lineId: formData.lineId.trim(),
        avatar: formData.avatar?.trim() || undefined,
        status: formData.status,
        notes: formData.notes.trim(),
      });

      setFormSuccess(`อัปเดตข้อมูลเจ้าหน้าที่ "${formData.name}" เรียบร้อยแล้ว`);
      setIsFormOpen(false);
      setTimeout(() => setFormSuccess(null), 4000);
    } else {
      // Add
      const res = addUser({
        name: formData.name.trim(),
        username: formData.username.trim().toLowerCase(),
        password: formData.password?.trim() || (formData.role === 'admin' ? 'admin1234' : '1234'),
        role: formData.role,
        branchId: formData.role === 'branch_staff' ? formData.branchId : undefined,
        position: formData.position.trim(),
        department: formData.department.trim(),
        discipline: formData.discipline,
        employeeId: formData.employeeId.trim() || `CPN-${Math.floor(10000 + Math.random() * 90000)}`,
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        lineId: formData.lineId.trim(),
        avatar: formData.avatar?.trim() || undefined,
        status: formData.status,
        notes: formData.notes.trim(),
      });

      if (res.success) {
        setFormSuccess(`เพิ่มเจ้าหน้าที่ "${formData.name}" เข้าสู่ระบบเรียบร้อย`);
        setIsFormOpen(false);
        setTimeout(() => setFormSuccess(null), 4000);
      } else {
        setFormError(res.message || 'ไม่สามารถเพิ่มเจ้าหน้าที่ได้');
      }
    }
  };

  // Copy to clipboard helper
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(`${label}: ${text}`);
    setTimeout(() => setCopiedText(null), 3000);
  };

  // Export Staff Roster to CSV
  const handleExportCSV = () => {
    const headers = [
      'รหัสพนักงาน',
      'ชื่อ-นามสกุล',
      'สาขา',
      'ชื่อสาขา',
      'ตำแหน่ง',
      'แผนก',
      'สายงานความเชี่ยวชาญ',
      'เบอร์โทรศัพท์',
      'อีเมล',
      'Line ID',
      'Username',
      'บทบาท (Role)',
      'สถานะ',
    ];

    const rows = filteredStaff.map((u) => {
      const branchObj = branches.find((b) => b.id === u.branchId);
      return [
        `"${u.employeeId || '-'}"`,
        `"${u.name || '-'}"`,
        `"${u.branchId || 'HQ'}"`,
        `"${branchObj?.nameTh || 'สำนักงานใหญ่ (Central HQ)'}"`,
        `"${u.position || '-'}"`,
        `"${u.department || '-'}"`,
        `"${getDisciplineBadge(u.discipline).label}"`,
        `"${u.phone || '-'}"`,
        `"${u.email || '-'}"`,
        `"${u.lineId || '-'}"`,
        `"${u.username || '-'}"`,
        `"${u.role === 'admin' ? 'Central Admin' : 'Branch Staff'}"`,
        `"${u.status === 'active' ? 'ปฏิบัติงานปกติ' : u.status === 'on_leave' ? 'ลาพัก' : 'พ้นสภาพ'}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `CPN_FitOut_Staff_Roster_${selectedBranchFilter}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`bg-slate-900 border border-slate-800 rounded-2xl text-slate-100 shadow-2xl ${isModal ? 'p-4 sm:p-6' : 'p-6 space-y-6'}`}>
      
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-sm">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                ระบบจัดการรายชื่อเจ้าหน้าที่ประจำสาขา
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-mono font-bold">
                {users.length} ท่าน
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              ศูนย์รวมรายชื่อวิศวกร สถาปนิก เจ้าหน้าที่ตรวจแบบ (Drawing) และทีมประสานงานผู้เช่าทั้ง 6 สาขา
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition"
            title="ดาวน์โหลดรายชื่อเจ้าหน้าที่เป็นไฟล์ CSV / Excel"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden xs:inline">Export Excel/CSV</span>
          </button>

          <button
            onClick={() => handleOpenCreateForm()}
            className="px-4 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 rounded-xl text-xs font-black flex items-center space-x-1.5 shadow-md transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>เพิ่มเจ้าหน้าที่ Staff</span>
          </button>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Success Notification Alert */}
      {formSuccess && (
        <div className="bg-emerald-900/40 border border-emerald-500/50 rounded-xl p-3 text-xs text-emerald-300 flex items-center space-x-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{formSuccess}</span>
        </div>
      )}

      {copiedText && (
        <div className="bg-blue-900/50 border border-blue-400/50 rounded-xl p-2.5 text-xs text-blue-300 flex items-center space-x-2 animate-fade-in">
          <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>คัดลอก {copiedText} เรียบร้อยแล้ว</span>
        </div>
      )}

      {/* Filter Tabs & Search Controls */}
      <div className="space-y-3.5 pt-2">
        {/* Branch Filter Selector Cards with Logos & User Count */}
        <div>
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-bold text-slate-400 flex items-center space-x-1.5">
              <Building2 className="w-3.5 h-3.5 text-amber-400" />
              <span>เลือกกลุ่มสาขาเพื่อดูรายชื่อเจ้าหน้าที่:</span>
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              รวมทั้งหมด {users.length} ท่าน
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {/* ALL Branches Option */}
            <button
              type="button"
              onClick={() => setSelectedBranchFilter('ALL')}
              className={`p-2 rounded-xl text-left transition flex flex-col justify-between border relative overflow-hidden group ${
                selectedBranchFilter === 'ALL'
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 border-amber-300 shadow-md ring-2 ring-amber-400/50'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border-slate-700/80 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                  selectedBranchFilter === 'ALL'
                    ? 'bg-slate-950 text-amber-300'
                    : 'bg-slate-700 text-amber-400'
                }`}>
                  <Building2 className="w-4 h-4" />
                </div>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                  selectedBranchFilter === 'ALL'
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-900/90 text-amber-300 border border-slate-700'
                }`}>
                  {users.length}
                </span>
              </div>
              <div>
                <span className="text-xs font-black block leading-tight">ทุกสาขา</span>
                <span className={`text-[10px] font-medium leading-none block truncate mt-0.5 ${
                  selectedBranchFilter === 'ALL' ? 'text-slate-900 font-bold' : 'text-slate-400'
                }`}>
                  ภาพรวมทั้งหมด
                </span>
              </div>
            </button>

            {/* Individual Branch Cards */}
            {branches.map((b) => {
              const count = users.filter((u) => u.branchId === b.id).length;
              const isSelected = selectedBranchFilter === b.id;

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBranchFilter(b.id)}
                  className={`p-2 rounded-xl text-left transition flex flex-col justify-between border relative overflow-hidden group ${
                    isSelected
                      ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 border-amber-300 shadow-md ring-2 ring-amber-400/50'
                      : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border-slate-700/80 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <BranchLogo branchCode={b.code} size="xs" variant="badge" />
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                      isSelected
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-900/90 text-amber-300 border border-slate-700'
                    }`}>
                      {count}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-1">
                      <span className="text-xs font-black font-mono leading-tight">{b.code}</span>
                      <span className="text-[9px] opacity-70">•</span>
                      <span className="text-[10px] font-bold truncate leading-tight">{b.nameTh}</span>
                    </div>
                    <span className={`text-[9.5px] font-medium leading-none block truncate mt-0.5 ${
                      isSelected ? 'text-slate-900 font-bold' : 'text-slate-400'
                    }`}>
                      {count} ท่าน
                    </span>
                  </div>
                </button>
              );
            })}

            {/* HQ / Admin Option */}
            <button
              type="button"
              onClick={() => setSelectedBranchFilter('HQ')}
              className={`p-2 rounded-xl text-left transition flex flex-col justify-between border relative overflow-hidden group ${
                selectedBranchFilter === 'HQ'
                  ? 'bg-gradient-to-b from-amber-400 to-yellow-500 text-slate-950 border-amber-300 shadow-md ring-2 ring-amber-400/50'
                  : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border-slate-700/80 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                  selectedBranchFilter === 'HQ'
                    ? 'bg-slate-950 text-amber-300'
                    : 'bg-slate-700 text-amber-400'
                }`}>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                  selectedBranchFilter === 'HQ'
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-900/90 text-amber-300 border border-slate-700'
                }`}>
                  {users.filter((u) => u.role === 'admin').length}
                </span>
              </div>
              <div>
                <span className="text-xs font-black block leading-tight">HQ / Admin</span>
                <span className={`text-[10px] font-medium leading-none block truncate mt-0.5 ${
                  selectedBranchFilter === 'HQ' ? 'text-slate-900 font-bold' : 'text-slate-400'
                }`}>
                  ส่วนกลาง
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Search & Discipline Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search Box */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อเจ้าหน้าที่, ตำแหน่ง, รหัสพนักงาน, เบอร์โทร, Line ID..."
              className="w-full bg-slate-800/90 border border-slate-700/90 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Discipline Selector */}
          <div className="md:col-span-4 flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedDisciplineFilter}
              onChange={(e) => setSelectedDisciplineFilter(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700/90 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
            >
              <option value="ALL">สายงานทั้งหมด (All Disciplines)</option>
              <option value="mep">🔧 งานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)</option>
              <option value="architectural">📐 สถาปัตย์ ตกแต่ง & ดีไซน์</option>
              <option value="civil_structure">🏗️ โครงสร้าง & โยธา</option>
              <option value="safety">🧯 ความปลอดภัย & ดับเพลิง (Safety)</option>
              <option value="tenant_coordinator">🤝 ประสานงานผู้เช่า (TCD)</option>
              <option value="branch_manager">⭐ ผู้จัดการสาขา / บริหาร</option>
            </select>
          </div>

          {/* View Toggle */}
          <div className="md:col-span-2 flex justify-end items-center space-x-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
            <button
              onClick={() => setViewMode('cards')}
              className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold text-center transition ${
                viewMode === 'cards' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              การ์ด
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold text-center transition ${
                viewMode === 'table' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ตาราง
            </button>
          </div>
        </div>
      </div>

      {/* Staff Count Bar */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-1">
        <span>
          แสดงผล <strong className="text-amber-400 font-mono">{filteredStaff.length}</strong> จาก {users.length} รายการ
        </span>
        {selectedBranchFilter !== 'ALL' && (
          <button
            onClick={() => {
              setSelectedBranchFilter('ALL');
              setSelectedDisciplineFilter('ALL');
              setSearchQuery('');
            }}
            className="text-[11px] text-amber-400 hover:underline"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        )}
      </div>

      {/* Staff Listing - Cards View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {filteredStaff.length === 0 ? (
            <div className="col-span-full bg-slate-800/50 border border-slate-700/60 rounded-2xl p-10 text-center text-slate-400">
              <Users className="w-10 h-10 opacity-30 mx-auto mb-2 text-amber-400" />
              <p className="font-bold text-slate-300 text-sm">ไม่พบรายชื่อเจ้าหน้าที่ตามเงื่อนไขที่เลือก</p>
              <p className="text-xs text-slate-500 mt-1">ลองเปลี่ยนคำค้นหา หรือกดปุ่ม "เพิ่มเจ้าหน้าที่ Staff" เพื่อสร้างรายการใหม่</p>
              <button
                onClick={() => handleOpenCreateForm()}
                className="mt-4 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs inline-flex items-center space-x-1.5 shadow"
              >
                <UserPlus className="w-4 h-4" />
                <span>เพิ่มเจ้าหน้าที่ท่านนี้</span>
              </button>
            </div>
          ) : (
            filteredStaff.map((staff) => {
              const branchObj = branches.find((b) => b.id === staff.branchId);
              const badge = getDisciplineBadge(staff.discipline);
              const assignedStores = staff.branchId
                ? stores.filter((s) => s.branchId === staff.branchId)
                : [];

              return (
                <div
                  key={staff.id}
                  className="bg-white hover:bg-amber-50/35 border border-amber-300/80 hover:border-amber-500 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md flex flex-col justify-between space-y-4 transition-all group text-slate-900"
                >
                  {/* Card Top: Avatar, Name, Branch Tag */}
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="relative group/avatar">
                          {staff.avatar ? (
                            <img
                              src={staff.avatar}
                              alt={staff.name}
                              className="w-13 h-13 rounded-2xl object-cover border-2 border-amber-300 shadow-sm transition group-hover/avatar:border-amber-500"
                            />
                          ) : (
                            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 border-2 border-amber-300 flex items-center justify-center font-black text-amber-700 text-lg shadow-sm transition group-hover/avatar:border-amber-500">
                              {staff.name.slice(0, 1)}
                            </div>
                          )}

                          {/* Quick Upload Hover Overlay */}
                          <label
                            className="absolute inset-0 bg-slate-900/60 rounded-2xl opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 text-amber-300 text-[9px] font-bold"
                            title="คลิกเพื่ออัปโหลด/เปลี่ยนรูปโปรไฟล์"
                          >
                            <Camera className="w-4 h-4 mb-0.5 text-amber-400" />
                            <span>เปลี่ยนรูป</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleDirectAvatarUpload(staff.id, staff.name, file);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>

                          {/* Mobile/Quick Camera Action Badge */}
                          <label
                            className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-white border border-amber-400 text-amber-700 flex items-center justify-center cursor-pointer hover:bg-amber-400 hover:text-slate-950 transition shadow-sm z-10"
                            title="อัปโหลดรูปโปรไฟล์"
                          >
                            <Camera className="w-2.5 h-2.5" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleDirectAvatarUpload(staff.id, staff.name, file);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>

                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white z-10 ${
                              staff.status === 'on_leave'
                                ? 'bg-amber-500'
                                : staff.status === 'inactive'
                                ? 'bg-rose-500'
                                : 'bg-emerald-500'
                            }`}
                            title={
                              staff.status === 'on_leave'
                                ? 'ลาพักงาน'
                                : staff.status === 'inactive'
                                ? 'พ้นสภาพ'
                                : 'กำลังปฏิบัติหน้าที่ (Active)'
                            }
                          />
                        </div>

                        <div>
                          <div className="flex items-center space-x-1.5">
                            <h3 className="font-black text-sm text-slate-900 group-hover:text-amber-800 transition">
                              {staff.name}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-600 font-medium">
                            {staff.position || 'เจ้าหน้าที่ประจำสาขา'}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {staff.employeeId || staff.username}
                          </p>
                        </div>
                      </div>

                      {/* Branch Badge */}
                      <div className="shrink-0 text-right">
                        {branchObj ? (
                          <span className={`px-2 py-1 rounded-xl text-[11px] font-black font-mono shadow-xs ${branchObj.headerBgClass}`}>
                            {branchObj.code}
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-xl text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-300">
                            HQ Admin
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Discipline & Department Tag */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border flex items-center space-x-1 ${badge.color}`}>
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>
                      {staff.department && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-amber-50/70 text-amber-900 border border-amber-200">
                          {staff.department}
                        </span>
                      )}
                    </div>

                    {/* Contact Info Items */}
                    <div className="mt-3.5 space-y-1.5 text-xs bg-amber-50/45 p-3 rounded-xl border border-amber-200/80">
                      {staff.phone ? (
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="flex items-center space-x-1.5 text-slate-500">
                            <Phone className="w-3.5 h-3.5 text-amber-600" />
                            <span>โทร:</span>
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-bold text-slate-900">
                              {staff.phone}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(staff.phone || '', 'เบอร์โทร')}
                              className="p-1 hover:text-amber-800 text-amber-600 transition cursor-pointer"
                              title="คัดลอกเบอร์โทร"
                            >
                              <Sparkles className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400 italic">ไม่ได้ระบุเบอร์โทรศัพท์</div>
                      )}

                      {staff.email ? (
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="flex items-center space-x-1.5 text-slate-500">
                            <Mail className="w-3.5 h-3.5 text-amber-600" />
                            <span>อีเมล:</span>
                          </span>
                          <a
                            href={`mailto:${staff.email}`}
                            className="text-sky-700 hover:underline truncate max-w-[180px]"
                            title={staff.email}
                          >
                            {staff.email}
                          </a>
                        </div>
                      ) : null}

                      {staff.lineId ? (
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="flex items-center space-x-1.5 text-slate-500">
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Line:</span>
                          </span>
                          <span className="font-mono font-bold text-emerald-700">{staff.lineId}</span>
                        </div>
                      ) : null}

                      <div className="pt-1.5 border-t border-amber-200/70 flex items-center justify-between text-[11px] text-slate-600">
                        <span>รับผิดชอบสาขา:</span>
                        <span className="font-bold text-amber-800">
                          {branchObj?.nameTh || 'ทุกสาขาส่วนกลาง'} ({assignedStores.length} ร้าน)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom: Action Buttons */}
                  <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <span className="text-[10px] text-slate-500 font-mono">
                        User: <strong className="text-slate-900">{staff.username}</strong>
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditForm(staff)}
                        className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg border border-amber-300 transition cursor-pointer"
                        title="แก้ไขข้อมูลเจ้าหน้าที่"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {staff.id !== currentUser?.id && (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteUser(staff)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 transition cursor-pointer"
                          title="ลบเจ้าหน้าที่"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Staff Listing - Table View */}
      {viewMode === 'table' && (
        <div className="overflow-x-auto border border-slate-800 rounded-2xl shadow-inner">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-800/90 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-700">
                <th className="p-3">รหัสพนักงาน</th>
                <th className="p-3">ชื่อ-นามสกุล</th>
                <th className="p-3">สาขาที่สังกัด</th>
                <th className="p-3">ตำแหน่ง & สายงาน</th>
                <th className="p-3">เบอร์โทรศัพท์</th>
                <th className="p-3">อีเมล & Line</th>
                <th className="p-3">สถานะ</th>
                <th className="p-3 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredStaff.map((staff) => {
                const branchObj = branches.find((b) => b.id === staff.branchId);
                const badge = getDisciplineBadge(staff.discipline);

                return (
                  <tr key={staff.id} className="hover:bg-slate-800/60 transition">
                    <td className="p-3 font-mono font-bold text-amber-400">
                      {staff.employeeId || '-'}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center space-x-2.5">
                        <div className="relative group/tblavatar shrink-0">
                          {staff.avatar ? (
                            <img
                              src={staff.avatar}
                              alt={staff.name}
                              className="w-8 h-8 rounded-xl object-cover border border-slate-700 shadow-2xs"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-amber-400 text-xs">
                              {staff.name.slice(0, 1)}
                            </div>
                          )}
                          <label
                            className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover/tblavatar:opacity-100 flex items-center justify-center cursor-pointer transition text-amber-400"
                            title="เปลี่ยนรูปโปรไฟล์"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleDirectAvatarUpload(staff.id, staff.name, file);
                                  e.target.value = '';
                                }
                              }}
                            />
                          </label>
                        </div>
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-white">{staff.name}</span>
                            {staff.role === 'admin' && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                                Admin
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">User: {staff.username}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      {branchObj ? (
                        <span className="font-bold text-slate-200">
                          {branchObj.code} - {branchObj.nameTh}
                        </span>
                      ) : (
                        <span className="text-purple-300 font-bold">สำนักงานใหญ่ (HQ)</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-200">{staff.position || '-'}</div>
                      <div className="mt-0.5">
                        <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold border inline-flex items-center space-x-1 ${badge.color}`}>
                          <span>{badge.label}</span>
                        </span>
                      </div>
                    </td>
                    <td className="p-3 font-mono">
                      {staff.phone ? (
                        <a href={`tel:${staff.phone.replace(/[^0-9]/g, '')}`} className="text-emerald-400 font-bold hover:underline">
                          {staff.phone}
                        </a>
                      ) : (
                        <span className="text-slate-500">-</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="text-sky-300 text-[11px] truncate max-w-[150px]">{staff.email || '-'}</div>
                      {staff.lineId && (
                        <div className="text-green-400 text-[10px] font-mono">Line: {staff.lineId}</div>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          staff.status === 'on_leave'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : staff.status === 'inactive'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        {staff.status === 'on_leave' ? 'ลาพัก' : staff.status === 'inactive' ? 'พ้นสภาพ' : 'ปฏิบัติงาน'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => handleOpenEditForm(staff)}
                          className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg transition"
                          title="แก้ไข"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {staff.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteUser(staff)}
                            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition cursor-pointer"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Staff Modal Dialog */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border-2 border-amber-400/80 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl text-white my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold">
                  {editingUserId ? <Edit3 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">
                    {editingUserId ? 'แก้ไขข้อมูลเจ้าหน้าที่ Staff' : 'เพิ่มรายชื่อเจ้าหน้าที่ Staff ประจำสาขา'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    ข้อมูลนี้จะบันทึกลงในระบบและใช้สำหรับการตรวจแบบ (Drawing) และประสานงานหน้างาน
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-900/50 border border-rose-500/50 p-3 rounded-xl text-xs text-rose-200 flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              
              {/* Profile Photo Uploader Section */}
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <div className="relative group shrink-0">
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt="Profile preview"
                      className="w-18 h-18 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
                    />
                  ) : (
                    <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 border-2 border-dashed border-slate-600 flex flex-col items-center justify-center text-amber-400">
                      {formData.name ? (
                        <span className="text-2xl font-black">{formData.name.slice(0, 1)}</span>
                      ) : (
                        <Camera className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                  )}

                  {formData.avatar && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, avatar: '' })}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow transition"
                      title="ลบรูปโปรไฟล์"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white text-xs flex items-center justify-center sm:justify-start space-x-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                        <span>รูปประจำตัวโปรไฟล์ (Profile Avatar)</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        อัปโหลดรูปภาพเจ้าหน้าที่สำหรับแสดงในหน้าทำเนียบสาขา และรายงานตรวจแบบ
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <label className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs flex items-center space-x-1.5 cursor-pointer shadow-xs transition active:scale-95">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{formData.avatar ? 'เปลี่ยนรูปภาพใหม่' : 'อัปโหลดรูปภาพ'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            processImageFile(file, (dataUrl) => {
                              setFormData((prev) => ({ ...prev, avatar: dataUrl }));
                            });
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>

                    {formData.avatar && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, avatar: '' })}
                        className="px-3 py-1.5 bg-slate-700/80 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-600 hover:border-rose-500/40 rounded-xl text-xs transition"
                      >
                        ลบรูปภาพ
                      </button>
                    )}

                    <span className="text-[10.5px] text-slate-400">
                      รองรับ .JPG, .PNG, .WEBP (บีบอัดอัตโนมัติ)
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                
                {/* 1. Full Name */}
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-bold mb-1">
                    ชื่อ-นามสกุล เจ้าหน้าที่ *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="เช่น สมชาย ประเสริฐกิจ หรือ วรรณา ทิพย์มงคล"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-medium focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 2. Employee ID */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    รหัสพนักงาน (Employee ID)
                  </label>
                  <input
                    type="text"
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    placeholder="เช่น CMA-ENG-01 หรือ CPN-88210"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 3. Branch Assignment */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    สังกัดสาขา (Branch) *
                  </label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    disabled={formData.role === 'admin'}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.code} - {b.nameTh}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. Position */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    ตำแหน่งงาน (Position) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="เช่น หัวหน้าทีมวิศวกรประจำสาขา, สถาปนิกตรวจแบบ"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 5. Discipline */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    สายงานความเชี่ยวชาญ (Discipline) *
                  </label>
                  <select
                    value={formData.discipline}
                    onChange={(e) => setFormData({ ...formData, discipline: e.target.value as StaffDiscipline })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  >
                    <option value="mep">🔧 งานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)</option>
                    <option value="architectural">📐 สถาปัตย์ ตกแต่ง & ดีไซน์</option>
                    <option value="civil_structure">🏗️ งานโยธา & โครงสร้าง</option>
                    <option value="safety">🧯 ความปลอดภัย & ป้องกันอัคคีภัย (Safety)</option>
                    <option value="tenant_coordinator">🤝 ประสานงานผู้เช่า (Tenant Coordinator)</option>
                    <option value="branch_manager">⭐ ผู้จัดการสาขา / บริหาร</option>
                  </select>
                </div>

                {/* 6. Phone Number */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    เบอร์โทรศัพท์ติดต่อ (Phone)
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="081-456-7890"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 7. Email */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    อีเมล (Email)
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="somchai.p@centralretail.co.th"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 8. Line ID */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    Line ID
                  </label>
                  <input
                    type="text"
                    value={formData.lineId}
                    onChange={(e) => setFormData({ ...formData, lineId: e.target.value })}
                    placeholder="somchai_cma"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                {/* 9. Status */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    สถานะการปฏิบัติงาน (Status)
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  >
                    <option value="active">🟢 กำลังปฏิบัติหน้าที่ปกติ (Active)</option>
                    <option value="on_leave">🟡 ลาพักงาน / ศึกษาดูงาน (On Leave)</option>
                    <option value="inactive">🔴 พ้นสภาพ / โอนย้าย (Inactive)</option>
                  </select>
                </div>

                {/* 10. Login Credentials Section */}
                <div className="sm:col-span-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center space-x-1.5 text-amber-400 font-bold mb-2">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>ข้อมูลสำหรับเข้าสู่ระบบ (Login Account)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Username *</label>
                      <input
                        type="text"
                        required
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        placeholder="cma_staff2"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Password</label>
                      <input
                        type="text"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={formData.role === 'admin' ? 'admin1234' : '1234'}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">สิทธิ์การใช้งาน (Role)</label>
                      <select
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      >
                        <option value="branch_staff">เจ้าหน้าที่สาขา (Branch Staff)</option>
                        <option value="admin">ผู้ดูแลระบบส่วนกลาง (Central Admin)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black rounded-xl shadow-md hover:from-amber-300 hover:to-yellow-400 flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingUserId ? 'บันทึกการแก้ไข' : 'บันทึกเพิ่มเจ้าหน้าที่'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal (replaces native confirm() blocked in iframe) */}
      {pendingDeleteUser && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border-2 border-amber-300 rounded-2xl max-w-sm w-full p-5 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-slate-900">ยืนยันการลบผู้ใช้งาน</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  คุณต้องการลบเจ้าหน้าที่ <strong className="text-slate-900">“{pendingDeleteUser.name}”</strong> ({pendingDeleteUser.username}) ออกจากระบบหรือไม่?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-100">
              <button
                type="button"
                onClick={() => setPendingDeleteUser(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ยืนยันลบผู้ใช้</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
