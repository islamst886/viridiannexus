import React, { createContext, useContext, useState } from 'react';
import { toast } from 'react-toastify';
import { clearCachedAccessToken, supabase } from '../supabase';
import {
  beginAuthTransition,
  broadcastSessionLogout,
  clearAuthTransition,
  syncSessionMetaOnAuth,
} from '../utils/sessionManager';
import { normalizeExternalUrl } from '../utils/urlHelpers';
import { isValidAuthOtpCode, normalizeAuthOtpCode } from '../utils/authOtp';

export interface ProfileUpdatePayload {
  displayName?: string;
  email?: string;
  phone?: string;
  emergencyPhone?: string;
  nidType?: string;
  nid?: string;
  address?: string;
  avatar?: string;
}

export interface SignUpResult {
  user: unknown;
  session: unknown;
  needsEmailConfirmation: boolean;
}

export interface OtpVerifyResult {
  user: unknown;
  session: unknown;
}

export interface AuthContextValue {
  signIn: (email: string, password: string) => Promise<unknown>;
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<SignUpResult>;
  verifySignUpCode: (email: string, code: string) => Promise<OtpVerifyResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resetPasswordWithCode: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<OtpVerifyResult>;
  resendVerificationEmail: (emailOverride?: string) => Promise<boolean>;
  updateUserProfileData: (data: ProfileUpdatePayload) => Promise<boolean>;
  loading: boolean;
}

