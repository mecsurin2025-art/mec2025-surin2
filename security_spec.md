# Security Specification: Medical Equipment Tracking System

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write access.
2. **Authentication & Verification**: All reads and writes require a signed-in Firebase Auth user; all write operations additionally require `request.auth.token.email_verified == true`.
3. **Owner & PII Isolation**: Every `medical_records` document contains a `phone` field (PII). Only the document's `ownerId` (`request.auth.uid`) or a verified admin (`admins/{uid}` marker or verified `mecsurin2025@gmail.com`) may `get`, `list`, `update`, or `delete` the record.
4. **Strict Keys & Validation Blueprint**: `isValidMedicalRecord()` enforces exact allowed keys (`hasAll` + `hasOnly`), types, enum allowlist (`'รับเข้าเครื่อง' | 'ส่งออกเครื่อง'`), and `maxLength` constants matching `firebase-blueprint.json`.
5. **Immutable Identity & Audit Fields**: `ownerId`, `recordNo`, and `createdAt` cannot be modified after creation.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
7. **Path Hardening**: Single-document operations validate `isValidId(recordId)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated List**: `list /medical_records` with `auth = null`.
2. **Cross-Tenant List Scraping**: `list /medical_records` without `where('ownerId', '==', uid)` by non-admin user B.
3. **Cross-Tenant Read (PII Leak)**: `get /medical_records/rec-a` owned by user A requested by user B.
4. **Identity Spoofing on Create**: `create /medical_records/rec-1` with `{ ownerId: "victim-uid", ... }` by attacker.
5. **Shadow Field Injection on Create**: `create /medical_records/rec-2` adding `{ isApproved: true }`.
6. **Unverified Admin Email Spoof**: `list /medical_records` with `email: "mecsurin2025@gmail.com"` and `email_verified: false`.
7. **ID Poisoning**: `create /medical_records/<1500 chars or spaces>` with invalid document ID.
8. **Invalid Action Enum**: `create /medical_records/rec-3` with `{ actionType: "ลบข้อมูล" }`.
9. **Client Timestamp Forgery**: `create /medical_records/rec-4` with `{ createdAt: new Date('2020-01-01') }`.
10. **Owner Hijack on Update**: `update /medical_records/rec-a` changing `ownerId` from A to B.
11. **Value Poisoning on Update**: `update /medical_records/rec-a` setting `deviceName` to a 5,000-character string or non-string (`123`).
12. **Client Admin Self-Elevation**: `create /admins/attacker-uid` with `{ enabled: true }`.

## 3. Red Team Audit Checklist
- `allow read, write: if false;` catch-all placed first inside `match /databases/{database}/documents`.
- Zero usage of `incoming()` or `request.resource` inside `allow read`, `allow get`, `allow list`, or `allow delete`.
- Zero blanket `allow list: if isSignedIn();` rules.
- Every `is string` check paired with `.size()` check matching `firebase-blueprint.json`.
- `allow update` begins with `isValidMedicalRecord(incoming())` and checks `affectedKeys().hasOnly(...)`.
- Admin email check explicitly enforces `request.auth.token.email_verified == true`.
