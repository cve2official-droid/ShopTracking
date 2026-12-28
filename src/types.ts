export type StoreStatus = 'drawing_review' | 'under_construction' | 'ready_for_opening' | 'opened' | 'delayed';

export interface WorkProgress {
  electrical: number;      // งานระบบไฟฟ้า
  hvac: number;            // งานระบบปรับอากาศ
  sanitary: number;        // งานระบบสุขาภิบาล
  overallSystems: number;  // งานระบบ
  architectural: number;   // งานอาคาร
}

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface SitePhotoItem {
  url: string;
  driveFileId?: string;
  driveViewLink?: string;
  fileName?: string;
  mimeType?: string;
  uploadedAt?: string;   // วันที่และเวลาที่อัปโหลด (เช่น "24/12/2569 19:20 น.")
  uploadedDate?: string; // วันที่ (DD/MM/YYYY พ.ศ.)
  branchId?: string;     // รหัสสาขาที่อัปโหลด
}

export interface StoreFitting {
  id: string;
  branchId: string;
  storeName: string;       // ร้านค้าตกแต่ง
  unitNo: string;          // เลขที่ห้อง
  zone: string;            // โซน
  category: string;        // ประเภทธุรกิจ
  grandOpeningDate: string;// วัน Grand Opening (e.g., "01/08/2026" or "---- SOON -----")
  status: StoreStatus;
  progress: WorkProgress;
  previousProgress?: WorkProgress; // ความคืบหน้าก่อนหน้าที่บันทึกไว้ล่าสุด (แยกตามประเภทงานจาก Google Sheet)
  previousSubmittedAt?: string;    // วันที่และเวลาที่บันทึกครั้งก่อนหน้า
  contractorName: string;  // ผู้รับเหมา / ผู้ติดต่อ
  contractorPhone: string;
  notes: string;
  updatedAt: string;
  reporterName?: string;   // ชื่อเจ้าหน้าที่ผู้แจ้ง (OP Staff)
  sitePhotoUrl?: string;   // รูปภาพหน้างานปัจจุบัน (.jpg, .png, .heic) หรือลิงก์ Google Drive
  sitePhotoDriveFileId?: string;
  sitePhotoDriveViewLink?: string;
  sitePhotoFileName?: string;
  sitePhotoMimeType?: string;
  sitePhotos?: SitePhotoItem[]; // รูปภาพหน้างานหลายรูป (เช่น สูงสุด 6 รูป)
  lastSubmittedAt?: string;// วันที่และเวลาที่ส่งงานล่าสุด
  isPartitionOpened?: boolean;    // สถานะเปิด Partition เรียบร้อยแล้ว
  partitionOpenedAt?: string;    // วันที่และเวลาเปิด Partition (เช่น "25/08/2026 14:30 น.")
  partitionOpenedTimestamp?: number; // Timestamp มิลลิวินาที สำหรับคำนวณระยะเวลา 1 วัน
  partitionOpenedDate?: string;  // วันที่เปิด Partition (YYYY-MM-DD)
  partitionOpenedBy?: string;    // ชื่อผู้แจ้งเปิด Partition
  isArchivedFromDashboard?: boolean; // ย้ายไปหน้าร้านค้าที่เปิดทำการแล้ว
  milestones: Milestone[];
}

export interface BranchMetrics {
  drawingCount: number;         // - Drawing :
  drawingReviewCount: number;   // - งานตรวจแบบ :
  appointmentCount: number;     // - นัดหมาย :
  totalDecoratingShops?: number;// - ร้านค้าตกแต่ง ทั้งหมด : (จะคำนวณอัตโนมัติหรือ override ได้)
}

export interface Branch {
  id: string;              // e.g. CMA, CMI, CRI, LPG, PNL, NKW
  code: string;            // e.g. CMA
  nameTh: string;          // e.g. เชียงใหม่ แอร์พอร์ต
  nameEn: string;
  headerBgClass: string;   // Color style e.g. pink, blue, orange, green, magenta, teal
  headerColor: string;     // Hex accent for charts/badges
  metrics: BranchMetrics;
}

export type UserRole = 'admin' | 'branch_staff';

export type StaffDiscipline = 
  | 'all'
  | 'mep'                // งานระบบ MEP (ไฟฟ้า/แอร์/สุขาภิบาล)
  | 'architectural'      // สถาปัตย์ ตกแต่ง & ดีไซน์
  | 'civil_structure'    // งานโครงสร้าง & โยธา
  | 'safety'             // ความปลอดภัย & ป้องกันอัคคีภัย (Safety & Fire)
  | 'tenant_coordinator' // ประสานงานผู้เช่า & ร้านค้า (Tenant Coordination)
  | 'branch_manager';    // ผู้จัดการสาขา / หัวหน้าฝ่าย

