import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  limit,
  orderBy,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { MedicalRecord, NewRecordFormData } from '../types';
import { INITIAL_MOCK_RECORDS } from '../data/mockRecords';
import { formatNowGASString } from '../utils/dateUtils';
import { processRecordsWithStatus } from './gasService';
import {
  buildRecordDocId,
  computeNextRecordNo,
  isValidFirestoreId,
  isVerifiedAdmin,
  validateAndNormalizeNewRecord,
  validateAndNormalizeUpdateRecord,
} from '../utils/recordValidation';

const COLLECTION_NAME = 'medical_records';
const MAX_FETCH_LIMIT = 200;

function mapDocToRecord(docId: string, data: DocumentData): MedicalRecord {
  return {
    id: typeof data.recordNo === 'number' ? data.recordNo : docId,
    docId,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    date: typeof data.date === 'string' ? data.date : '',
    actionType: data.actionType === 'ส่งออกเครื่อง' ? 'ส่งออกเครื่อง' : 'รับเข้าเครื่อง',
    repairNo: typeof data.repairNo === 'string' ? data.repairNo : '-',
    location: typeof data.location === 'string' ? data.location : '-',
    deviceName: typeof data.deviceName === 'string' ? data.deviceName : '-',
    equipmentId: typeof data.equipmentId === 'string' ? data.equipmentId : '-',
    brand: typeof data.brand === 'string' ? data.brand : '-',
    model: typeof data.model === 'string' ? data.model : '-',
    symptom: typeof data.symptom === 'string' ? data.symptom : '-',
    senderSign: typeof data.senderSign === 'string' ? data.senderSign : '',
    receiverSign: typeof data.receiverSign === 'string' ? data.receiverSign : '',
    company: typeof data.company === 'string' ? data.company : '-',
    phone: typeof data.phone === 'string' ? data.phone : '-',
    statusText: '',
    badgeClass: '',
  };
}

function sortRecordsNewestFirst(records: MedicalRecord[]): MedicalRecord[] {
  return [...records].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
}

function buildRecordsQuery(user: User) {
  const colRef = collection(db, COLLECTION_NAME);
  if (isVerifiedAdmin(user.email, user.emailVerified)) {
    return query(colRef, orderBy('recordNo', 'desc'), limit(MAX_FETCH_LIMIT));
  }
  return query(
    colRef,
    where('ownerId', '==', user.uid),
    limit(MAX_FETCH_LIMIT)
  );
}

/**
 * Subscribe to realtime medical_records updates for the signed-in user.
 */
