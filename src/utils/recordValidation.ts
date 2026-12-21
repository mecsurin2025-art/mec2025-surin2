import { NewRecordFormData, MedicalRecord } from '../types';

export const ADMIN_EMAIL = 'mecsurin2025@gmail.com';

/**
 * Exact field boundaries mirrored from firebase-blueprint.json
 */
export const RECORD_LIMITS = {
  ownerId: 128,
  date: 64,
  actionType: 32,
  repairNo: 64,
  location: 200,
  deviceName: 250,
  equipmentId: 100,
  brand: 100,
  model: 100,
  symptom: 1000,
  senderSign: 120000,
  receiverSign: 120000,
  company: 200,
  phone: 64,
  minRecordNo: 1,
  maxRecordNo: 999999999,
  validIdPattern: /^[a-zA-Z0-9_\-]+$/,
} as const;

export const ALLOWED_ACTION_TYPES = ['รับเข้าเครื่อง', 'ส่งออกเครื่อง'] as const;
export type ValidActionType = (typeof ALLOWED_ACTION_TYPES)[number];

export function isVerifiedAdmin(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  return email === ADMIN_EMAIL && emailVerified === true;
}

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length <= RECORD_LIMITS.ownerId &&
    RECORD_LIMITS.validIdPattern.test(id)
  );
}

export function sanitizeString(value: unknown, maxLength: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  const chosen = raw.length > 0 ? raw : fallback;
  return chosen.slice(0, maxLength);
}

export function sanitizeSignature(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  if (!value.startsWith('data:image/')) return '';
  if (value.length > maxLength) {
    throw new Error('ขนาดไฟล์ลายเซ็นใหญ่เกินไป กรุณาวาดลายเซ็นใหม่อีกครั้ง');
  }
  return value;
}

export function normalizeActionType(value: unknown): ValidActionType {
  return value === 'ส่งออกเครื่อง' ? 'ส่งออกเครื่อง' : 'รับเข้าเครื่อง';
}

export function computeNextRecordNo(records: Pick<MedicalRecord, 'id'>[]): number {
  if (records.length === 0) return 1;
  const maxId = records.reduce((max, r) => {
    const num = Number(r.id);
    return Number.isFinite(num) && num > max ? Math.floor(num) : max;
  }, 0);
  return Math.min(Math.max(maxId + 1, RECORD_LIMITS.minRecordNo), RECORD_LIMITS.maxRecordNo);
}

