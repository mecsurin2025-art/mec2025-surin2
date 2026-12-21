export interface MedicalRecord {
  id: number | string;
  docId?: string;
  ownerId?: string;
  date: string;
  actionType: 'รับเข้าเครื่อง' | 'ส่งออกเครื่อง' | string;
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
  statusText: string;
  badgeClass: string;
  days?: number;
}

export interface NewRecordFormData {
  transactionDate?: string;
  actionType: 'รับเข้าเครื่อง' | 'ส่งออกเครื่อง';
  repairNo: string;
  location: string;
  deviceName: string;
  equipmentId: string;
  brand: string;
  model: string;
  symptom: string;
  senderSign: string;
  receiverSign: string;
  companyName: string;
  phoneNum: string;
}

export interface DashboardData {
  total: number;
  alertCount: number;
  alertItems: AlertItem[];
  inProgressCount?: number;
  completedCount?: number;
}

export interface AlertItem {
  date: string;
  repairNo: string;
  location: string;
  deviceName: string;
  equipmentId: string;
  company: string;
  phone: string;
  days: number;
}

export type FilterStatus = 'all' | 'alert' | 'received' | 'dispatched';
