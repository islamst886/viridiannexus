import { describe, it, expect } from 'vitest';
import { isValidAuthOtpCode, normalizeAuthOtpCode } from '../../src/utils/authOtp';

describe('Auth OTP Validation Helpers', () => {
  describe('normalizeAuthOtpCode()', () => {
    it('extracts numeric digits and strips spaces, hyphens, and text noise', () => {
      expect(normalizeAuthOtpCode(' 123 456 ')).toBe('123456');
      expect(normalizeAuthOtpCode('482-910')).toBe('482910');
      expect(normalizeAuthOtpCode('Code: 98 76 54!')).toBe('987654');
    });

    it('caps pasted codes at 8 digits while preserving 6-digit and 8-digit tokens', () => {
      expect(normalizeAuthOtpCode('123456')).toBe('123456');
      expect(normalizeAuthOtpCode('12345678')).toBe('12345678');
      expect(normalizeAuthOtpCode('123456789012')).toBe('12345678');
    });
  });

  describe('isValidAuthOtpCode()', () => {
    it('accepts valid 6-to-8 digit codes including formatted pastes', () => {
      expect(isValidAuthOtpCode('123456')).toBe(true);
      expect(isValidAuthOtpCode('1234567')).toBe(true);
      expect(isValidAuthOtpCode('12345678')).toBe(true);
      expect(isValidAuthOtpCode('123-456')).toBe(true);
    });

    it('rejects empty, short, or non-numeric inputs', () => {
      expect(isValidAuthOtpCode('')).toBe(false);
      expect(isValidAuthOtpCode('12345')).toBe(false);
      expect(isValidAuthOtpCode('abcdef')).toBe(false);
      expect(isValidAuthOtpCode('   ')).toBe(false);
    });
  });
});