export function buildRecordDocId(recordNo: number, uniqueSuffix?: string): string {
  const suffix = (uniqueSuffix || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`)
    .replace(/[^a-zA-Z0-9_\-]/g, '');
  const candidate = `rec_${Math.floor(recordNo)}_${suffix}`;
  return candidate.slice(0, RECORD_LIMITS.ownerId);
}

export interface ValidatedRecordPayload {
  ownerId: string;
  recordNo: number;
  date: string;
  actionType: ValidActionType;
  repairNo: string;
  location: string;
  deviceName: string;
  equipmentId: string;
  brand: string;
  model: string;
  symptom: string;
  senderSign: string;
  receiverSign: string;
  company: string;
  phone: string;
}

export function validateAndNormalizeNewRecord(
  ownerId: string,
  recordNo: number,
  formData: NewRecordFormData,
  fallbackDate: string
): ValidatedRecordPayload {
  if (!isValidFirestoreId(ownerId)) {
    throw new Error('รหัสผู้ใช้งานไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
  }

  const deviceName = sanitizeString(formData.deviceName, RECORD_LIMITS.deviceName);
  if (!deviceName) {
    throw new Error('กรุณาระบุชื่อเครื่องมือแพทย์');
  }

  const location = sanitizeString(formData.location, RECORD_LIMITS.location);
  if (!location) {
    throw new Error('กรุณาระบุหน่วยงานที่ส่งเครื่อง');
  }

  const safeRecordNo = Math.floor(Number(recordNo));
  if (
    !Number.isFinite(safeRecordNo) ||
    safeRecordNo < RECORD_LIMITS.minRecordNo ||
    safeRecordNo > RECORD_LIMITS.maxRecordNo
  ) {
    throw new Error('ลำดับรายการไม่ถูกต้อง');
  }

  const date = sanitizeString(formData.transactionDate, RECORD_LIMITS.date, fallbackDate);
  const defaultRepairNo = `REP-69-${safeRecordNo.toString().padStart(4, '0')}`;

  return {
    ownerId,
    recordNo: safeRecordNo,
    date,
    actionType: normalizeActionType(formData.actionType),
    repairNo: sanitizeString(formData.repairNo, RECORD_LIMITS.repairNo, defaultRepairNo),
    location,
    deviceName,
    equipmentId: sanitizeString(formData.equipmentId, RECORD_LIMITS.equipmentId, 'ไม่ได้ระบุ'),
    brand: sanitizeString(formData.brand, RECORD_LIMITS.brand, '-'),
    model: sanitizeString(formData.model, RECORD_LIMITS.model, '-'),
    symptom: sanitizeString(formData.symptom, RECORD_LIMITS.symptom, '-'),
    senderSign: sanitizeSignature(formData.senderSign, RECORD_LIMITS.senderSign),
    receiverSign: sanitizeSignature(formData.receiverSign, RECORD_LIMITS.receiverSign),
    company: sanitizeString(formData.companyName, RECORD_LIMITS.company, '-'),
    phone: sanitizeString(formData.phoneNum, RECORD_LIMITS.phone, '-'),
  };
}

export type ValidatedUpdatePayload = Partial<
  Omit<ValidatedRecordPayload, 'ownerId' | 'recordNo'>
>;

export function validateAndNormalizeUpdateRecord(
  updatedData: Partial<MedicalRecord>
): ValidatedUpdatePayload {
  const result: ValidatedUpdatePayload = {};

  if (updatedData.date !== undefined) {
    const date = sanitizeString(updatedData.date, RECORD_LIMITS.date);
    if (!date) {
      throw new Error('กรุณาระบุวันที่ทำรายการ');
    }
    result.date = date;
  }

  if (updatedData.actionType !== undefined) {
    result.actionType = normalizeActionType(updatedData.actionType);
  }

  if (updatedData.repairNo !== undefined) {
    result.repairNo = sanitizeString(updatedData.repairNo, RECORD_LIMITS.repairNo, '-');
  }

  if (updatedData.location !== undefined) {
    const location = sanitizeString(updatedData.location, RECORD_LIMITS.location);
    if (!location) {
      throw new Error('กรุณาระบุหน่วยงานที่ส่งเครื่อง');
    }
    result.location = location;
  }

  if (updatedData.deviceName !== undefined) {
    const deviceName = sanitizeString(updatedData.deviceName, RECORD_LIMITS.deviceName);
    if (!deviceName) {
      throw new Error('กรุณาระบุชื่อเครื่องมือแพทย์');
    }
    result.deviceName = deviceName;
  }

  if (updatedData.equipmentId !== undefined) {
    result.equipmentId = sanitizeString(updatedData.equipmentId, RECORD_LIMITS.equipmentId, '-');
  }

  if (updatedData.brand !== undefined) {
    result.brand = sanitizeString(updatedData.brand, RECORD_LIMITS.brand, '-');
  }

  if (updatedData.model !== undefined) {
    result.model = sanitizeString(updatedData.model, RECORD_LIMITS.model, '-');
  }

  if (updatedData.symptom !== undefined) {
    result.symptom = sanitizeString(updatedData.symptom, RECORD_LIMITS.symptom, '-');
  }

  if (updatedData.senderSign !== undefined) {
    result.senderSign = sanitizeSignature(updatedData.senderSign, RECORD_LIMITS.senderSign);
  }

  if (updatedData.receiverSign !== undefined) {
    result.receiverSign = sanitizeSignature(updatedData.receiverSign, RECORD_LIMITS.receiverSign);
  }

  if (updatedData.company !== undefined) {
    result.company = sanitizeString(updatedData.company, RECORD_LIMITS.company, '-');
  }

  if (updatedData.phone !== undefined) {
    result.phone = sanitizeString(updatedData.phone, RECORD_LIMITS.phone, '-');
  }

  return result;
}
