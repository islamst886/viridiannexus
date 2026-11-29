/**
 * Strips non-digit characters from an email verification / recovery OTP input and caps length at 8 digits
 * (compatible with Supabase's 6-digit default and 6-to-8-digit Email OTP settings).
 */
export function normalizeAuthOtpCode(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(0, 8);
}

/**
 * Returns true when a normalized OTP contains between 6 and 8 numeric digits.
 */
export function isValidAuthOtpCode(code: string): boolean {
  const normalized = normalizeAuthOtpCode(code);
  return /^\d{6,8}$/.test(normalized);
}
