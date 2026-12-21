import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECORD_LIMITS,
  validateAndNormalizeNewRecord,
  validateAndNormalizeUpdateRecord,
  computeNextRecordNo,
  buildRecordDocId,
  isValidFirestoreId,
  isVerifiedAdmin,
} from './recordValidation';

test('isVerifiedAdmin requires exact email and emailVerified true', () => {
  assert.equal(isVerifiedAdmin('mecsurin2025@gmail.com', true), true);
  assert.equal(isVerifiedAdmin('mecsurin2025@gmail.com', false), false);
  assert.equal(isVerifiedAdmin('other@gmail.com', true), false);
});

test('validateAndNormalizeNewRecord enforces required fields and max lengths', () => {
  const payload = validateAndNormalizeNewRecord(
    'user_123',
    11,
    {
      actionType: 'รับเข้าเครื่อง',
      repairNo: 'R'.repeat(100),
      location: 'ICU',
      deviceName: 'Ventilator',
      equipmentId: '',
      brand: 'Dräger',
      model: 'Evita V300',
      symptom: 'Sensor error',
      senderSign: 'data:image/png;base64,abc',
      receiverSign: 'not-a-data-url',
      companyName: 'Dräger TH',
      phoneNum: '02-710-5500',
    },
    '15-07-2026 09:30:15'
  );

  assert.equal(payload.ownerId, 'user_123');
  assert.equal(payload.recordNo, 11);
  assert.equal(payload.repairNo.length, RECORD_LIMITS.repairNo);
  assert.equal(payload.equipmentId, 'ไม่ได้ระบุ');
  assert.equal(payload.senderSign, 'data:image/png;base64,abc');
  assert.equal(payload.receiverSign, '');
});

test('validateAndNormalizeNewRecord rejects missing deviceName or location', () => {
  assert.throws(() =>
    validateAndNormalizeNewRecord(
      'user_123',
      1,
      {
        actionType: 'รับเข้าเครื่อง',
        repairNo: '',
        location: 'ER',
        deviceName: '   ',
        equipmentId: '',
        brand: '',
        model: '',
        symptom: '',
        senderSign: '',
        receiverSign: '',
        companyName: '',
        phoneNum: '',
      },
      '15-07-2026 09:30:15'
    )
  );
});

test('validateAndNormalizeNewRecord rejects oversized signature', () => {
  assert.throws(() =>
    validateAndNormalizeNewRecord(
      'user_123',
      1,
      {
        actionType: 'รับเข้าเครื่อง',
        repairNo: '',
        location: 'ER',
        deviceName: 'ECG',
        equipmentId: '',
        brand: '',
        model: '',
        symptom: '',
        senderSign: `data:image/png;base64,${'A'.repeat(RECORD_LIMITS.senderSign + 10)}`,
        receiverSign: '',
        companyName: '',
        phoneNum: '',
      },
      '15-07-2026 09:30:15'
    )
  );
});

test('validateAndNormalizeUpdateRecord strips immutable fields and normalizes actionType', () => {
  const result = validateAndNormalizeUpdateRecord({
    actionType: 'ส่งออกเครื่อง',
    deviceName: 'Defibrillator',
    ownerId: 'attacker',
    id: 999,
  });

  assert.equal(result.actionType, 'ส่งออกเครื่อง');
  assert.equal(result.deviceName, 'Defibrillator');
  assert.equal('ownerId' in result, false);
  assert.equal('recordNo' in result, false);
});

test('computeNextRecordNo and buildRecordDocId produce valid Firestore IDs', () => {
  assert.equal(computeNextRecordNo([]), 1);
  assert.equal(computeNextRecordNo([{ id: 3 }, { id: 10 }, { id: 7 }]), 11);
  const docId = buildRecordDocId(11, 'abc-123');
  assert.equal(isValidFirestoreId(docId), true);
  assert.equal(isValidFirestoreId('bad id with spaces'), false);
});