export function subscribeToMedicalRecords(
  user: User,
  onRecords: (records: MedicalRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = buildRecordsQuery(user);

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map((docSnap) =>
        mapDocToRecord(docSnap.id, docSnap.data())
      );
      const sorted = sortRecordsNewestFirst(mapped);
      onRecords(processRecordsWithStatus(sorted));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * One-time read of medical_records for manual refresh.
 */
export async function fetchMedicalRecordsOnce(user: User): Promise<MedicalRecord[]> {
  try {
    const snapshot = await getDocs(buildRecordsQuery(user));
    const mapped = snapshot.docs.map((docSnap) =>
      mapDocToRecord(docSnap.id, docSnap.data())
    );
    return processRecordsWithStatus(sortRecordsNewestFirst(mapped));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

/**
 * Create a new medical record document in Firestore.
 */
export async function createMedicalRecordInFirestore(
  user: User,
  formData: NewRecordFormData,
  existingRecords: MedicalRecord[]
): Promise<{ status: 'success' | 'error'; message: string; newRecord?: MedicalRecord }> {
  const recordNo = computeNextRecordNo(existingRecords);
  const validated = validateAndNormalizeNewRecord(
    user.uid,
    recordNo,
    formData,
    formatNowGASString()
  );

  const docId = buildRecordDocId(validated.recordNo);
  const docPath = `${COLLECTION_NAME}/${docId}`;

  try {
    await setDoc(doc(db, COLLECTION_NAME, docId), {
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const processed = processRecordsWithStatus([
      {
        id: validated.recordNo,
        docId,
        ownerId: validated.ownerId,
        date: validated.date,
        actionType: validated.actionType,
        repairNo: validated.repairNo,
        location: validated.location,
        deviceName: validated.deviceName,
        equipmentId: validated.equipmentId,
        brand: validated.brand,
        model: validated.model,
        symptom: validated.symptom,
        senderSign: validated.senderSign,
        receiverSign: validated.receiverSign,
        company: validated.company,
        phone: validated.phone,
        statusText: '',
        badgeClass: '',
      },
    ])[0];

    return {
      status: 'success',
      message: 'บันทึกข้อมูลลงฐานข้อมูลเรียบร้อยแล้ว!',
      newRecord: processed,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Update an existing medical record document in Firestore.
 */
export async function updateMedicalRecordInFirestore(
  record: MedicalRecord,
  updatedData: Partial<MedicalRecord>
): Promise<{ status: 'success' | 'error'; message: string; record?: MedicalRecord }> {
  const docId = record.docId;
  if (!docId || !isValidFirestoreId(docId)) {
    return { status: 'error', message: 'ไม่พบรหัสเอกสารสำหรับแก้ไข' };
  }

  const validatedPatch = validateAndNormalizeUpdateRecord(updatedData);
  const docPath = `${COLLECTION_NAME}/${docId}`;

  try {
    await updateDoc(doc(db, COLLECTION_NAME, docId), {
      ...validatedPatch,
      updatedAt: serverTimestamp(),
    });

    const merged = processRecordsWithStatus([
      {
        ...record,
        ...validatedPatch,
        id: record.id,
        docId,
        ownerId: record.ownerId,
      },
    ])[0];

    return {
      status: 'success',
      message: 'แก้ไขข้อมูลในฐานข้อมูลเรียบร้อยแล้ว!',
      record: merged,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Delete a medical record document immediately from Firestore.
 */
export async function deleteMedicalRecordInFirestore(
  docId: string
): Promise<{ status: 'success' | 'error'; message: string }> {
  if (!docId || !isValidFirestoreId(docId)) {
    return { status: 'error', message: 'ไม่พบรหัสเอกสารสำหรับลบ' };
  }

  const docPath = `${COLLECTION_NAME}/${docId}`;

  try {
    await deleteDoc(doc(db, COLLECTION_NAME, docId));
    return {
      status: 'success',
      message: 'ลบข้อมูลออกจากฐานข้อมูลเรียบร้อยแล้ว!',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Explicit user-triggered demo seeding (<= 10 docs) scoped to the signed-in user.
 */
export async function seedSampleRecordsToFirestore(user: User): Promise<number> {
  const batch = writeBatch(db);
  const userPrefix = user.uid.slice(0, 12).replace(/[^a-zA-Z0-9_\-]/g, '');

  const samples = INITIAL_MOCK_RECORDS.slice(0, 10);
  for (const item of samples) {
    const validated = validateAndNormalizeNewRecord(
      user.uid,
      Number(item.id),
      {
        transactionDate: item.date,
        actionType:
          item.actionType === 'ส่งออกเครื่อง' ? 'ส่งออกเครื่อง' : 'รับเข้าเครื่อง',
        repairNo: item.repairNo,
        location: item.location,
        deviceName: item.deviceName,
        equipmentId: item.equipmentId,
        brand: item.brand,
        model: item.model,
        symptom: item.symptom,
        senderSign: item.senderSign,
        receiverSign: item.receiverSign,
        companyName: item.company,
        phoneNum: item.phone,
      },
      formatNowGASString()
    );

    const docId = `seed_${userPrefix}_${validated.recordNo}`;
    batch.set(doc(db, COLLECTION_NAME, docId), {
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}
