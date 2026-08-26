import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StoreFitting, WorkProgress } from '../types';
import { BranchLogo } from './BranchLogo';
import { BranchProfileHeader } from './BranchProfileHeader';
import { BranchStaffManager } from './BranchStaffManager';
import { 
  Building2, 
  Store, 
  Plus, 
  Edit3, 
  Trash2, 
  Calendar, 
  Phone, 
  User as UserIcon, 
  CheckSquare, 
  Square, 
  Save, 
  ChevronRight,
  Zap,
  Wind,
  Droplet,
  Settings2,
  Building,
  CheckCircle,
  Clock,
  SlidersHorizontal,
  Users,
  UserPlus,
  Mail,
  MessageSquare,
  Wrench,
  Compass,
  HardHat,
  Flame,
  Briefcase,
  ShieldCheck,
  Camera,
  DoorOpen
} from 'lucide-react';

interface BranchViewProps {
  onOpenAddStore?: (branchId: string) => void;
  onOpenEditStore?: (store: StoreFitting) => void;
}

export const BranchView: React.FC<BranchViewProps> = ({
  onOpenAddStore,
  onOpenEditStore,
}) => {
  const { 
    branches, 
    stores, 
    users,
    currentUser, 
    selectedBranchId, 
    setSelectedBranchId, 
    setActiveView,
    updateStoreProgress, 
    deleteStore,
    updateStore,
    updateUser
  } = useApp();

  const handleUploadStaffAvatar = (userId: string, file: File) => {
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
          updateUser(userId, { avatar: optimizedUrl });
        } else {
          updateUser(userId, { avatar: rawDataUrl });
        }
      };
      img.onerror = () => {
        updateUser(userId, { avatar: rawDataUrl });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // If user is branch staff, default to their branch
  const effectiveBranchId = 
    currentUser?.role === 'branch_staff' && currentUser?.branchId
      ? currentUser.branchId
      : selectedBranchId === 'ALL'
      ? branches[0]?.id || 'CMA'
      : selectedBranchId;

  const currentBranch = branches.find((b) => b.id === effectiveBranchId) || branches[0];
  const branchStores = stores.filter((s) => s.branchId === effectiveBranchId);
  const branchStaff = users.filter((u) => u.branchId === effectiveBranchId);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);

  // Quick progress edit inline state
  const [editingProgressStoreId, setEditingProgressStoreId] = useState<string | null>(null);
  const [tempProgress, setTempProgress] = useState<WorkProgress>({
    electrical: 0,
    hvac: 0,
    sanitary: 0,
    overallSystems: 0,
    architectural: 0,
  });

  const handleStartEditProgress = (store: StoreFitting) => {
    setEditingProgressStoreId(store.id);
    setTempProgress({ ...store.progress });
  };

  const handleSaveProgress = (storeId: string) => {
    updateStoreProgress(storeId, tempProgress);
    setEditingProgressStoreId(null);
  };

  const handleToggleMilestone = (store: StoreFitting, milestoneId: string) => {
    const updatedMilestones = store.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    updateStore(store.id, { milestones: updatedMilestones });
  };

  const canEdit =
    currentUser?.role === 'admin' ||
    (currentUser?.role === 'branch_staff' && currentUser?.branchId === effectiveBranchId);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Branch Header Banner with Profile & Pie Chart */}
      <BranchProfileHeader
        branch={currentBranch}
        stores={branchStores}
        onAddStore={canEdit && onOpenAddStore ? () => onOpenAddStore(effectiveBranchId) : undefined}
        reporterName={currentUser?.name}
      />

      {/* Quick Action Navigation Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 px-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <label className="text-slate-400 font-semibold">เลือกสาขา:</label>
          <select
            value={effectiveBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            disabled={currentUser?.role === 'branch_staff'}
            className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500 font-semibold"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} - {b.nameTh}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsStaffModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-xl text-xs border border-amber-400/40 shadow-xs transition"
          >
            <Users className="w-3.5 h-3.5" />
            <span>จัดการ Staff สาขา {currentBranch.code} ({branchStaff.length})</span>
          </button>

          <button
            onClick={() => setActiveView('progress_input')}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs shadow transition"
          >
            <SlidersHorizontal className="w-4 h-4 text-slate-950" />
            <span>ป้อน % ความก้าวหน้า (Progress Input)</span>
          </button>
        </div>
      </div>

      {/* Branch Staff Roster Card - Only visible and manageable by Admin */}
      {currentUser?.role === 'admin' && (
        <>
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 text-xs text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 font-bold">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-sm text-slate-100">
                      ทีมวิศวกรและเจ้าหน้าที่ประจำสาขา {currentBranch.nameTh} ({currentBranch.code})
                    </h3>
                    <span className="px-2 py-0.2 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-mono font-bold">
                      {branchStaff.length} ท่าน
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    ผู้รับผิดชอบงานระบบ MEP ตรวจแบบ สถาปัตย์ ความปลอดภัย และประสานงานผู้เช่า
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsStaffModalOpen(true)}
                className="px-3 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-sm transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ จัดการ/เพิ่ม Staff</span>
              </button>
            </div>

            {branchStaff.length === 0 ? (
              <div className="py-6 text-center text-slate-500">
                <Users className="w-8 h-8 opacity-30 mx-auto mb-1.5 text-amber-400" />
                <p className="text-xs">ยังไม่มีข้อมูลเจ้าหน้าที่ที่ผูกกับสาขานี้</p>
                <button
                  onClick={() => setIsStaffModalOpen(true)}
                  className="mt-2 text-xs text-amber-400 font-bold hover:underline"
                >
                  + คลิกเพิ่มรายชื่อเจ้าหน้าที่คนแรกของสาขา {currentBranch.code}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-3">
                {branchStaff.map((staff) => (
                  <div
                    key={staff.id}
                    className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-400/50 rounded-xl p-3 flex items-start justify-between gap-2.5 transition"
                  >
                    <div className="flex items-start space-x-2.5 min-w-0">
                      <div className="relative group/staffavatar shrink-0">
                        {staff.avatar ? (
                          <img
                            src={staff.avatar}
                            alt={staff.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-600 shrink-0 shadow-xs"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-slate-700 border border-slate-600 flex items-center justify-center font-black text-amber-400 shrink-0 shadow-xs">
                            {staff.name.slice(0, 1)}
                          </div>
                        )}

                        {/* Interactive Upload Overlay */}
                        <label
                          className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover/staffavatar:opacity-100 flex flex-col items-center justify-center cursor-pointer transition text-amber-400 text-[8px] font-bold z-10"
                          title="คลิกเพื่ออัปโหลดรูปโปรไฟล์"
                        >
                          <Camera className="w-3.5 h-3.5 text-amber-400" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleUploadStaffAvatar(staff.id, file);
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                      </div>

                      <div className="min-w-0">
                        <div className="font-bold text-white text-xs truncate">{staff.name}</div>
                        <div className="text-[11px] text-slate-300 font-medium truncate">
                          {staff.position || 'เจ้าหน้าที่ประจำสาขา'}
                        </div>
                        {staff.employeeId && (
                          <div className="text-[10px] text-slate-500 font-mono">{staff.employeeId}</div>
                        )}

                        {staff.phone && (
                          <div className="mt-1 flex items-center space-x-1 text-[11px]">
                            <Phone className="w-3 h-3 text-emerald-400" />
                            <a href={`tel:${staff.phone.replace(/[^0-9]/g, '')}`} className="font-mono text-emerald-400 font-bold hover:underline">
                              {staff.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 font-mono">
                        {staff.discipline?.toUpperCase() || 'GENERAL'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Staff Manager Modal Overlay */}
          {isStaffModalOpen && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in overflow-y-auto">
              <div className="max-w-5xl w-full my-8">
                <BranchStaffManager
                  initialBranchId={effectiveBranchId}
                  isModal={true}
                  onClose={() => setIsStaffModalOpen(false)}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Store List */}
      <div className="space-y-4">
        {branchStores.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
            <Store className="w-12 h-12 opacity-30 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-200">ยังไม่มีข้อมูลร้านค้าในสาขา {currentBranch.code}</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              กดปุ่มเพิ่มร้านค้าใหม่เพื่อเริ่มติดตามความคืบหน้างามระบบและอาคาร
            </p>
            {canEdit && (
              <button
                onClick={() => onOpenAddStore(effectiveBranchId)}
                className="mt-4 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-semibold inline-flex items-center space-x-1.5 shadow transition"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มร้านค้าตกแต่งแรก</span>
              </button>
            )}
          </div>
        ) : (
          branchStores.map((store) => {
            const isEditingThisProgress = editingProgressStoreId === store.id;
            const avgProgress = Math.round(
              (store.progress.electrical +
                store.progress.hvac +
                store.progress.sanitary +
                store.progress.overallSystems +
                store.progress.architectural) /
                5
            );

            return (
              <div
                key={store.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 text-white hover:border-slate-700 transition"
              >
                {/* Store Top Title & Info Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                        {store.unitNo || 'ไม่ระบุห้อง'}
                      </span>
                      <h3 className="text-base font-bold text-white">{store.storeName}</h3>
                      {store.isPartitionOpened ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1">
                          <DoorOpen className="w-3 h-3 text-emerald-400" />
                          <span>เปิด Partition แล้ว</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                          กั้น Partition
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      โซน: {store.zone || '-'} | หมวดหมู่: {store.category || '-'}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Quick Partition Button */}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextState = !store.isPartitionOpened;
                          const now = new Date().toLocaleString('th-TH', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          }) + ' น.';
                          updateStore(store.id, {
                            isPartitionOpened: nextState,
                            partitionOpenedAt: nextState ? now : undefined,
                            partitionOpenedBy: nextState ? (currentUser?.name || 'เจ้าหน้าที่ OP') : undefined,
                          });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 border shadow-2xs ${
                          store.isPartitionOpened
                            ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300 border-slate-700'
                        }`}
                        title={store.isPartitionOpened ? 'คลิกเพื่อสลับสถานะ Partition' : 'คลิกเมื่อร้านค้าเปิด Partition เรียบร้อย'}
                      >
                        <DoorOpen className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{store.isPartitionOpened ? 'เปิด Partition แล้ว' : 'เปิด Partition'}</span>
                      </button>
                    )}

                    <div className="text-right mr-2">
                      <p className="text-[10px] text-slate-400">Grand Opening</p>
                      <p className="text-xs font-bold text-rose-400">{store.grandOpeningDate}</p>
                    </div>

                    {canEdit && (
                      <>
                        <button
                          onClick={() => onOpenEditStore(store)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
                          title="แก้ไขข้อมูลร้าน"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => {
                            if (confirm(`คุณต้องการลบข้อมูลร้านค้า ${store.storeName} หรือไม่?`)) {
                              deleteStore(store.id);
                            }
                          }}
                          className="p-1.5 bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 rounded-lg border border-slate-700 transition"
                          title="ลบร้านค้า"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress Sliders / Viewer Grid */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                      <Settings2 className="w-4 h-4 text-sky-400" />
                      <span>ความก้าวหน้าแต่ละงานระบบ (% Progress)</span>
                    </h4>

                    {canEdit && (
                      !isEditingThisProgress ? (
                        <button
                          onClick={() => handleStartEditProgress(store)}
                          className="text-xs text-sky-400 hover:text-sky-300 font-semibold flex items-center space-x-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>ปรับแก้เปอร์เซ็นต์</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => handleSaveProgress(store.id)}
                          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold rounded-lg flex items-center space-x-1 shadow transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>บันทึก %</span>
                        </button>
                      )
                    )}
                  </div>

                  {isEditingThisProgress ? (
                    /* Inline Interactive Slider Inputs */
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 bg-slate-800/80 p-4 rounded-xl border border-sky-500/30">
                      <div>
                        <div className="flex justify-between text-xs font-medium text-emerald-400 mb-1">
                          <span>ไฟฟ้า</span>
                          <span>{tempProgress.electrical}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={tempProgress.electrical}
                          onChange={(e) =>
                            setTempProgress({ ...tempProgress, electrical: parseInt(e.target.value) })
                          }
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-medium text-cyan-400 mb-1">
                          <span>แอร์</span>
                          <span>{tempProgress.hvac}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={tempProgress.hvac}
                          onChange={(e) =>
                            setTempProgress({ ...tempProgress, hvac: parseInt(e.target.value) })
                          }
                          className="w-full accent-cyan-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-medium text-blue-400 mb-1">
                          <span>สุขาภิบาล</span>
                          <span>{tempProgress.sanitary}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={tempProgress.sanitary}
                          onChange={(e) =>
                            setTempProgress({ ...tempProgress, sanitary: parseInt(e.target.value) })
                          }
                          className="w-full accent-blue-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-medium text-amber-400 mb-1">
                          <span>งานระบบ</span>
                          <span>{tempProgress.overallSystems}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={tempProgress.overallSystems}
                          onChange={(e) =>
                            setTempProgress({ ...tempProgress, overallSystems: parseInt(e.target.value) })
                          }
                          className="w-full accent-amber-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-medium text-pink-400 mb-1">
                          <span>งานอาคาร</span>
                          <span>{tempProgress.architectural}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={tempProgress.architectural}
                          onChange={(e) =>
                            setTempProgress({ ...tempProgress, architectural: parseInt(e.target.value) })
                          }
                          className="w-full accent-pink-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Read-Only Grid View */
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                        <p className="text-[11px] font-medium text-slate-400">งานระบบไฟฟ้า</p>
                        <p className="text-lg font-bold text-emerald-400 mt-0.5">{store.progress.electrical}%</p>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${store.progress.electrical}%` }} />
                        </div>
                      </div>

                      <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                        <p className="text-[11px] font-medium text-slate-400">งานปรับอากาศ</p>
                        <p className="text-lg font-bold text-cyan-400 mt-0.5">{store.progress.hvac}%</p>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${store.progress.hvac}%` }} />
                        </div>
                      </div>

                      <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                        <p className="text-[11px] font-medium text-slate-400">สุขาภิบาล</p>
                        <p className="text-lg font-bold text-blue-400 mt-0.5">{store.progress.sanitary}%</p>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div className="bg-blue-400 h-full rounded-full" style={{ width: `${store.progress.sanitary}%` }} />
                        </div>
                      </div>

                      <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
                        <p className="text-[11px] font-medium text-slate-400">งานระบบรวม</p>
                        <p className="text-lg font-bold text-amber-400 mt-0.5">{store.progress.overallSystems}%</p>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div className="bg-amber-400 h-full rounded-full" style={{ width: `${store.progress.overallSystems}%` }} />
                        </div>
                      </div>

                      <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 col-span-2 sm:col-span-1">
                        <p className="text-[11px] font-medium text-slate-400">งานอาคาร/โครงสร้าง</p>
                        <p className="text-lg font-bold text-pink-400 mt-0.5">{store.progress.architectural}%</p>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div className="bg-pink-400 h-full rounded-full" style={{ width: `${store.progress.architectural}%` }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Additional Details & Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
                  {/* Contractor & Phone */}
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/40 space-y-1">
                    <p className="font-semibold text-slate-300 flex items-center space-x-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-sky-400" />
                      <span>ผู้รับเหมา / ผู้ติดต่อ:</span>
                    </p>
                    <p className="text-slate-200">{store.contractorName || 'ไม่ได้ระบุ'}</p>
                    {store.contractorPhone && (
                      <p className="text-slate-400 flex items-center space-x-1">
                        <Phone className="w-3 h-3 text-emerald-400" />
                        <span>{store.contractorPhone}</span>
                      </p>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/40 space-y-1">
                    <p className="font-semibold text-slate-300">หมายเหตุ / ความคืบหน้า:</p>
                    <p className="text-slate-300 italic">{store.notes || 'ไม่มีหมายเหตุเพิ่มเติม'}</p>
                  </div>
                </div>

                {/* Milestones Checklist */}
                {store.milestones && store.milestones.length > 0 && (
                  <div className="pt-2 border-t border-slate-800">
                    <p className="text-xs font-semibold text-slate-400 mb-2">รายการตรวจสอบ (Milestone Checkpoints):</p>
                    <div className="flex flex-wrap gap-2">
                      {store.milestones.map((m) => (
                        <button
                          key={m.id}
                          disabled={!canEdit}
                          onClick={() => handleToggleMilestone(store, m.id)}
                          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                            m.completed
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}
                        >
                          {m.completed ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          <span className={m.completed ? 'line-through text-slate-400' : ''}>{m.title}</span>
                          <span className="text-[10px] opacity-70">({m.dueDate})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
