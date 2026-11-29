import { isPrivilegedRole } from './sessionManager';

export const BOOKING_ELIGIBILITY_MESSAGES = {
  SELF_BOOKING_BLOCKED: 'Admin and Super Admin accounts cannot create bookings for themselves.',
  TARGET_ADMIN_BLOCKED:
    'Bookings cannot be created for Admin or Super Admin accounts. Please select a standard client account.',
  REQUEST_FOR_ADMIN_BLOCKED:
    'Booking requests cannot be submitted by or for Admin or Super Admin accounts.',
} as const;

export interface BookingEligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Normalizes an email address for case-insensitive trimmed matching.
 */
export function normalizeEmailForMatch(email: string | null | undefined): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Returns true if the given role is blocked from booking or receiving a booking.
 */
export function isBookingRestrictedRole(role: string | null | undefined): boolean {
  return isPrivilegedRole(role);
}

/**
 * Validates whether the currently signed-in actor is permitted to submit a self-service booking request.
 */
export function validateSelfBookingActor(
  actorRole: string | null | undefined
): BookingEligibilityResult {
  if (isBookingRestrictedRole(actorRole)) {
    return {
      eligible: false,
      reason: BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED,
    };
  }
  return { eligible: true };
}

/**
 * Validates whether a target user account/email can receive a booking created in the admin portal.
 */
export function validateAdminBookingTarget(params: {
  actorUid?: string | null;
  actorEmail?: string | null;
  targetUid?: string | null;
  targetRole?: string | null;
  targetEmail?: string | null;
  enteredClientEmail?: string | null;
  privilegedEmailMatch?: boolean;
}): BookingEligibilityResult {
  const {
    actorUid,
    actorEmail,
    targetUid,
    targetRole,
    targetEmail,
    enteredClientEmail,
    privilegedEmailMatch = false,
  } = params;

  if (actorUid && targetUid && actorUid === targetUid) {
    return {
      eligible: false,
      reason: BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED,
    };
  }

  const normalizedActorEmail = normalizeEmailForMatch(actorEmail);
  const normalizedTargetEmail = normalizeEmailForMatch(targetEmail);
  const normalizedEnteredEmail = normalizeEmailForMatch(enteredClientEmail);

  if (
    normalizedActorEmail &&
    ((normalizedTargetEmail && normalizedTargetEmail === normalizedActorEmail) ||
      (normalizedEnteredEmail && normalizedEnteredEmail === normalizedActorEmail))
  ) {
    return {
      eligible: false,
      reason: BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED,
    };
  }

  if (isBookingRestrictedRole(targetRole) || privilegedEmailMatch) {
    return {
      eligible: false,
      reason: BOOKING_ELIGIBILITY_MESSAGES.TARGET_ADMIN_BLOCKED,
    };
  }

  return { eligible: true };
}

/**
 * Determines whether a live availability refresh should reconcile/clear currently selected
 * units or parking spots, skipping stale or self-echo updates while submitting.
 */
export function shouldReconcileLiveSelection(params: {
  isMounted: boolean;
  isSubmitting: boolean;
  hasSubmitted: boolean;
  currentPropertyId: string;
  snapshotPropertyId: string;
}): boolean {
  const { isMounted, isSubmitting, hasSubmitted, currentPropertyId, snapshotPropertyId } = params;
  return (
    isMounted &&
    !isSubmitting &&
    !hasSubmitted &&
    Boolean(currentPropertyId) &&
    currentPropertyId === snapshotPropertyId
  );
}
