import { MedicalRecord, NewRecordFormData, DashboardData, AlertItem } from '../types';
import { INITIAL_MOCK_RECORDS } from '../data/mockRecords';
import { calculateDaysDiff, formatNowGASString } from '../utils/dateUtils';

const STORAGE_KEY = 'medical_equipment_records_v1';
const GAS_URL_KEY = 'medical_gas_webapp_url';

/**
 * Check if running inside Google Apps Script environment
 */
export function isGasEnvironment(): boolean {
  return typeof window !== 'undefined' && !!(window as any).google?.script?.run;
}

/**
 * Get stored Google Apps Script Web App URL
 */
export function getStoredGasUrl(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(GAS_URL_KEY) || '';
}

/**
 * Set Google Apps Script Web App URL
 */
export function setStoredGasUrl(url: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(GAS_URL_KEY, url.trim());
}

/**
 * Get local storage records
 */
function getLocalRecords(): MedicalRecord[] {
  if (typeof window === 'undefined') return INITIAL_MOCK_RECORDS;
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MOCK_RECORDS));
      return INITIAL_MOCK_RECORDS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Error reading localStorage:', e);
    return INITIAL_MOCK_RECORDS;
  }
}

/**
 * Save records to local storage
 */
function saveLocalRecords(records: MedicalRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Error saving localStorage:', e);
  }
}

/**
 * Recalculate status and badges based on current date
 * (Direct replica of user's Apps Script getAllRecords logic)
 */
export function processRecordsWithStatus(rawRecords: MedicalRecord[]): MedicalRecord[] {
  const now = new Date();

  return rawRecords.map((record, index) => {
    const dateStr = record.date || '';
    const actionType = record.actionType || 'รับเข้าเครื่อง';
    let statusText = actionType;
    let badgeClass = actionType === 'รับเข้าเครื่อง' ? 'bg-success' : 'bg-primary';
    let diffDays: number | null = null;

    if (dateStr && actionType === 'รับเข้าเครื่อง') {
      diffDays = calculateDaysDiff(dateStr, now);
      if (diffDays !== null) {
        if (diffDays >= 30) {
          statusText = `รับเข้า (เกิน 30 วัน: ${diffDays} วัน)`;
          badgeClass = 'bg-danger';
        } else {
          statusText = `รับเข้า (${diffDays} วัน)`;
          badgeClass = 'bg-success';
        }
      }
    }

    return {
      ...record,
      id: record.id || index + 1,
      statusText,
      badgeClass,
      days: diffDays ?? record.days ?? 0,
    };
  });
}

/**
 * getAllRecords() implementation
 * Calls Google Apps Script if available, or fetches from Web App URL, or uses local storage
 */
export async function getAllRecords(): Promise<MedicalRecord[]> {
  // 1. Check if running inside Google Apps Script iframe
  if (isGasEnvironment()) {
    return new Promise((resolve, reject) => {
      (window as any).google.script.run
        .withSuccessHandler((records: MedicalRecord[]) => {
          resolve(processRecordsWithStatus(records));
        })
        .withFailureHandler((err: any) => {
          console.warn('GAS getAllRecords failed, falling back to local:', err);
          resolve(processRecordsWithStatus(getLocalRecords()));
        })
        .getAllRecords();
    });
  }

  // 2. Check if a custom Google Apps Script Web App URL is configured
  const gasUrl = getStoredGasUrl();
  if (gasUrl) {
    try {
      const response = await fetch(`${gasUrl}?action=getAllRecords`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          const processed = processRecordsWithStatus(data);
          saveLocalRecords(processed);
          return processed;
        }
      }
    } catch (err) {
      console.warn('Fetch from GAS Web App URL failed, using local cache:', err);
    }
  }

  // 3. Fallback to local persistent storage
  const local = getLocalRecords();
  return processRecordsWithStatus(local);
}

/**
 * getDashboardData() implementation
 * Computes metrics matching Apps Script getDashboardData()
 */
