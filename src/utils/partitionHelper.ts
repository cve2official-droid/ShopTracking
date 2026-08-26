import { StoreFitting, WorkProgress } from '../types';

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export interface PartitionStatusInfo {
  isOpened: boolean;
  isDay1: boolean;
  isMovedToOpenedMenu: boolean;
  daysElapsed: number;
  badgeLabel: string;
  badgeClass: string;
  description: string;
}

/**
 * Calculates whether a store is opened, whether it is in its 1-day grace period on the dashboard,
 * or whether it has surpassed 1 day and is moved to the Opened Stores menu.
 */
export function getStorePartitionStatus(store: StoreFitting): PartitionStatusInfo {
  const isOpened = Boolean(store.isPartitionOpened || store.status === 'opened');
  
  if (!isOpened) {
    return {
      isOpened: false,
      isDay1: false,
      isMovedToOpenedMenu: false,
      daysElapsed: 0,
      badgeLabel: 'อยู่ระหว่างตกแต่ง',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      description: 'ปิด Partition (กั้นผนังชั่วคราว)',
    };
  }

  // Determine timestamp of when partition was opened
  let openedTime = store.partitionOpenedTimestamp;
  if (!openedTime && store.partitionOpenedDate) {
    const parsed = Date.parse(store.partitionOpenedDate);
    if (!isNaN(parsed)) openedTime = parsed;
  }
  if (!openedTime && store.updatedAt) {
    const parsed = Date.parse(store.updatedAt);
    if (!isNaN(parsed)) openedTime = parsed;
  }
  if (!openedTime) {
    openedTime = Date.now();
  }

  const now = Date.now();
  const diffMs = Math.max(0, now - openedTime);
  const daysElapsed = Math.floor(diffMs / ONE_DAY_MS);

  // If explicitly flagged as archived or time elapsed >= 1 day (24 hours)
  const isMovedToOpenedMenu = Boolean(store.isArchivedFromDashboard || daysElapsed >= 1);
  const isDay1 = !isMovedToOpenedMenu;

  if (isDay1) {
    return {
      isOpened: true,
      isDay1: true,
      isMovedToOpenedMenu: false,
      daysElapsed,
      badgeLabel: '🎉 เปิด Partition วันนี้ (100%)',
      badgeClass: 'bg-emerald-500 text-slate-950 font-black border-emerald-300 shadow-2xs animate-pulse',
      description: 'แสดงบน Dashboard วันที่ 1 (จะย้ายเข้าเมนูร้านค้าเปิดแล้วในวันถัดไป)',
    };
  }

  return {
    isOpened: true,
    isDay1: false,
    isMovedToOpenedMenu: true,
    daysElapsed,
    badgeLabel: '🏪 เปิดทำการแล้ว',
    badgeClass: 'bg-teal-700 text-white font-bold border-teal-500',
    description: 'ย้ายเข้าเมนูร้านค้าที่เปิดทำการแล้วเรียบร้อย',
  };
}

/**
 * Returns stores to be displayed on the active Fit-Out Dashboard:
 * Includes active in-progress stores + stores opened within 1 day (Day 1).
 * Excludes stores opened > 1 day which are moved to the Opened Stores menu.
 */
export function getDashboardVisibleStores(stores: StoreFitting[]): StoreFitting[] {
  return stores.filter((s) => {
    const status = getStorePartitionStatus(s);
    // Include if not moved to opened menu yet
    return !status.isMovedToOpenedMenu;
  });
}

/**
 * Returns stores that have been opened and moved to the Opened Stores menu (Day 2+).
 */
export function getOpenedStoresMenuStores(stores: StoreFitting[]): StoreFitting[] {
  return stores.filter((s) => {
    const status = getStorePartitionStatus(s);
    return status.isOpened;
  });
}

/**
 * Constructs a 100% progress object
 */
export function getFullCompletionProgress(): WorkProgress {
  return {
    electrical: 100,
    hvac: 100,
    sanitary: 100,
    overallSystems: 100,
    architectural: 100,
  };
}
