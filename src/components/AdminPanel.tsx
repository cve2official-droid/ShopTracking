import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Branch, User, UserRole } from '../types';
import { BranchStaffManager } from './BranchStaffManager';
import { GoogleSheetsSyncModal } from './GoogleSheetsSyncModal';
import { 
  ShieldCheck, 
  Building2, 
  Plus, 
  Edit3, 
  RotateCcw, 
  Users, 
  Store, 
  Settings, 
  Save, 
  CheckCircle2,
  Lock,
  UserPlus,
  Trash2,
  KeyRound,
  Info,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Key,
  X,
  FileSpreadsheet,
  ExternalLink,
  UploadCloud,
  DownloadCloud,
  RefreshCw
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const { 
    currentUser,
    branches, 
    stores, 
    users, 
    documents,
    syncConfig,
    connectGoogleSheets,
    disconnectGoogleSheets,
    syncWithGoogleSheets,
    toggleAutoSync,
    addUser,
    updateUser,
    deleteUser,
    updateBranchMetrics, 
    addBranch, 
    updateBranch, 
    resetToInitialData 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'branches' | 'users' | 'system'>('branches');
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  
  // New Branch State
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newNameTh, setNewNameTh] = useState('');
  const [newNameEn, setNewNameEn] = useState('');

  // New User State
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('branch_staff');
  const [newBranchId, setNewBranchId] = useState<string>('CMA');
  const [newPassword, setNewPassword] = useState('');
  const [userActionMsg, setUserActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<{ id: string; username: string; name: string } | null>(null);

  // Password Policy Editing States (Admin only)
  const [isEditingAdminPass, setIsEditingAdminPass] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('admin1234');
  const [showAdminPassText, setShowAdminPassText] = useState(false);

  const [isEditingStaffPass, setIsEditingStaffPass] = useState(false);
  const [staffPassInput, setStaffPassInput] = useState('1234');
  const [showStaffPassText, setShowStaffPassText] = useState(false);

  // Per-user inline password editing in table
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userPassInput, setUserPassInput] = useState('');
  const [showUserPassText, setShowUserPassText] = useState(false);

  // Editing Metrics Branch State
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);

  // Check if current user has admin rights
  const isAdmin = currentUser?.role === 'admin';

  // Get effective admin default password from first admin user or default
  const currentAdminPass = users.find((u) => u.role === 'admin')?.password || 'admin1234';
  // Get common staff default password from first staff user or default
  const currentStaffPass = users.find((u) => u.role === 'branch_staff')?.password || '1234';

  const handleAddBranchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newNameTh.trim()) return;

    addBranch({
      id: newCode.toUpperCase(),
      code: newCode.toUpperCase(),
      nameTh: newNameTh,
      nameEn: newNameEn || newCode.toUpperCase(),
      headerBgClass: 'bg-indigo-400 text-white',
      headerColor: '#6366f1',
    });

    setNewCode('');
    setNewNameTh('');
    setNewNameEn('');
    setShowAddBranch(false);
  };

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newName.trim()) {
      setUserActionMsg({ type: 'error', text: 'กรุณากรอก Username และชื่อ-นามสกุล' });
      return;
    }

    const defaultPass = newRole === 'admin' ? currentAdminPass : currentStaffPass;
    const res = addUser({
      username: newUsername.trim().toLowerCase(),
      name: newName.trim(),
      role: newRole,
      branchId: newRole === 'branch_staff' ? newBranchId : undefined,
      password: newPassword.trim() || defaultPass,
    });

    if (res.success) {
      setUserActionMsg({ type: 'success', text: `เพิ่มผู้ใช้ ${newUsername} เรียบร้อยแล้ว (รหัสผ่าน: ${newPassword.trim() || defaultPass})` });
      setNewUsername('');
      setNewName('');
      setNewPassword('');
      setShowAddUser(false);
      setTimeout(() => setUserActionMsg(null), 5000);
    } else {
      setUserActionMsg({ type: 'error', text: res.message || 'ไม่สามารถเพิ่มผู้ใช้ได้' });
    }
  };

  // 1. Admin Bulk/Policy Password Update
  const handleSaveAdminPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setUserActionMsg({ type: 'error', text: 'เฉพาะ Admin เท่านั้นที่สามารถเปลี่ยนรหัสผ่านได้' });
      return;
    }
    const newPass = adminPassInput.trim();
    if (!newPass) {
      setUserActionMsg({ type: 'error', text: 'กรุณาระบุรหัสผ่านใหม่อย่างน้อย 1 ตัวอักษร' });
      return;
    }

    const adminUsers = users.filter((u) => u.role === 'admin');
    adminUsers.forEach((admin) => {
      updateUser(admin.id, { password: newPass });
    });

    setIsEditingAdminPass(false);
    setUserActionMsg({
      type: 'success',
      text: `เปลี่ยนรหัสผ่านผู้ดูแลระบบ (Admin) เป็น "${newPass}" สำเร็จ (อัปเดต ${adminUsers.length} บัญชี)`,
    });
    setTimeout(() => setUserActionMsg(null), 5000);
  };

  // 2. Staff Bulk/Policy Password Update
  const handleSaveStaffPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setUserActionMsg({ type: 'error', text: 'เฉพาะ Admin เท่านั้นที่สามารถเปลี่ยนรหัสผ่านได้' });
      return;
    }
    const newPass = staffPassInput.trim();
    if (!newPass) {
      setUserActionMsg({ type: 'error', text: 'กรุณาระบุรหัสผ่านใหม่อย่างน้อย 1 ตัวอักษร' });
      return;
    }

    const staffUsers = users.filter((u) => u.role === 'branch_staff');
    staffUsers.forEach((st) => {
      updateUser(st.id, { password: newPass });
    });

    setIsEditingStaffPass(false);
    setUserActionMsg({
      type: 'success',
      text: `เปลี่ยนรหัสผ่านเจ้าหน้าที่สาขา (Staff) เป็น "${newPass}" สำเร็จ (อัปเดต ${staffUsers.length} บัญชี)`,
    });
    setTimeout(() => setUserActionMsg(null), 5000);
  };

  // 3. Individual User Password Update
  const handleSaveSingleUserPassword = (userId: string) => {
    if (!isAdmin) {
      setUserActionMsg({ type: 'error', text: 'เฉพาะ Admin เท่านั้นที่สามารถเปลี่ยนรหัสผ่านได้' });
      return;
    }
    const newPass = userPassInput.trim();
    if (!newPass) {
      setUserActionMsg({ type: 'error', text: 'กรุณากรอกรหัสผ่านใหม่' });
      return;
    }

    const targetUser = users.find((u) => u.id === userId);
    updateUser(userId, { password: newPass });
    setEditingUserId(null);
    setUserPassInput('');
    setUserActionMsg({
      type: 'success',
      text: `เปลี่ยนรหัสผ่านของ "${targetUser?.name || targetUser?.username}" เป็น "${newPass}" เรียบร้อยแล้ว`,
    });
    setTimeout(() => setUserActionMsg(null), 4000);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                ระบบจัดการส่วนกลาง (Central Admin Portal)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                จัดการข้อมูลสาขา ตัวเลข Drawing/ตรวจแบบ/นัดหมาย และจัดการบัญชีผู้ใช้งาน
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                if (confirm('คุณต้องการรีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นตามตารางเดิมหรือไม่?')) {
                  resetToInitialData();
                }
              }}
              className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>รีเซ็ตข้อมูลเริ่มต้น (Reset Data)</span>
            </button>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex space-x-2 mt-6 pt-4 border-t border-slate-800 text-xs font-medium">
          <button
            onClick={() => setActiveTab('branches')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 ${
              activeTab === 'branches'
                ? 'bg-amber-500 text-slate-950 font-bold shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>จัดการรายชื่อสาขา & ตัวเลขสรุป</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 ${
              activeTab === 'users'
                ? 'bg-amber-500 text-slate-950 font-bold shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>ผู้ใช้งานตามสาขา ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('system')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 ${
              activeTab === 'system'
                ? 'bg-amber-500 text-slate-950 font-bold shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>การตั้งค่าระบบ</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Branches & Metrics Management */}
      {activeTab === 'branches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">รายการสาขาทั้งหมด ({branches.length} สาขา)</h3>
            <button
              onClick={() => setShowAddBranch(!showAddBranch)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow transition"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มสาขาใหม่</span>
            </button>
          </div>

          {showAddBranch && (
            <form onSubmit={handleAddBranchSubmit} className="bg-slate-900 border border-blue-500/40 p-4 rounded-2xl space-y-3 animate-fade-in text-xs">
              <p className="font-bold text-blue-400">กรอกข้อมูลสาขาใหม่</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">รหัสสาขา (Code e.g. BKK) *</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="BKK"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono uppercase focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">ชื่อสาขาภาษาไทย *</label>
                  <input
                    type="text"
                    required
                    value={newNameTh}
                    onChange={(e) => setNewNameTh(e.target.value)}
                    placeholder="เซ็นทรัลเวิลด์"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">ชื่อสาขาภาษาอังกฤษ</label>
                  <input
                    type="text"
                    value={newNameEn}
                    onChange={(e) => setNewNameEn(e.target.value)}
                    placeholder="Central World"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 shadow"
                >
                  บันทึกเพิ่มสาขา
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((branch) => {
              const branchStoresCount = stores.filter((s) => s.branchId === branch.id).length;

              return (
                <div
                  key={branch.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 text-white hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow ${branch.headerBgClass}`}>
                        {branch.code}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-white">{branch.nameTh}</h4>
                        <p className="text-[11px] text-slate-400">{branch.nameEn}</p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setEditingBranchId(editingBranchId === branch.id ? null : branch.id)
                      }
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
                      title="แก้ไขตัวเลขอัตโนมัติ"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Branch Upper Metrics Display */}
                  <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 text-xs space-y-2">
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Drawing:</span>
                      <span className="font-bold text-amber-400">{branch.metrics.drawingCount} งาน</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span>งานตรวจแบบ:</span>
                      <span className="font-bold text-indigo-400">{branch.metrics.drawingReviewCount} งาน</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span>นัดหมาย:</span>
                      <span className="font-bold text-emerald-400">{branch.metrics.appointmentCount} งาน</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-200 font-bold pt-1 border-t border-slate-700">
                      <span>ร้านค้าตกแต่งทั้งหมด:</span>
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded-lg border border-blue-500/30">
                        {branchStoresCount} ร้าน
                      </span>
                    </div>
                  </div>

                  {/* Editing Panel */}
                  {editingBranchId === branch.id && (
                    <div className="p-3 bg-blue-950/40 border border-blue-500/40 rounded-xl space-y-2 text-xs animate-fade-in">
                      <p className="font-bold text-blue-300">ปรับแก้ข้อมูลตัวเลข {branch.code}</p>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-400">Drawing</label>
                          <input
                            type="number"
                            value={branch.metrics.drawingCount}
                            onChange={(e) =>
                              updateBranchMetrics(branch.id, {
                                drawingCount: parseInt(e.target.value) || 0,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-center text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">ตรวจแบบ</label>
                          <input
                            type="number"
                            value={branch.metrics.drawingReviewCount}
                            onChange={(e) =>
                              updateBranchMetrics(branch.id, {
                                drawingReviewCount: parseInt(e.target.value) || 0,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-center text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">นัดหมาย</label>
                          <input
                            type="number"
                            value={branch.metrics.appointmentCount}
                            onChange={(e) =>
                              updateBranchMetrics(branch.id, {
                                appointmentCount: parseInt(e.target.value) || 0,
                              })
                            }
                            className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-center text-white"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => setEditingBranchId(null)}
                        className="w-full py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded"
                      >
                        เสร็จสิ้น
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Users Management & Add User System */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-white">
            <div>
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">ระบบจัดการและเพิ่มผู้ใช้งาน (User & Role Management)</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Admin สามารถเพิ่มบัญชีผู้ใช้ใหม่ กำหนดสิทธิ์สาขา และตั้งรหัสผ่านสำหรับเจ้าหน้าที่ได้ทันที
              </p>
            </div>

            <button
              onClick={() => setShowAddUser(!showAddUser)}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 rounded-xl text-xs font-black flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 transition self-start sm:self-auto shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>{showAddUser ? 'ปิดแบบฟอร์ม' : 'เพิ่มผู้ใช้งานใหม่ (+ Add User)'}</span>
            </button>
          </div>

          {userActionMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center space-x-2 animate-fade-in ${
                userActionMsg.type === 'success'
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/20 border border-rose-500/40 text-rose-200'
              }`}
            >
              {userActionMsg.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{userActionMsg.text}</span>
            </div>
          )}

          {/* Password Policy & Rules Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Admin Password Card */}
            <div className="bg-slate-900/90 border border-amber-400/30 rounded-2xl p-4 text-xs space-y-2.5 transition shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-amber-400 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>รหัสผ่านสำหรับ Admin (Central Admin):</span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingAdminPass(!isEditingAdminPass);
                      setAdminPassInput(currentAdminPass);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition ${
                      isEditingAdminPass
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                    title="แก้ไขรหัสผ่านสำหรับ Admin"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>{isEditingAdminPass ? 'ปิดแก้ไข' : 'แก้ไขรหัสผ่าน'}</span>
                  </button>
                )}
              </div>

              <p className="text-slate-300 text-[11px]">
                สิทธิ์จัดการได้ทุกสาขา เพิ่ม/ลบผู้ใช้ แก้ไขข้อมูลภาพรวม • รหัสผ่านปัจจุบัน: <code className="font-mono font-bold text-amber-300 bg-slate-950 px-1.5 py-0.5 rounded border border-amber-400/40">{currentAdminPass}</code>
              </p>

              {/* Admin Password Editor Form */}
              {isEditingAdminPass && (
                <form
                  onSubmit={handleSaveAdminPassword}
                  className="p-3 bg-slate-950/80 border border-amber-400/40 rounded-xl space-y-2.5 animate-fade-in text-xs mt-2"
                >
                  <div className="flex items-center justify-between text-amber-300 font-bold text-[11px]">
                    <span className="flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>กำหนดรหัสผ่าน Admin ใหม่</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      (มีผลกับผู้ใช้ Admin ทุกคน)
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type={showAdminPassText ? 'text' : 'password'}
                      required
                      value={adminPassInput}
                      onChange={(e) => setAdminPassInput(e.target.value)}
                      placeholder="ระบุรหัสผ่าน Admin ใหม่"
                      className="w-full bg-slate-900 border border-amber-400/50 rounded-xl pl-3 pr-9 py-1.5 text-white font-mono text-xs focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassText(!showAdminPassText)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
                      title={showAdminPassText ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {showAdminPassText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex justify-end items-center space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingAdminPass(false)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black rounded-lg text-xs shadow flex items-center space-x-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>บันทึกรหัสผ่าน</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* 2. Staff Password Card */}
            <div className="bg-slate-900/90 border border-blue-400/30 rounded-2xl p-4 text-xs space-y-2.5 transition shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-blue-400 font-bold">
                  <Store className="w-4 h-4" />
                  <span>รหัสผ่านสำหรับ User ทั่วไป / Branch Staff:</span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingStaffPass(!isEditingStaffPass);
                      setStaffPassInput(currentStaffPass);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center space-x-1 transition ${
                      isEditingStaffPass
                        ? 'bg-blue-400 text-slate-950 shadow'
                        : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}
                    title="แก้ไขรหัสผ่านสำหรับ Branch Staff"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>{isEditingStaffPass ? 'ปิดแก้ไข' : 'แก้ไขรหัสผ่าน'}</span>
                  </button>
                )}
              </div>

              <p className="text-slate-300 text-[11px]">
                สิทธิ์ป้อน % งานและตรวจเช็กร้านค้าในสาขาที่สังกัด • รหัสผ่านปัจจุบัน: <code className="font-mono font-bold text-blue-300 bg-slate-950 px-1.5 py-0.5 rounded border border-blue-400/40">{currentStaffPass}</code>
              </p>

              {/* Staff Password Editor Form */}
              {isEditingStaffPass && (
                <form
                  onSubmit={handleSaveStaffPassword}
                  className="p-3 bg-slate-950/80 border border-blue-400/40 rounded-xl space-y-2.5 animate-fade-in text-xs mt-2"
                >
                  <div className="flex items-center justify-between text-blue-300 font-bold text-[11px]">
                    <span className="flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>กำหนดรหัสผ่าน Branch Staff ใหม่</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      (มีผลกับเจ้าหน้าที่สาขาทุกคน)
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type={showStaffPassText ? 'text' : 'password'}
                      required
                      value={staffPassInput}
                      onChange={(e) => setStaffPassInput(e.target.value)}
                      placeholder="ระบุรหัสผ่าน Staff ใหม่"
                      className="w-full bg-slate-900 border border-blue-400/50 rounded-xl pl-3 pr-9 py-1.5 text-white font-mono text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffPassText(!showStaffPassText)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
                      title={showStaffPassText ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {showStaffPassText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex justify-end items-center space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingStaffPass(false)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-bold rounded-lg text-xs shadow flex items-center space-x-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>บันทึกรหัสผ่าน</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Add User Form */}
          {showAddUser && (
            <form onSubmit={handleAddUserSubmit} className="bg-slate-900 border-2 border-amber-400/60 p-5 rounded-2xl space-y-4 animate-fade-in text-xs shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                  <UserPlus className="w-4 h-4" />
                  <span>กรอกข้อมูลเพื่อสร้างผู้ใช้งานใหม่</span>
                </div>
                <span className="text-[11px] text-slate-400">ระบบจะสร้างและบันทึกลงในระบบทันที</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    ชื่อผู้ใช้ (Username) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="เช่น cma_staff2 หรือ engineer1"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">ใช้สำหรับกรอกตอน Login</span>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    ชื่อ-นามสกุล / ตำแหน่ง *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="เช่น ธนกร วิศวกรไฟฟ้าสาขา CMA"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    บทบาทการใช้งาน (Role) *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  >
                    <option value="branch_staff">เจ้าหน้าที่สาขา (Branch Staff)</option>
                    <option value="admin">ผู้ดูแลระบบ (Central Admin)</option>
                  </select>
                </div>

                {newRole === 'branch_staff' && (
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      สาขาที่สังกัด *
                    </label>
                    <select
                      value={newBranchId}
                      onChange={(e) => setNewBranchId(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-semibold focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.nameTh}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-slate-300 font-bold mb-1">
                    กำหนดรหัสผ่าน (Password)
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={newRole === 'admin' ? 'admin1234 (ค่าเริ่มต้น)' : '1234 (ค่าเริ่มต้น)'}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">
                    หากเว้นว่างจะใช้: {newRole === 'admin' ? 'admin1234' : '1234'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black rounded-xl shadow hover:from-amber-300 hover:to-yellow-400"
                >
                  บันทึกสร้างผู้ใช้งาน
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-white space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white">รายชื่อผู้ใช้งานทั้งหมด ({users.length} บัญชี)</h4>
              <span className="text-[11px] text-slate-400 font-medium">บันทึกอัตโนมัติในฐานข้อมูล</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-800/80 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-700">
                    <th className="p-3">Username</th>
                    <th className="p-3">ชื่อ-นามสกุล</th>
                    <th className="p-3">บทบาท</th>
                    <th className="p-3">สาขา</th>
                    <th className="p-3">รหัสผ่าน</th>
                    <th className="p-3 text-right">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {users.map((u) => {
                    const userPass = u.password || (u.role === 'admin' ? currentAdminPass : currentStaffPass);
                    const isEditingThisUser = editingUserId === u.id;

                    return (
                      <tr key={u.id} className="hover:bg-slate-800/50 transition">
                        <td className="p-3 font-mono text-amber-400 font-bold">
                          {u.username}
                        </td>
                        <td className="p-3 font-semibold">{u.name}</td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              u.role === 'admin'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            }`}
                          >
                            {u.role === 'admin' ? 'Central Admin' : 'Branch Staff'}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-white">
                          {u.branchId ? `สาขา ${u.branchId}` : 'ทุกสาขา (HQ)'}
                        </td>
                        <td className="p-3 font-mono">
                          {isEditingThisUser ? (
                            <div className="flex items-center space-x-1.5 animate-fade-in">
                              <div className="relative">
                                <input
                                  type={showUserPassText ? 'text' : 'password'}
                                  value={userPassInput}
                                  onChange={(e) => setUserPassInput(e.target.value)}
                                  placeholder="รหัสผ่านใหม่"
                                  className="w-28 bg-slate-950 border border-amber-400 rounded-lg px-2 py-0.5 text-xs text-white focus:outline-none"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveSingleUserPassword(u.id);
                                    if (e.key === 'Escape') setEditingUserId(null);
                                  }}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSaveSingleUserPassword(u.id)}
                                className="p-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold transition shadow-xs"
                                title="บันทึกรหัสผ่าน"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUserId(null)}
                                className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                                title="ยกเลิก"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1.5">
                              <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-700 text-slate-300 text-[11px]">
                                {userPass}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingUserId(u.id);
                                    setUserPassInput(userPass);
                                  }}
                                  className="p-1 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded transition"
                                  title="แก้ไขรหัสผ่านผู้ใช้นี้"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            {isAdmin && (
                              <button
                                onClick={() => {
                                  setEditingUserId(u.id);
                                  setUserPassInput(userPass);
                                }}
                                className="p-1.5 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 rounded-lg transition"
                                title="เปลี่ยนรหัสผ่าน"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {u.id !== 'usr-admin' ? (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteUser({ id: u.id, username: u.username, name: u.name })}
                                className="p-1.5 hover:bg-rose-500/20 text-rose-400 rounded-lg transition cursor-pointer"
                                title="ลบผู้ใช้"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-500">บัญชีหลัก</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: System Settings & Google Sheets Cloud DB */}
      {activeTab === 'system' && (
        <div className="space-y-6 animate-fade-in">
          {/* Section 1: Google Sheets Central Database */}
          <div className="bg-slate-900 border-2 border-emerald-500/70 rounded-2xl p-6 shadow-xl text-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400 shadow-inner">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-bold text-white">Google Sheets Cloud Database</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                      syncConfig.isConnected 
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' 
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}>
                      {syncConfig.isConnected ? 'ONLINE 🟢' : 'OFFLINE 🔴'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    ฐานข้อมูลออนไลน์เชื่อมต่อ Google Sheets สำหรับผู้ใช้, ร้านค้า, สาขา และเอกสารตรวจแบบ
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowSyncModal(true)}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs flex items-center space-x-2 shadow-md transition"
                >
                  <Settings className="w-4 h-4" />
                  <span>จัดการการเชื่อมต่อ Google Sheets</span>
                </button>
                {syncConfig.spreadsheetUrl && (
                  <a
                    href={syncConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-xl border border-slate-700 transition"
                    title="เปิด Spreadsheet ในแท็บใหม่"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            {/* Sync feedback */}
            {syncFeedback && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center space-x-2 animate-fade-in ${
                syncFeedback.type === 'success' ? 'bg-emerald-950/80 text-emerald-200 border border-emerald-600/60' : 'bg-rose-950/80 text-rose-200 border border-rose-600/60'
              }`}>
                {syncFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Info className="w-4 h-4 text-rose-400" />}
                <span>{syncFeedback.text}</span>
              </div>
            )}

            {/* Stats Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">ผู้ใช้ & รหัสผ่าน</span>
                <span className="text-lg font-black text-amber-400 font-mono">{users.length} บัญชี</span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">ร้านค้าที่ติดตาม</span>
                <span className="text-lg font-black text-sky-400 font-mono">{stores.length} ร้าน</span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">สาขา CPN</span>
                <span className="text-lg font-black text-emerald-400 font-mono">{branches.length} สาขา</span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">เอกสารตรวจแบบ</span>
                <span className="text-lg font-black text-purple-400 font-mono">{documents.length} รายการ</span>
              </div>
            </div>

            {/* Manual Sync Bar */}
            {syncConfig.isConnected && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <div className="text-xs text-slate-300">
                  <span className="text-slate-400">ซิงค์ล่าสุด: </span>
                  <span className="font-bold text-emerald-400">{syncConfig.lastSyncedAt ? `${syncConfig.lastSyncedAt} น.` : 'เรียบร้อยแล้ว'}</span>
                  {syncConfig.autoSync && <span className="ml-2 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Auto-Sync เปิดอยู่</span>}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={async () => {
                      setIsSyncing(true);
                      setSyncFeedback(null);
                      const res = await syncWithGoogleSheets('push');
                      setSyncFeedback({ type: res.success ? 'success' : 'error', text: res.message });
                      setIsSyncing(false);
                    }}
                    disabled={isSyncing}
                    className="px-3 py-1.5 bg-emerald-900/60 hover:bg-emerald-800/80 text-emerald-200 border border-emerald-600/50 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-50"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Push ข้อมูลขึ้น Sheet</span>
                  </button>

                  <button
                    onClick={async () => {
                      setIsSyncing(true);
                      setSyncFeedback(null);
                      const res = await syncWithGoogleSheets('pull');
                      setSyncFeedback({ type: res.success ? 'success' : 'error', text: res.message });
                      setIsSyncing(false);
                    }}
                    disabled={isSyncing}
                    className="px-3 py-1.5 bg-teal-900/60 hover:bg-teal-800/80 text-teal-200 border border-teal-600/50 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-50"
                  >
                    <DownloadCloud className="w-3.5 h-3.5 text-teal-400" />
                    <span>Pull ข้อมูลจาก Sheet</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Local Persistence & Reset */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-white space-y-4">
            <h3 className="text-base font-bold text-white">การสำรองข้อมูลในเครื่อง (Local Backup)</h3>
            <p className="text-xs text-slate-400">
              แอปพลิเคชันรองรับการทำงานแบบ Offline-first ผ่าน LocalStorage ควบคู่กับ Google Sheets
            </p>

            <div className="p-4 bg-slate-800/60 border border-slate-700 rounded-xl space-y-3 text-xs">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                <span>ฐานข้อมูลบันทึกสำเร็จอัตโนมัติ (LocalStorage Persistence Active)</span>
              </div>
              <p className="text-slate-300">
                ทุกการปรับเปลี่ยนเปอร์เซ็นต์งานไฟฟ้า งานแอร์ งานสถาปัตยกรรม หรือการลบเพิ่มร้านค้าจะถูกบันทึกแบบถาวรในเบราว์เซอร์
              </p>

              <button
                onClick={resetToInitialData}
                className="mt-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow transition inline-flex items-center space-x-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>ล้างข้อมูลและคืนค่าตามตารางสรุปเดิม</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Sheets Sync Modal */}
      <GoogleSheetsSyncModal
        isOpen={showSyncModal}
        onClose={() => setShowSyncModal(false)}
      />

      {/* In-App Delete User Confirmation Modal */}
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
                  คุณต้องการลบผู้ใช้งาน <strong className="text-slate-900">“{pendingDeleteUser.name}”</strong> ({pendingDeleteUser.username}) ออกจากระบบหรือไม่?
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
                onClick={() => {
                  const deletedUsername = pendingDeleteUser.username;
                  deleteUser(pendingDeleteUser.id);
                  setPendingDeleteUser(null);
                  setUserActionMsg({ type: 'success', text: `ลบผู้ใช้งาน "${deletedUsername}" เรียบร้อยแล้ว` });
                  setTimeout(() => setUserActionMsg(null), 3500);
                }}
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
