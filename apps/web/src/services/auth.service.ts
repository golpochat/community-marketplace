import type {
  CompleteRegistrationResponse,
  EmailActivationResponse,
  LoginResponse,
  OtpSentResponse,
  OtpVerifiedResponse,
  RegistrationAccountType,
  SellerRegistrationKind,
} from '@community-marketplace/types';
import { loginSchema } from '@community-marketplace/validation';

import { apiClient } from '@/lib/api-client';
import { WEB_API_ROUTES } from '@/lib/api-routes';

interface AuthCredentials {
  email: string;
  password: string;
}

export const authService = {
  async login(credentials: AuthCredentials): Promise<LoginResponse> {
    loginSchema.parse(credentials);
    const response = await apiClient<LoginResponse>(WEB_API_ROUTES.public.auth.login, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return response.data;
  },

  async sendOtp(phone: string): Promise<OtpSentResponse> {
    const response = await apiClient<OtpSentResponse>(WEB_API_ROUTES.public.auth.otpSend, {
      method: 'POST',
      body: JSON.stringify({ channel: 'phone', phone, purpose: 'register' }),
    });
    return response.data;
  },

  async verifyOtp(phone: string, code: string): Promise<OtpVerifiedResponse> {
    const response = await apiClient<OtpVerifiedResponse>(WEB_API_ROUTES.public.auth.otpVerify, {
      method: 'POST',
      body: JSON.stringify({ channel: 'phone', phone, code, purpose: 'register' }),
    });
    return response.data;
  },

  async completeRegistration(input: {
    name: string;
    email: string;
    /** Omit for email-first signup; required for phone-OTP registration path. */
    phoneVerificationToken?: string;
    accountType?: RegistrationAccountType;
    sellerKind?: SellerRegistrationKind;
  }): Promise<CompleteRegistrationResponse> {
    const response = await apiClient<CompleteRegistrationResponse>(
      WEB_API_ROUTES.public.auth.registerComplete,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
    return response.data;
  },

  async previewActivation(token: string) {
    const response = await apiClient<import('@community-marketplace/types').ActivationPreviewResponse>(
      WEB_API_ROUTES.public.auth.activatePreview,
      {
        method: 'POST',
        body: JSON.stringify({ token }),
      },
    );
    if (!response.data) {
      throw new Error('Invalid activation link');
    }
    return response.data;
  },

  async activateAccount(
    token: string,
    password: string,
    confirmPassword: string,
  ): Promise<EmailActivationResponse> {
    const response = await apiClient<EmailActivationResponse>(
      WEB_API_ROUTES.public.auth.activate,
      {
        method: 'POST',
        body: JSON.stringify({ token, password, confirmPassword }),
      },
    );
    return response.data;
  },

  async requestPasswordReset(email: string) {
    const response = await apiClient<import('@community-marketplace/types').ForgotPasswordResponse>(
      WEB_API_ROUTES.public.auth.passwordForgot,
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
    return response.data;
  },

  async previewPasswordReset(token: string) {
    const response = await apiClient<import('@community-marketplace/types').PasswordResetPreviewResponse>(
      WEB_API_ROUTES.public.auth.passwordResetPreview,
      {
        method: 'POST',
        body: JSON.stringify({ token }),
      },
    );
    if (!response.data) {
      throw new Error('Invalid password reset link');
    }
    return response.data;
  },

  async resetPassword(token: string, password: string, confirmPassword: string) {
    const response = await apiClient<import('@community-marketplace/types').PasswordResetResponse>(
      WEB_API_ROUTES.public.auth.passwordReset,
      {
        method: 'POST',
        body: JSON.stringify({ token, password, confirmPassword }),
      },
    );
    return response.data;
  },

  async changePassword(input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    const response = await apiClient<import('@community-marketplace/types').ChangePasswordResponse>(
      WEB_API_ROUTES.public.auth.passwordChange,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
    return response.data;
  },

  async previewAdminInvitation(token: string) {
    const response = await apiClient<{
      email: string;
      displayName: string;
      roleName: string;
      expired: boolean;
      alreadyAccepted: boolean;
    }>(WEB_API_ROUTES.public.auth.adminInvitePreview, {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (!response.data) {
      throw new Error('Invalid invitation');
    }
    return response.data;
  },

  async acceptAdminInvitation(token: string, password: string) {
    const response = await apiClient<import('@community-marketplace/types').AdminInvitationAcceptResponse>(
      WEB_API_ROUTES.public.auth.adminInviteAccept,
      {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      },
    );
    if (!response.data) {
      throw new Error('Failed to accept invitation');
    }
    return response.data;
  },

  async refresh(refreshToken?: string): Promise<LoginResponse> {
    const response = await apiClient<LoginResponse>(WEB_API_ROUTES.public.auth.refresh, {
      method: 'POST',
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
    return response.data;
  },

  async logout(session: { refreshToken?: string; sessionId?: string }): Promise<void> {
    await apiClient<{ loggedOut: boolean }>(WEB_API_ROUTES.public.auth.logout, {
      method: 'POST',
      body: JSON.stringify(session),
    });
  },
};
