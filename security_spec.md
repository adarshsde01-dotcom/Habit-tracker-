# Habit Tracker Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}/...` and requires `ownerId == request.auth.uid == userId`.
2. All single-document operations (`get`, `create`, `update`, `delete`) verify `isValidId()` matching `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
3. All write operations require verified email (`request.auth.token.email_verified == true`).
4. Every entity validation helper enforces strict key allowlists (`hasAll` + `hasOnly`), exact types, string `.size()` bounds, numeric range bounds, enum checks, and regex guards.
5. `ownerId` and `createdAt` are immutable after creation.
6. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
7. `allow list` rules explicitly verify `isOwner(userId) && resource.data.ownerId == request.auth.uid` — never delegating filtering solely to the client.
8. Catch-all default deny `match /{document=**} { allow read, write: if false; }` sits at the top of the database rules.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B attempts `get /users/userA/tasks/task1` -> DENIED (`!isOwner(userId)`).
2. **Cross-Tenant List**: User B attempts `list /users/userA/transactions` -> DENIED (`!isOwner(userId)`).
3. **Spoofed Owner on Create**: User A writes `/users/userA/tasks/t1` with `ownerId: "userB"` -> DENIED (`ownerId == request.auth.uid`).
4. **Unverified Email Write**: User A with `email_verified: false` creates a task -> DENIED (`isEmailVerified()`).
5. **Shadow Ghost Field**: User A creates a task containing `isAdmin: true` -> DENIED (`keys().hasOnly(...)`).
6. **Immutable Owner Tamper**: User A updates a task changing `ownerId` -> DENIED (`affectedKeys().hasOnly(...)` + immutability).
7. **Timestamp Forgery**: User A creates a task with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED (`createdAt == request.time`).
8. **ID Poisoning**: User A writes `/users/userA/tasks/<200-char-junk-id>` -> DENIED (`isValidId(taskId)`).
9. **String Overflow (DoW)**: User A writes a task with a 5,000-char `description` -> DENIED (`description.size() <= 400`).
10. **Value Poisoning on Update**: User A updates `waterLogs/2026-12-31` with `glasses: 9999` or `"five"` -> DENIED (`isValidWaterLog`).
11. **Invalid Enum**: User A writes a transaction with `type: "crypto_scam"` -> DENIED (`type in ['income', 'expense', 'saving']`).
12. **Negative Finance Amount**: User A writes a transaction with `amount: -500` -> DENIED (`amount >= 0.01 && amount <= 1000000`).
