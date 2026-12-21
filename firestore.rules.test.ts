import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('rules start with default-deny catch-all', () => {
  const catchAllIndex = rules.indexOf('match /{document=**}');
  assert.ok(catchAllIndex > 0, 'must define default-deny catch-all');
  assert.ok(
    rules.indexOf('allow read, write: if false;', catchAllIndex) > catchAllIndex,
    'catch-all must deny read and write'
  );
  assert.ok(
    catchAllIndex < rules.indexOf('match /medical_records/'),
    'catch-all must precede collection rules'
  );
});

test('every blueprint field maxLength is enforced in firestore.rules', () => {
  const props = blueprint.entities.MedicalRecord.properties;
  for (const [field, def] of Object.entries<any>(props)) {
    if (typeof def.maxLength === 'number') {
      assert.ok(
        rules.includes(`data.${field}.size() <= ${def.maxLength}`),
        `missing size constraint for ${field} (<= ${def.maxLength})`
      );
    }
  }
});

test('rules require email verification and prevent shadow fields & owner spoofing', () => {
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('data.keys().hasAll(['));
  assert.ok(rules.includes('data.keys().hasOnly(['));
  assert.ok(rules.includes('incoming().ownerId == request.auth.uid'));
  assert.ok(rules.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rules.includes('incoming().recordNo == existing().recordNo'));
  assert.ok(rules.includes('incoming().createdAt == existing().createdAt'));
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));
  assert.ok(rules.includes('isValidMedicalRecord(incoming())'));
  assert.ok(rules.includes('affectedKeys().hasOnly(['));
});

test('admins collection blocks all client writes and lists', () => {
  const adminBlock = rules.slice(rules.indexOf('match /admins/{adminId}'));
  assert.ok(adminBlock.includes('allow list, create, update, delete: if false;'));
});