export interface User {
  id: string;
  username: string;
  password?: string;       // admin default "admin1234", user default "1234"
  name: string;
  role: UserRole;
  branchId?: string;       // If branch_staff (CMA, CMI, CRI, LPG, PNL, NKW)
  position?: string;       // e.g. "วิศวกรไฟฟ้าอาวุโส", "เจ้าหน้าที่ประสานงานตกแต่ง", "หัวหน้างานระบบ MEP"
  department?: string;     // e.g. "Engineering & Maintenance", "Tenant Coordination (TCD)", "Operation"
  discipline?: StaffDiscipline;
  employeeId?: string;     // e.g. "CPN-88210"
  phone?: string;          // e.g. "081-234-5678"
  email?: string;          // e.g. "somchai.cma@centralretail.co.th"
  lineId?: string;         // e.g. "somchai_cpn"
  avatar?: string;
  status?: 'active' | 'on_leave' | 'inactive';
  notes?: string;
  createdAt?: string;
}

export type DocumentCategory = 
  | 'shop_drawing'       // แบบ Shop Drawing สถาปัตย์ & ดีไซน์
  | 'mep_system'         // แบบงานระบบ (ไฟฟ้า / ปรับอากาศ / สุขาภิบาล)
  | 'inspection_report'  // รายงานผลการตรวจแบบ & ข้อเสนอแนะ
  | 'handover_permit'    // ใบอนุญาตเข้าตกแต่ง / สัญญาตรวจรับ
  | 'fire_safety'        // แบบระบบป้องกันอัคคีภัย & ความปลอดภัย
  | 'as_built'           // แบบ As-Built สรุปจบงาน
  | 'other';             // เอกสารอื่นๆ

export type DocumentStatus = 
  | 'approved'           // อนุมัติผ่านแล้ว
  | 'pending_review'     // อยู่ระหว่างตรวจแบบ
  | 'rejected_revising'  // ต้องแก้ไขแบบ (Reject / Revise)
  | 'acknowledged';      // รับทราบ / เก็บเป็นหลักฐาน

export interface DrawingDocument {
  id: string;
  storeId: string;             // รหัสร้านค้าที่ผูกเอกสาร
  storeName: string;           // ชื่อร้านค้า
  branchId: string;            // รหัสสาขา (CMA, CMI, etc.)
  unitNo?: string;             // เลขที่ห้อง
  fileName: string;            // ชื่อไฟล์ เช่น Shop_Drawing_Uniqlo_Rev02.pdf
  fileType: 'pdf' | 'dwg' | 'doc' | 'sheet' | 'image' | 'other';
  fileSize: string;            // เช่น "4.5 MB"
  fileDataUrl?: string;        // Base64 data หรือ Blob URL สำหรับแสดงผล/ดาวน์โหลดชั่วคราว
  mimeType?: string;           // เช่น application/pdf, image/jpeg, image/png, image/heic
  driveFileId?: string;        // รหัสไฟล์บน Google Drive
  driveViewLink?: string;      // ลิงก์เปิดดูไฟล์บน Google Drive
  driveDownloadLink?: string;  // ลิงก์ดาวน์โหลดไฟล์บน Google Drive
  category: DocumentCategory;
  categoryLabel?: string;
  status: DocumentStatus;
  revision: string;            // เช่น "Rev.00", "Rev.01", "Rev.02", "Final"
  uploadedAt: string;          // วันที่อัปโหลด เช่น "17/08/2026" หรือ "2026-08-17"
  uploadedTime: string;        // เวลา เช่น "14:30"
  uploadedBy: string;          // ผู้บันทึก / เจ้าหน้าที่ผู้ตรวจ
  notes: string;               // หมายเหตุรายละเอียด
  inspectorComments?: string;  // ความคิดเห็นวิศวกร / สถาปนิกตรวจแบบ
  approvalDate?: string;       // วันที่อนุมัติแบบ
  approvedBy?: string;         // ผู้อนุมัติ
}

export type GoogleSyncStatus = 'idle' | 'syncing' | 'connected' | 'error' | 'disconnected';

export interface GoogleSheetsSyncConfig {
  isConnected: boolean;
  spreadsheetId: string | null;
  spreadsheetUrl: string | null;
  spreadsheetTitle: string;
  driveFolderId?: string | null;
  driveFolderUrl?: string | null;
  userEmail: string | null;
  userName: string | null;
  lastSyncedAt: string | null;
  autoSync: boolean;
  status: GoogleSyncStatus;
  errorMessage?: string | null;
  needsReauth?: boolean;
}
