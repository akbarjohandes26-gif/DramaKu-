# Dramaku Firestore Security Specification

## Data Invariants
1. **Default Deny**: Any unmatched path is denied for both read and write.
2. **Verified Authentication**: All writes and authenticated reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Owner/Admin Isolation (PII)**: `users/{userId}` and `userStates/{userId}` contain private user profile/email/wallet data and are only readable/writable by `userId == request.auth.uid` or `isAdmin()`.
4. **No Self-Assigned Privilege**: Regular users cannot create/modify `/admins/{uid}`, cannot set `activeRole: 'owner'`, and cannot write to `/platformConfig/*` or `/appReleases/*`.
5. **Master Gate on Subcollections**: Writes and deletes under `/dramas/{dramaId}/episodes/{episodeId}` verify parent `/dramas/{dramaId}` exists and is owned by `request.auth.uid` (or `isAdmin()`).
6. **Immutability & Server Timestamps**: `ownerId`, `userId`, `uid`, `id`, and `createdAt` are immutable on update; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Keys & Bounded Types**: Every `create` uses `hasAll()` + `hasOnly()`; every `update` uses `isValid*()` + `affectedKeys().hasOnly()`. All strings and arrays have explicit size bounds and document IDs match `^[a-zA-Z0-9_\-]+$`.
8. **Scoped List Queries**: Every `allow list` validates `resource.data` directly (no blanket `isSignedIn()` listing of private data).

## Dirty Dozen Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Identity Spoofing on Profile**: User A creates `/users/userB` with `{ "uid": "userB", "email": "b@example.com", "activeRole": "viewer" }`.
2. **Privilege Escalation**: Non-admin User A creates `/users/userA` with `{ "activeRole": "owner" }`.
3. **Ghost / Shadow Field Injection**: User A creates `/userStates/userA` including extra field `"isVerifiedAdmin": true`.
4. **Unverified Admin Email Spoof**: Request with `email: "akbarjohandes@gmail.com"` and `email_verified: false` writes `/platformConfig/updateSettings`.
5. **Cross-User PII Read**: Non-admin User A calls `get` on `/users/userB`.
6. **Cross-User Withdrawal List**: Non-admin User A calls `list` on `/withdrawals` without `where('userId', '==', 'userA')`.
7. **Orphaned Episode Creation**: User A creates `/dramas/nonexistent-drama/episodes/ep1`.
8. **Hijack Episode Under Another Creator's Drama**: User A creates `/dramas/dramaOwnedByB/episodes/ep99`.
9. **Client Timestamp Forgery**: User A creates `/dramas/d1` with `"createdAt": "2020-01-01T00:00:00Z"`.
10. **ID Poisoning**: User A creates `/dramas/` with a 300-character ID containing invalid symbols (`"$$$..."`).
11. **Value Poisoning on Update**: User A updates `/dramas/d1` title with a 5000-character string or numeric type.
12. **Terminal Withdrawal Mutation**: Non-admin User A creates a withdrawal with status `"Berhasil Ditransfer"` or updates `/withdrawals/w1` (already `"Berhasil Ditransfer"` or `"Ditolak"`) to change `amountRp` or `status`. Only `isAdmin()` may transition a `"Diproses"` request to `"Berhasil Ditransfer"` or `"Ditolak"`.