export async function getDashboardData(): Promise<DashboardData> {
  // If in GAS environment:
  if (isGasEnvironment()) {
    return new Promise((resolve) => {
      (window as any).google.script.run
        .withSuccessHandler((data: any) => {
          resolve(data);
        })
        .withFailureHandler(() => {
          resolve(computeDashboardFromRecords(getLocalRecords()));
        })
        .getDashboardData();
    });
  }

  const records = await getAllRecords();
  return computeDashboardFromRecords(records);
}

export function computeDashboardFromRecords(records: MedicalRecord[]): DashboardData {
  const processed = processRecordsWithStatus(records);
  const now = new Date();
  const alertItems: AlertItem[] = [];
  let inProgressCount = 0;
  let completedCount = 0;

  for (const record of processed) {
    if (record.actionType === 'รับเข้าเครื่อง') {
      inProgressCount++;
      const days = calculateDaysDiff(record.date, now);
      if (days !== null && days >= 30) {
        alertItems.push({
          date: record.date,
          repairNo: record.repairNo,
          location: record.location,
          deviceName: record.deviceName,
          equipmentId: record.equipmentId,
          company: record.company,
          phone: record.phone,
          days: days,
        });
      }
    } else {
      completedCount++;
    }
  }

  return {
    total: processed.length,
    alertCount: alertItems.length,
    alertItems,
    inProgressCount,
    completedCount,
  };
}

/**
 * appendData(data) implementation
 */
export async function appendData(formData: NewRecordFormData): Promise<{ status: 'success' | 'error'; message: string; newRecord?: MedicalRecord }> {
  const transactionDate = formData.transactionDate || formatNowGASString();
  
  // 1. If in GAS
  if (isGasEnvironment()) {
    return new Promise((resolve) => {
      (window as any).google.script.run
        .withSuccessHandler((res: any) => {
          resolve(res || { status: 'success', message: 'บันทึกข้อมูลเรียบร้อยแล้ว!' });
        })
        .withFailureHandler((err: any) => {
          resolve({ status: 'error', message: err ? err.toString() : 'เกิดข้อผิดพลาดในการบันทึก' });
        })
        .appendData({
          ...formData,
          transactionDate,
        });
    });
  }

  // 2. If Web App URL configured, attempt POST
  const gasUrl = getStoredGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'appendData',
          data: { ...formData, transactionDate },
        }),
        mode: 'no-cors' // Common for Google Apps Script Web Apps
      });
    } catch (e) {
      console.warn('GAS POST notice (may succeed via no-cors):', e);
    }
  }

  // 3. Always save locally to ensure instant UI responsiveness
  try {
    const existing = getLocalRecords();
    const nextId = existing.length > 0 ? Math.max(...existing.map(r => Number(r.id) || 0)) + 1 : 1;

    const actionType = formData.actionType || 'รับเข้าเครื่อง';
    const days = 0;
    const statusText = actionType === 'รับเข้าเครื่อง' ? 'รับเข้า (0 วัน)' : actionType;
    const badgeClass = actionType === 'รับเข้าเครื่อง' ? 'bg-success' : 'bg-primary';

    const newRecord: MedicalRecord = {
      id: nextId,
      date: transactionDate,
      actionType,
      repairNo: formData.repairNo || `REP-${nextId.toString().padStart(4, '0')}`,
      location: formData.location || '-',
      deviceName: formData.deviceName || '-',
      equipmentId: formData.equipmentId || '-',
      brand: formData.brand || '-',
      model: formData.model || '-',
      symptom: formData.symptom || '-',
      senderSign: formData.senderSign || '',
      receiverSign: formData.receiverSign || '',
      company: formData.companyName || '-',
      phone: formData.phoneNum || '-',
      statusText,
      badgeClass,
      days,
    };

    // Prepend (since getAllRecords sorts newest first in GAS with rows.length - 1 down to 1)
    const updated = [newRecord, ...existing];
    saveLocalRecords(updated);

    return {
      status: 'success',
      message: 'บันทึกข้อมูลเรียบร้อยแล้ว!',
      newRecord,
    };
  } catch (error: any) {
    return {
      status: 'error',
      message: error?.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
    };
  }
}

/**
 * updateRecord(id, updatedData) implementation
 */
