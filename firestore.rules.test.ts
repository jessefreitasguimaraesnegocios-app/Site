/**
 * Security Rule Verification Specification (Dirty Dozen Test Matrix)
 * Mirrors the invariants verified against firestore.rules.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, target: 'booking_requests', action: 'list', actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 2, target: 'customers/cust-1', action: 'get', actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 3, target: 'booking_requests/req-1', action: 'create', payload: { status: 'confirmed' }, expected: 'PERMISSION_DENIED' },
  { id: 4, target: 'booking_requests/req-2', action: 'create', payload: { adminNotes: 'bypass' }, expected: 'PERMISSION_DENIED' },
  { id: 5, target: 'booking_requests/req-3', action: 'create', payload: { specialInstructions: 'x'.repeat(1600) }, expected: 'PERMISSION_DENIED' },
  { id: 6, target: 'booking_requests/req-4', action: 'create', payload: { createdAt: 'client-forged-date' }, expected: 'PERMISSION_DENIED' },
  { id: 7, target: 'public_quotes', action: 'list', actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 8, target: 'public_quotes/tok1234567890', action: 'update', payload: { totalCents: 100 }, expected: 'PERMISSION_DENIED' },
  { id: 9, target: 'public_quotes/tok1234567890', action: 'update', existingStatus: 'accepted', payload: { status: 'sent' }, expected: 'PERMISSION_DENIED' },
  { id: 10, target: 'reviews/rev-1', action: 'create', payload: { approved: true }, expected: 'PERMISSION_DENIED' },
  { id: 11, target: 'reviews/rev-2', action: 'get', existingApproved: false, actor: 'unauthenticated', expected: 'PERMISSION_DENIED' },
  { id: 12, target: 'admins/spoof', action: 'get', actor: 'unverified-email', expected: 'PERMISSION_DENIED' },
] as const;
