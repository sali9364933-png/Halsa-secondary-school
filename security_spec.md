# Security Specification — Halsa Secondary School

## 1. Data Invariants
1. Public visitors can only read (`get` / `list`) documents where `isPublished == true` (for `notices`, `activities`, `events`, `gallery`, `examRoutines`, `examResults`), public school info (`/settings/schoolInfo`), and public taxonomy (`/categories`).
2. Public visitors can never read `contactMessages`, `admissionApplications`, or `admins` (PII isolation).
3. All write operations on CMS collections (`settings`, `categories`, `notices`, `activities`, `events`, `gallery`, `examRoutines`, `examResults`, `admins`) require `request.auth != null`, `request.auth.token.email_verified == true`, and verified Admin authorization (`isAdmin()`).
4. Document IDs on single-document operations must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. Immutable fields (`createdAt`, `authorId` / `createdBy`) cannot be changed during updates; `createdAt` must equal `request.time` on creation and `updatedAt` must equal `request.time` on mutation.
6. Public `contactMessages` and `admissionApplications` creation enforces initial status (`unread` / `pending`), strict field lengths, `keys().hasOnly(...)`, and `createdAt == request.time`.
7. Bounded list validation: `scheduleRows` on `examRoutines` is capped at 30 items and `studentRows` on `examResults` is capped at 100 items, containing no private contact PII.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated Notice Create**: Public user attempts `addDoc(collection(db, 'notices'), ...)` -> Denied.
2. **Unverified Email Admin Spoof**: User with `email: 'asbcompany24@gmail.com'` and `email_verified: false` attempts write -> Denied.
3. **Draft Notice Read by Public**: Unauthenticated visitor executes `getDoc(doc(db, 'notices', 'draft-1'))` where `isPublished == false` -> Denied.
4. **Blanket Draft List by Public**: Unauthenticated visitor queries `notices` without `where('isPublished', '==', true)` -> Denied by `resource.data.isPublished == true`.
5. **Shadow Field Injection on Notice**: Admin attempts to include extra ghost field `isVerified: true` on `notices` -> Denied by `keys().hasOnly(...)`.
6. **Author Spoofing**: Admin attempts to set `authorId` to someone else's UID -> Denied by `incoming().authorId == request.auth.uid`.
7. **ID Poisoning**: Write to `/notices/bad..id!!` or 300-char ID -> Denied by `isValidId(noticeId)`.
8. **Timestamp Forgery**: Create notice with backdated `createdAt` instead of `request.time` -> Denied.
9. **Immortal Field Mutation**: Update notice attempting to alter `createdAt` or `authorId` -> Denied.
10. **Contact Message PII Scraping**: Non-admin authenticated user attempts `getDocs(collection(db, 'contactMessages'))` -> Denied.
11. **Contact Message Status Manipulation**: Public visitor submits contact message with `status: 'read'` -> Denied.
12. **Self-Assigned Admin Privilege Escalation**: Signed-in non-admin writes to `/admins/{ownUid}` -> Denied.