export async function updateRecord(
  id: number | string,
  updatedData: Partial<MedicalRecord>
): Promise<{ status: 'success' | 'error'; message: string; record?: MedicalRecord }> {
  // 1. If in Google Apps Script environment
  if (isGasEnvironment()) {
    try {
      await new Promise((resolve, reject) => {
        (window as any).google.script.run
          .withSuccessHandler((res: any) => resolve(res))
          .withFailureHandler((err: any) => reject(err))
          .updateData(id, updatedData);
      });
    } catch (e) {
      console.warn('GAS updateData error, proceeding to local storage update:', e);
    }
  }

  // 2. If Web App URL configured, attempt POST
  const gasUrl = getStoredGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateData',
          id,
          data: updatedData,
        }),
        mode: 'no-cors',
      });
    } catch (e) {
      console.warn('GAS Web App update POST notice:', e);
    }
  }

  // 3. Update local persistent storage
  try {
    const existing = getLocalRecords();
    const index = existing.findIndex((r) => String(r.id) === String(id));
    if (index === -1) {
      return { status: 'error', message: 'ไม่พบรายการที่ต้องการแก้ไข' };
    }

    const current = existing[index];
    const merged: MedicalRecord = {
      ...current,
      ...updatedData,
      id: current.id, // preserve immutable ID
    };

    // Recompute days and statusText
    const now = new Date();
    if (merged.date && merged.actionType === 'รับเข้าเครื่อง') {
      const days = calculateDaysDiff(merged.date, now);
      merged.days = days !== null ? days : undefined;
      if (days !== null && days >= 30) {
        merged.statusText = `รับเข้า (เกิน 30 วัน: ${days} วัน)`;
        merged.badgeClass = 'bg-danger';
      } else {
        merged.statusText = `รับเข้า (${days ?? 0} วัน)`;
        merged.badgeClass = 'bg-success';
      }
    } else {
      merged.statusText = merged.actionType;
      merged.badgeClass = merged.actionType === 'รับเข้าเครื่อง' ? 'bg-success' : 'bg-primary';
      merged.days = undefined;
    }

    existing[index] = merged;
    saveLocalRecords(existing);

    return {
      status: 'success',
      message: 'แก้ไขข้อมูลเรียบร้อยแล้ว!',
      record: merged,
    };
  } catch (error: any) {
    return {
      status: 'error',
      message: error?.message || 'เกิดข้อผิดพลาดในการแก้ไขข้อมูล',
    };
  }
}

/**
 * deleteRecord(id) implementation - removes record immediately
 */
export async function deleteRecord(
  id: number | string
): Promise<{ status: 'success' | 'error'; message: string }> {
  // 1. If in Google Apps Script environment
  if (isGasEnvironment()) {
    try {
      await new Promise((resolve, reject) => {
        (window as any).google.script.run
          .withSuccessHandler((res: any) => resolve(res))
          .withFailureHandler((err: any) => reject(err))
          .deleteData(id);
      });
    } catch (e) {
      console.warn('GAS deleteData error, proceeding to local storage delete:', e);
    }
  }

  // 2. If Web App URL configured, attempt POST
  const gasUrl = getStoredGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'deleteData',
          id,
        }),
        mode: 'no-cors',
      });
    } catch (e) {
      console.warn('GAS Web App delete POST notice:', e);
    }
  }

  // 3. Remove immediately from local storage
  try {
    const existing = getLocalRecords();
    const updated = existing.filter((r) => String(r.id) !== String(id));
    saveLocalRecords(updated);
    return {
      status: 'success',
      message: 'ลบข้อมูลเรียบร้อยแล้ว!',
    };
  } catch (error: any) {
    return {
      status: 'error',
      message: error?.message || 'เกิดข้อผิดพลาดในการลบข้อมูล',
    };
  }
}

/**
 * Reset data to initial mock records
 */
export function resetToInitialRecords(): MedicalRecord[] {
  saveLocalRecords(INITIAL_MOCK_RECORDS);
  return processRecordsWithStatus(INITIAL_MOCK_RECORDS);
}
