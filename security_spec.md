# WebAccess Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `/users/{userId}` document belongs exclusively to `request.auth.uid == userId`. User profile listing is prohibited (`allow list: if false`).
2. **Audit Ownership & Verification**: Every `/audits/{auditId}` document must have `ownerId == request.auth.uid` and `request.auth.token.email_verified == true`.
3. **Master Gate for Issues**: Every `/audits/{auditId}/issues/{issueId}` document must verify via `get()` that the parent `/audits/{auditId}` exists and `parent.ownerId == request.auth.uid`, and `incoming().auditId == auditId`.
4. **Temporal & Field Integrity**: `createdAt` and `updatedAt` must equal `request.time` on create; `createdAt`, `ownerId`, `auditId`, and `uid` are immutable on update; `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once an `AuditRecord` reaches `status == 'verified'`, its status and scores are locked against tampering.
6. **Bounded Payloads**: Every string enforces explicit `.size()` bounds matching `firebase-blueprint.json` (`targetLabel <= 500`, `sourceHtml <= 120000`, `remediatedHtml <= 120000`, `summary <= 2000`, `beforeHtml/afterHtml <= 4000`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Audit Creation**: Unauthenticated client posts to `/audits/audit_1` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Audit Create**: User A sets `ownerId: "user_B"` -> `PERMISSION_DENIED`.
3. **Unverified Email Bypass**: Authenticated user with `email_verified: false` creates `/audits/audit_2` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A includes `"isAdmin": true` in `/users/{uid}` or `/audits/{id}` -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **ID Poisoning**: Document ID contains spaces or exceeds 128 chars -> `PERMISSION_DENIED` (`isValidId` rejects).
6. **Timestamp Forgery**: Client submits `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **Orphaned Issue Creation**: User creates `/audits/nonexistent/issues/iss_1` -> `PERMISSION_DENIED` (`exists`/`get` on parent fails).
8. **Cross-Tenant Issue Write**: User B creates issue under User A's audit -> `PERMISSION_DENIED` (Master Gate rejects).
9. **Parent-ID Mismatch**: Issue under `/audits/audit_A/issues/iss_1` sets `auditId: "audit_B"` -> `PERMISSION_DENIED`.
10. **PII Directory Scraping**: Authenticated user queries `collection(db, "users")` (`list`) -> `PERMISSION_DENIED`.
11. **Wildcard Audit List Scraping**: Authenticated user queries `/audits` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED` (`resource.data.ownerId == request.auth.uid` enforces query filter).
12. **Terminal State Mutation**: User modifies `currentScore` or `status` on an audit whose existing `status == 'verified'` -> `PERMISSION_DENIED`.