function buildAuthRedirectUrl(path: string): string {
  if (typeof window === 'undefined' || !window.location?.origin) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${window.location.origin.replace(/\/+$/, '')}${normalizedPath}`;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(false);

  const getFriendlyError = (error: unknown): string => {
    const message =
      error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
        ? error.message
        : '';
    if (!message) return 'An error occurred. Please try again.';

    const msg = message.toLowerCase();
    if (msg.includes('email already registered') || msg.includes('user already registered'))
      return 'An account with this email already exists.';
    if (msg.includes('invalid login credentials') || msg.includes('invalid email or password'))
      return 'Invalid email or password. Please try again.';
    if (msg.includes('email not confirmed'))
      return 'Please verify your email with the verification code before signing in.';
    if (msg.includes('token has expired') || msg.includes('otp_expired'))
      return 'That verification code has expired. Please request a new code.';
    if (msg.includes('invalid token') || msg.includes('invalid otp') || msg.includes('otp_disabled'))
      return 'Invalid verification code. Please double-check the digits and try again.';
    if (msg.includes('same_password') || msg.includes('different from the old password'))
      return 'Your new password must be different from your current password.';
    if (msg.includes('too many requests'))
      return 'Too many attempts. Please wait and try again.';
    if (msg.includes('network'))
      return 'Network error. Check your connection.';
    if (msg.includes('requires recent'))
      return 'This action requires recent authentication. Please sign out and sign back in.';
    return message;
  };

  // ── Sign In ────────────────────────────────────────────────────────────────
  const signIn = async (email: string, password: string): Promise<unknown> => {
    setLoading(true);
    beginAuthTransition();
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        clearAuthTransition();
        throw error;
      }
      syncSessionMetaOnAuth({ session: data.session, isExplicitLogin: true });
      return data;
    } catch (error) {
      clearAuthTransition();
      toast.error(getFriendlyError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // ── Sign Up ────────────────────────────────────────────────────────────────
  // Profile row is auto-created by the DB trigger handle_new_user — no manual insert needed.
  const signUp = async (
    email: string,
    password: string,
    name: string,
    phone = ''
  ): Promise<SignUpResult> => {
    setLoading(true);
    beginAuthTransition();
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: buildAuthRedirectUrl('/auth?verified=true'),
          data: {
            display_name: name.trim(),
            phone: phone.trim() || '',
          },
        },
      });
      if (error) {
        clearAuthTransition();
        throw error;
      }
      const needsEmailConfirmation = Boolean(data.user && !data.session);
      if (data.session) {
        syncSessionMetaOnAuth({ session: data.session, isExplicitLogin: true });
        toast.success('Welcome to Viridian Nexus Development Ltd.!');
      } else {
        clearAuthTransition();
        toast.info('Account created! Enter the verification code sent to your email.');
      }
      return {
        user: data.user,
        session: data.session,
        needsEmailConfirmation,
      };
    } catch (error) {
      clearAuthTransition();
      toast.error(getFriendlyError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // ── Verify Sign Up OTP Code ────────────────────────────────────────────────
  const verifySignUpCode = async (email: string, code: string): Promise<OtpVerifyResult> => {
    const cleanEmail = email.trim();
    const cleanCode = normalizeAuthOtpCode(code);
    if (!cleanEmail || !isValidAuthOtpCode(cleanCode)) {
      const validationErr = new Error('Please enter the 6-to-8 digit verification code.');
      toast.error(validationErr.message);
      throw validationErr;
    }

    setLoading(true);
    beginAuthTransition();
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: 'signup',
      });
      if (error) {
        clearAuthTransition();
        throw error;
      }
      if (data.session) {
        syncSessionMetaOnAuth({ session: data.session, isExplicitLogin: true });
      } else {
        clearAuthTransition();
      }
      toast.success('Email verified! Welcome to Viridian Nexus Development Ltd.');
      return {
        user: data.user,
        session: data.session,
      };
    } catch (error) {
      clearAuthTransition();
      toast.error(getFriendlyError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // ── Sign Out ───────────────────────────────────────────────────────────────
  const signOut = async (): Promise<void> => {
    clearAuthTransition();
    clearCachedAccessToken();
    broadcastSessionLogout('manual');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        await supabase.auth.signOut({ scope: 'local' });
      }
      toast.success('You have been signed out.');
    } catch (error) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      toast.error('Failed to sign out.');
      throw error;
    }
  };

  // ── Reset Password (OTP Code) ──────────────────────────────────────────────
  const resetPassword = async (email: string): Promise<void> => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) throw error;
      toast.success('A password reset code has been sent to your email. Please check your inbox.');
    } catch (error) {
      toast.error(getFriendlyError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // ── Complete Password Reset Using OTP Code ─────────────────────────────────
  const resetPasswordWithCode = async (
    email: string,
    code: string,
    newPassword: string
  ): Promise<OtpVerifyResult> => {
    const cleanEmail = email.trim();
    const cleanCode = normalizeAuthOtpCode(code);
    if (!cleanEmail || !isValidAuthOtpCode(cleanCode)) {
      const validationErr = new Error('Please enter the 6-to-8 digit reset code from your email.');
      toast.error(validationErr.message);
      throw validationErr;
    }
    if (!newPassword || newPassword.length < 6) {
      const passwordErr = new Error('New password must be at least 6 characters.');
      toast.error(passwordErr.message);
      throw passwordErr;
    }

    setLoading(true);
    beginAuthTransition();
    try {
      const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanCode,
        type: 'recovery',
      });
      if (otpErr) {
        clearAuthTransition();
        throw otpErr;
      }

      const { data: updateData, error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        clearAuthTransition();
        throw updateErr;
      }

      const activeSession = otpData.session;
      if (activeSession) {
        syncSessionMetaOnAuth({ session: activeSession, isExplicitLogin: true });
      } else {
        clearAuthTransition();
      }
      toast.success('Password updated successfully! Signing you into your portal...');
      return {
        user: updateData.user ?? otpData.user,
        session: activeSession,
      };
    } catch (error) {
      clearAuthTransition();
      toast.error(getFriendlyError(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // ── Resend Verification Code ───────────────────────────────────────────────
  const resendVerificationEmail = async (emailOverride?: string): Promise<boolean> => {
    try {
      let targetEmail = typeof emailOverride === 'string' ? emailOverride.trim() : '';
      if (!targetEmail) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user || !user.email) {
          toast.error('Please enter your email address first.');
          return false;
        }
        if (user.email_confirmed_at) {
          toast.info('Your email is already verified.');
          return false;
        }
        targetEmail = user.email;
      }
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
      });
      if (error) throw error;
      toast.success('A fresh verification code has been sent to your email.');
      return true;
    } catch (err) {
      const msg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : '';
      const lower = msg.toLowerCase();
      if (
        lower.includes('too many') ||
        lower.includes('rate limit') ||
        lower.includes('security purposes')
      ) {
        toast.warning('Too many verification requests. Please wait a minute and try again.');
      } else {
        toast.error(msg || 'Failed to send verification code.');
      }
      return false;
    }
  };

  // ── Update Profile ─────────────────────────────────────────────────────────
  const updateUserProfileData = async (data: ProfileUpdatePayload): Promise<boolean> => {
    setLoading(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('No authenticated user found.');

      const authMeta: { display_name?: string } = {};
      if (data.displayName !== undefined) authMeta.display_name = data.displayName;
      if (Object.keys(authMeta).length > 0) {
        const { error: metaErr } = await supabase.auth.updateUser({ data: authMeta });
        if (metaErr) throw metaErr;
      }

      const docUpdates: ProfileUpdatePayload = { ...data };
      if (data.email && data.email.trim().toLowerCase() !== user.email?.toLowerCase()) {
        const { error: emailErr } = await supabase.auth.updateUser(
          { email: data.email.trim() },
          { emailRedirectTo: buildAuthRedirectUrl('/dashboard') }
        );
        if (emailErr) {
          toast.warning('Email change requires verification. Check your new email inbox.');
          delete docUpdates.email;
        } else {
          toast.info('A verification link has been sent to your new email.');
        }
      }

      const profileUpdate: {
        updated_at: string;
        display_name?: string;
        email?: string;
        phone?: string;
        emergency_phone?: string;
        nid_type?: string;
        nid?: string;
        address?: string;
        avatar?: string;
      } = { updated_at: new Date().toISOString() };

      if (docUpdates.displayName !== undefined) profileUpdate.display_name = docUpdates.displayName;
      if (docUpdates.email !== undefined) profileUpdate.email = docUpdates.email;
      if (docUpdates.phone !== undefined) profileUpdate.phone = docUpdates.phone;
      if (docUpdates.emergencyPhone !== undefined) {
        profileUpdate.emergency_phone = docUpdates.emergencyPhone;
      }
      if (docUpdates.nidType !== undefined) profileUpdate.nid_type = docUpdates.nidType;
      if (docUpdates.nid !== undefined) profileUpdate.nid = docUpdates.nid;
      if (docUpdates.address !== undefined) profileUpdate.address = docUpdates.address;
      if (docUpdates.avatar !== undefined) {
        const trimmedAvatar = docUpdates.avatar.trim();
        if (trimmedAvatar) {
          const safeAvatar = normalizeExternalUrl(trimmedAvatar);
          if (!safeAvatar) {
            throw new Error('Invalid avatar URL. Please use a valid http(s) URL.');
          }
          profileUpdate.avatar = safeAvatar;
        } else {
          profileUpdate.avatar = '';
        }
      }

      const { error: profileErr } = await supabase
        .from('profiles')
        .update(profileUpdate)
        .eq('id', user.id);
      if (profileErr) throw profileErr;

      toast.success('Profile updated successfully!');
      return true;
    } catch (err) {
      console.error('Profile update error:', err);
      toast.error(getFriendlyError(err) || 'Failed to update profile.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        signIn,
        signUp,
        verifySignUpCode,
        signOut,
        resetPassword,
        resetPasswordWithCode,
        resendVerificationEmail,
        updateUserProfileData,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
