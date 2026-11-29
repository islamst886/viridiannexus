import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BOOKING_ELIGIBILITY_MESSAGES,
  isBookingRestrictedRole,
  shouldReconcileLiveSelection,
  validateAdminBookingTarget,
  validateSelfBookingActor,
} from '../../src/utils/bookingEligibility';

describe('Booking Eligibility & Live Selection Reconciliation', () => {
  describe('isBookingRestrictedRole', () => {
    it('flags admin and super_admin roles regardless of casing or whitespace', () => {
      expect(isBookingRestrictedRole('admin')).toBe(true);
      expect(isBookingRestrictedRole('super_admin')).toBe(true);
      expect(isBookingRestrictedRole('  ADMIN  ')).toBe(true);
      expect(isBookingRestrictedRole('Super_Admin')).toBe(true);
    });

    it('allows standard user and empty roles', () => {
      expect(isBookingRestrictedRole('user')).toBe(false);
      expect(isBookingRestrictedRole('')).toBe(false);
      expect(isBookingRestrictedRole(null)).toBe(false);
      expect(isBookingRestrictedRole(undefined)).toBe(false);
    });
  });

  describe('validateSelfBookingActor', () => {
    it('blocks admin and super_admin from creating bookings for themselves', () => {
      const adminRes = validateSelfBookingActor('admin');
      expect(adminRes.eligible).toBe(false);
      expect(adminRes.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED);

      const superAdminRes = validateSelfBookingActor('super_admin');
      expect(superAdminRes.eligible).toBe(false);
      expect(superAdminRes.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED);
    });

    it('permits standard clients and unauthenticated visitors to submit booking requests', () => {
      expect(validateSelfBookingActor('user')).toEqual({ eligible: true });
      expect(validateSelfBookingActor(null)).toEqual({ eligible: true });
      expect(validateSelfBookingActor(undefined)).toEqual({ eligible: true });
    });
  });

  describe('validateAdminBookingTarget', () => {
    it('blocks linking the logged-in admin or super_admin to a booking by UID', () => {
      const res = validateAdminBookingTarget({
        actorUid: 'admin-1',
        actorEmail: 'boss@viridiannexus.com',
        targetUid: 'admin-1',
        targetRole: 'user',
        targetEmail: 'other@example.com',
      });
      expect(res.eligible).toBe(false);
      expect(res.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED);
    });

    it('blocks booking when entered or target email matches actor email case-insensitively', () => {
      const targetEmailMatch = validateAdminBookingTarget({
        actorUid: 'admin-1',
        actorEmail: 'Admin@ViridianNexus.com',
        targetUid: 'client-2',
        targetEmail: ' admin@viridiannexus.com ',
      });
      expect(targetEmailMatch.eligible).toBe(false);
      expect(targetEmailMatch.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED);

      const enteredEmailMatch = validateAdminBookingTarget({
        actorUid: 'admin-1',
        actorEmail: 'admin@viridiannexus.com',
        targetUid: 'client-2',
        targetRole: 'user',
        enteredClientEmail: ' ADMIN@viridiannexus.com ',
      });
      expect(enteredEmailMatch.eligible).toBe(false);
      expect(enteredEmailMatch.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.SELF_BOOKING_BLOCKED);
    });

    it('blocks booking for any admin or super_admin account by role or matching email', () => {
      const otherAdmin = validateAdminBookingTarget({
        actorUid: 'super-1',
        actorEmail: 'super@viridiannexus.com',
        targetUid: 'admin-2',
        targetRole: 'admin',
        targetEmail: 'staff@viridiannexus.com',
      });
      expect(otherAdmin.eligible).toBe(false);
      expect(otherAdmin.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.TARGET_ADMIN_BLOCKED);

      const otherSuperAdmin = validateAdminBookingTarget({
        actorUid: 'admin-1',
        actorEmail: 'staff@viridiannexus.com',
        targetUid: 'super-1',
        targetRole: 'super_admin',
        targetEmail: 'super@viridiannexus.com',
      });
      expect(otherSuperAdmin.eligible).toBe(false);
      expect(otherSuperAdmin.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.TARGET_ADMIN_BLOCKED);

      const manualPrivilegedEmail = validateAdminBookingTarget({
        actorUid: 'admin-1',
        actorEmail: 'staff@viridiannexus.com',
        targetUid: 'client-1',
        targetRole: 'user',
        targetEmail: 'client@example.com',
        enteredClientEmail: 'super@viridiannexus.com',
        privilegedEmailMatch: true,
      });
      expect(manualPrivilegedEmail.eligible).toBe(false);
      expect(manualPrivilegedEmail.reason).toBe(BOOKING_ELIGIBILITY_MESSAGES.TARGET_ADMIN_BLOCKED);
    });

    it('allows booking creation for a standard client user', () => {
      const res = validateAdminBookingTarget({
        actorUid: 'super-1',
        actorEmail: 'super@viridiannexus.com',
        targetUid: 'client-1',
        targetRole: 'user',
        targetEmail: 'client@example.com',
        enteredClientEmail: 'client@example.com',
        privilegedEmailMatch: false,
      });
      expect(res).toEqual({ eligible: true });
    });
  });

  describe('shouldReconcileLiveSelection', () => {
    it('returns false while submitting or after submission to prevent self-echo clearing', () => {
      expect(
        shouldReconcileLiveSelection({
          isMounted: true,
          isSubmitting: true,
          hasSubmitted: false,
          currentPropertyId: 'prop-1',
          snapshotPropertyId: 'prop-1',
        })
      ).toBe(false);

      expect(
        shouldReconcileLiveSelection({
          isMounted: true,
          isSubmitting: false,
          hasSubmitted: true,
          currentPropertyId: 'prop-1',
          snapshotPropertyId: 'prop-1',
        })
      ).toBe(false);
    });

    it('returns false when unmounted or when property selection changed mid-flight', () => {
      expect(
        shouldReconcileLiveSelection({
          isMounted: false,
          isSubmitting: false,
          hasSubmitted: false,
          currentPropertyId: 'prop-1',
          snapshotPropertyId: 'prop-1',
        })
      ).toBe(false);

      expect(
        shouldReconcileLiveSelection({
          isMounted: true,
          isSubmitting: false,
          hasSubmitted: false,
          currentPropertyId: 'prop-2',
          snapshotPropertyId: 'prop-1',
        })
      ).toBe(false);
    });

    it('returns true for active matching selections while idle', () => {
      expect(
        shouldReconcileLiveSelection({
          isMounted: true,
          isSubmitting: false,
          hasSubmitted: false,
          currentPropertyId: 'prop-1',
          snapshotPropertyId: 'prop-1',
        })
      ).toBe(true);
    });
  });

  describe('Database Schema Enforcement (supabase_schema.sql)', () => {
    it('restricts booking_requests inserts and enforces admin/super_admin eligibility via triggers', () => {
      const schemaSql = readFileSync(resolve(process.cwd(), 'supabase_schema.sql'), 'utf8');

      expect(schemaSql).toContain(
        'CREATE POLICY "booking_requests_insert" ON public.booking_requests FOR INSERT WITH CHECK (NOT public.is_admin());'
      );
      expect(schemaSql).toContain('CREATE OR REPLACE FUNCTION public.enforce_booking_client_eligibility()');
      expect(schemaSql).toContain('CREATE TRIGGER trg_enforce_booking_client_eligibility');
      expect(schemaSql).toContain('CREATE TRIGGER trg_enforce_booking_request_client_eligibility');
    });
  });
});
