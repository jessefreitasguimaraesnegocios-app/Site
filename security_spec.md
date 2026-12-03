# Security Specification — C&C Transportation Firestore Rules

## 1. Data Invariants
1. Customer reservation requests (`booking_requests`) may be submitted by unauthenticated visitors without creating an account, but MUST default to `status == 'pending_review'`, `source in ['web_booking', 'web_quote']`, and MUST never allow public `get`, `list`, `update`, or `delete` (strict PII protection).
2. Shareable customer quotes (`public_quotes/{shareToken}`) exclude email/phone/street PII, deny `list` queries, allow single-doc `get` by exact `shareToken`, and allow public `update` ONLY to transition `status` from `'sent'` to `'accepted'` or `'declined'` while updating `updatedAt == request.time`.
3. Customer CRM (`customers`), internal `quotes`, `payments`, `expenses`, `drivers`, `affiliates`, `contact_messages`, and `admins` are strictly accessible only to verified administrators (`isAdmin()`).
4. Fleet vehicles (`vehicles`) are publicly readable only when `active == true`; admins can read and manage all vehicles.
5. Customer reviews (`reviews`) can be created publicly with `approved == false`, and only `approved == true` reviews are publicly readable.
6. Notification logs (`notification_logs`) only permit public creation for `eventType in ['new_booking', 'new_quote']` with `read == false` and `createdAt == request.time`.
7. All timestamps (`createdAt`, `updatedAt`) on writes must equal `request.time`. All document IDs are hardened via `isValidId()`.

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated `list` on `/booking_requests` -> DENIED (blocks PII scraping).
2. Unauthenticated `get` on `/customers/cust-1` -> DENIED.
3. Unauthenticated `create` on `/booking_requests` with `status: 'confirmed'` (status shortcutting) -> DENIED.
4. Unauthenticated `create` on `/booking_requests` with injected ghost field `adminApproved: true` -> DENIED.
5. Unauthenticated `create` on `/booking_requests` with oversized `specialInstructions` (> 1500 chars) -> DENIED.
6. Unauthenticated `create` on `/booking_requests` with forged `createdAt` not matching `request.time` -> DENIED.
7. Unauthenticated `list` on `/public_quotes` -> DENIED (prevents token enumeration).
8. Unauthenticated `update` on `/public_quotes/tok123` attempting to alter `totalCents` -> DENIED.
9. Unauthenticated `update` on `/public_quotes/tok123` attempting to modify an already `'accepted'` quote -> DENIED (terminal lock).
10. Unauthenticated `create` on `/reviews` with `approved: true` -> DENIED (prevents self-approval).
11. Unauthenticated `read` on `/reviews` where `approved == false` -> DENIED.
12. Authenticated non-admin user with `email_verified: false` claiming admin email -> DENIED.
