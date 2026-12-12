'use client';

import { useEffect, useState } from 'react';

import { APP_SHORT_NAME } from '@community-marketplace/config';
import type { AdminQueueCounts, RbacRole } from '@community-marketplace/types';
import type { SidebarNavItem } from '@community-marketplace/ui-dashboard';
import {
  DashboardLayout as UIDashboardLayout,
  getDashboardRouteByRole,
  type DashboardThemeProp,
} from '@community-marketplace/ui-dashboard';

import { Logo } from '@/components/brand/logo';
import { NotificationBell } from '@/components/shared/notification-bell';
import { useAuth } from '@/hooks/use-auth';
import { useUserProfile } from '@/hooks/use-user-profile';
import { filterSidebarItems } from '@/lib/admin-sidebar';
import { adminService } from '@/services/admin.service';
import { authService } from '@/services/auth.service';

const PROFILE_HREF: Record<RbacRole, string> = {
  SUPER_ADMIN: '/super-admin/profile',
  ADMIN: '/admin/profile',
  MEMBER: '/account/profile',
  SELLER: '/account/profile',
  BUYER: '/account/profile',
};

const SETTINGS_HREF: Record<RbacRole, string | undefined> = {
  SUPER_ADMIN: '/super-admin/settings',
  ADMIN: '/admin/settings',
  MEMBER: '/account/settings',
  SELLER: '/account/settings',
  BUYER: '/account/settings',
};

const NOTIFICATIONS_HREF: Record<RbacRole, string> = {
  SUPER_ADMIN: '/super-admin/notifications',
  ADMIN: '/admin/notifications',
  MEMBER: '/account/notifications',
  SELLER: '/account/notifications',
  BUYER: '/account/notifications',
};

export interface WebDashboardLayoutProps {
  role: RbacRole;
  theme: DashboardThemeProp;
  children: React.ReactNode;
  sidebarItems?: SidebarNavItem[];
  verified?: boolean;
  verifyHref?: string;
}

export default function DashboardLayout({
  role,
  theme,
  children,
  sidebarItems: sidebarItemsProp,
  verified,
  verifyHref,
}: WebDashboardLayoutProps) {
  const { user, session, clearUser } = useAuth();
  const { profile, permissions } = useUserProfile();
  const [queueCounts, setQueueCounts] = useState<AdminQueueCounts | null>(null);

  useEffect(() => {
    if (sidebarItemsProp) return;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') return;

    let cancelled = false;

    async function loadCounts() {
      const counts = await adminService.getQueueCounts(
        role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN',
      );
      if (!cancelled) setQueueCounts(counts);
    }

    void loadCounts();
    const intervalId = window.setInterval(() => void loadCounts(), 60_000);
    const onFocus = () => void loadCounts();
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [role, sidebarItemsProp]);

  const sidebarItems =
    sidebarItemsProp ??
    (role === 'ADMIN' || role === 'SUPER_ADMIN'
      ? filterSidebarItems(role, permissions?.effective ?? [], queueCounts)
      : undefined);

  async function handleLogout() {
    try {
      if (session) {
        await authService.logout({
          refreshToken: session.refreshToken,
          sessionId: session.sessionId,
        });
      }
    } finally {
      clearUser();
      window.location.href = '/auth/login';
    }
  }

  return (
    <UIDashboardLayout
      role={role}
      theme={theme}
      brand={APP_SHORT_NAME}
      brandLogo={
        <Logo variant="light" size="footer" href={getDashboardRouteByRole(role)} />
      }
      brandLogoCollapsed={
        <Logo variant="icon" size="icon" href={getDashboardRouteByRole(role)} />
      }
      user={{
        name: profile?.displayName ?? user?.displayName,
        email: user?.email,
        avatarUrl: profile?.avatarUrl ?? user?.avatarUrl,
      }}
      profileHref={PROFILE_HREF[role]}
      settingsHref={SETTINGS_HREF[role]}
      onLogout={handleLogout}
      footerCopyright={`© ${new Date().getFullYear()} ${APP_SHORT_NAME}. All rights reserved.`}
      topbarActions={
        <NotificationBell href={NOTIFICATIONS_HREF[role]} />
      }
      sidebarItems={sidebarItems}
      verified={verified}
      verifyHref={verifyHref}
    >
      {children}
    </UIDashboardLayout>
  );
}
