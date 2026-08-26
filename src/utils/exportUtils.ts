import { StoreFitting, Branch } from '../types';

/**
 * Utility to convert array of objects into a properly formatted CSV with UTF-8 BOM
 * so Microsoft Excel (both Windows & Mac) and Google Sheets open Thai text correctly.
 */
export function downloadCSV(filename: string, csvContent: string) {
  // Add UTF-8 BOM prefix (\uFEFF) so Excel parses UTF-8 correctly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Formats a date string for display
 */
function formatDate(dateStr?: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Status mapping in Thai
 */
const STATUS_LABELS: Record<string, string> = {
  opened: 'เปิดบริการแล้ว (Opened)',
  ready_for_opening: 'พร้อมเปิดบริการ (Ready)',
  under_construction: 'กำลังตกแต่ง (Under Construction)',
  drawing_review: 'ตรวจแบบและอนุมัติ (Drawing Review)',
  delayed: 'ล่าช้ากว่าแผน (Delayed)',
};

/**
 * Export All Stores Data to CSV (Excel compatible)
 */
export function exportStoresToCSV(stores: StoreFitting[], branches: Branch[]) {
  const branchMap = new Map(branches.map((b) => [b.id, b]));

  const headers = [
    'ลำดับ (No.)',
    'รหัสสาขา (Branch Code)',
    'ชื่อสาขา (Branch Name TH)',
    'ชื่อสาขา (Branch Name EN)',
    'ชื่อร้านค้า (Store Name)',
    'หมายเลขห้อง (Unit No)',
    'โซน (Zone)',
    'ประเภทธุรกิจ (Category)',
    'สถานะโครงการ (Status)',
    'งานระบบไฟฟ้า % (Electrical)',
    'งานปรับอากาศและระบายอากาศ % (HVAC)',
    'งานสุขาภิบาล % (Sanitary)',
    'งานระบบโดยรวม % (Overall Systems)',
    'งานสถาปัตยกรรมและตกแต่ง % (Architectural)',
    'เฉลี่ยรวม % (Overall Progress)',
    'วัน Grand Opening (Grand Opening Date)',
    'ผู้รับเหมา/ผู้ติดต่อ (Contractor Name)',
    'เบอร์โทรศัพท์ (Phone)',
    'ผู้แจ้งข้อมูล (Reporter Name)',
    'อัปเดตล่าสุด (Last Updated)',
  ];

  const rows = stores.map((store, index) => {
    const branch = branchMap.get(store.branchId);
    const avg = Math.round(
      (store.progress.electrical +
        store.progress.hvac +
        store.progress.sanitary +
        store.progress.overallSystems +
        store.progress.architectural) /
        5
    );

    return [
      index + 1,
      `"${branch?.code || store.branchId}"`,
      `"${branch?.nameTh || ''}"`,
      `"${branch?.nameEn || ''}"`,
      `"${store.storeName.replace(/"/g, '""')}"`,
      `"${store.unitNo}"`,
      `"${store.zone || '-'}"`,
      `"${store.category || '-'}"`,
      `"${STATUS_LABELS[store.status] || store.status}"`,
      store.progress.electrical,
      store.progress.hvac,
      store.progress.sanitary,
      store.progress.overallSystems,
      store.progress.architectural,
      avg,
      `"${formatDate(store.grandOpeningDate)}"`,
      `"${(store.contractorName || '-').replace(/"/g, '""')}"`,
      `"${store.contractorPhone || '-'}"`,
      `"${(store.reporterName || '-').replace(/"/g, '""')}"`,
      `"${store.lastSubmittedAt || store.updatedAt || '-'}"`,
    ];
  });

  const csvString = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\r\n');

  const today = new Date().toISOString().split('T')[0];
  downloadCSV(`CPN_FitOut_Stores_Report_${today}.csv`, csvString);
}

/**
 * Export Branch Summary Matrix / KPI Data to CSV
 */
export function exportBranchSummaryToCSV(
  branches: Branch[],
  stores: StoreFitting[],
  getBranchAverageProgress: (branchId: string) => number
) {
  const headers = [
    'รหัสสาขา (Branch Code)',
    'ชื่อสาขา (Branch Name TH)',
    'ชื่อสาขา (Branch Name EN)',
    'จำนวนร้านค้าทั้งหมด (Total Stores)',
    'เปิดบริการแล้ว (Opened)',
    'พร้อมเปิดบริการ (Ready)',
    'กำลังตกแต่ง (Under Construction)',
    'ตรวจแบบ (Drawing Review)',
    'ล่าช้า (Delayed)',
    'ความคืบหน้าเฉลี่ยรวม % (Overall Avg %)',
    'Drawing Count',
    'งานตรวจแบบ Count',
    'นัดหมาย Count',
  ];

  const rows = branches.map((b) => {
    const bStores = stores.filter((s) => s.branchId === b.id);
    const avgProgress = getBranchAverageProgress(b.id);
    const opened = bStores.filter((s) => s.status === 'opened').length;
    const ready = bStores.filter((s) => s.status === 'ready_for_opening').length;
    const constructing = bStores.filter((s) => s.status === 'under_construction').length;
    const drawing = bStores.filter((s) => s.status === 'drawing_review').length;
    const delayed = bStores.filter((s) => s.status === 'delayed').length;

    return [
      `"${b.code}"`,
      `"${b.nameTh}"`,
      `"${b.nameEn}"`,
      bStores.length,
      opened,
      ready,
      constructing,
      drawing,
      delayed,
      avgProgress,
      b.metrics?.drawingCount || 0,
      b.metrics?.drawingReviewCount || 0,
      b.metrics?.appointmentCount || 0,
    ];
  });

  const csvString = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ].join('\r\n');

  const today = new Date().toISOString().split('T')[0];
  downloadCSV(`CPN_Branch_Summary_Matrix_${today}.csv`, csvString);
}
