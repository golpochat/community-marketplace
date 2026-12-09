"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@community-marketplace/ui";
import { Menu } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { NavCategoriesDropdown } from "@/components/layout/nav-categories-dropdown";
import { UserMenuDropdown } from "@/components/layout/user-menu-dropdown";
import { NotificationBell } from "@/components/shared/notification-bell";
import { useAuth } from "@/hooks/use-auth";
import { useUserProfile } from "@/hooks/use-user-profile";
import { WEB_APP_ROUTES, isAuthLoginRoute, isAuthRegisterRoute } from "@/lib/rbac-routes";
import { getUserMenuItems, getUserNavLinks } from "@/lib/user-nav-routes";
import { authService } from "@/services/auth.service";

const NAV_LINK_CLASS =
  "relative rounded-lg px-3 py-2 text-[15px] font-medium text-foreground/75 transition-colors duration-150 hover:text-primary";

function isBuyRoute(pathname: string): boolean {
  return (
    pathname === WEB_APP_ROUTES.listings || pathname.startsWith("/listings/")
  );
}

function HeaderNavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        NAV_LINK_CLASS,
        active &&
          "font-semibold text-primary after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary",
      )}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const { user, session, isAuthenticated, clearUser, dashboardPath } =
    useAuth();
  const { profile } = useUserProfile();
  const onLoginPage = isAuthLoginRoute(pathname);
  const onRegisterPage = isAuthRegisterRoute(pathname);
  const onAuthPage = onLoginPage || onRegisterPage;
  // Keep guest chrome on auth routes even after setAuth, until hard navigation leaves.
  const hasAuthState = !onAuthPage && (isAuthenticated || !!user);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks =
    user && dashboardPath ? getUserNavLinks(user.role, dashboardPath) : null;
  const menuItems =
    user && dashboardPath ? getUserMenuItems(user.role, dashboardPath) : [];
  const menuUser = user
    ? {
        ...user,
        displayName: profile?.displayName ?? user.displayName,
        avatarUrl: profile?.avatarUrl ?? user.avatarUrl,
      }
    : null;
  const notificationsHref =
    user?.role === "SUPER_ADMIN"
      ? "/super-admin/notifications"
      : user?.role === "ADMIN"
        ? "/admin/notifications"
        : WEB_APP_ROUTES.accountNotifications;

  const guestSellHref = WEB_APP_ROUTES.accountSelling;
  const memberListHref = navLinks?.sellItem ?? WEB_APP_ROUTES.accountListingsCreate;
  const showMemberListCta =
    hasAuthState &&
    !!user &&
    (user.role === "MEMBER" || user.role === "BUYER" || user.role === "SELLER");
  const buyActive = isBuyRoute(pathname);

  async function handleSignOut() {
    try {
      if (session?.refreshToken || session?.sessionId) {
        await authService.logout({
          refreshToken: session.refreshToken,
          sessionId: session.sessionId,
        });
      }
    } catch {
      // Clear local session even if the API logout fails
    } finally {
      clearUser();
      window.location.href = WEB_APP_ROUTES.login;
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 shadow-brand-sm backdrop-blur-lg">
        <div className="mx-auto flex h-[4.75rem] max-w-6xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-1 lg:gap-3">
            <Logo size="nav" />
            <div className="hidden md:block">
              <NavCategoriesDropdown />
            </div>
            <nav
              className="ml-1 hidden items-center gap-0.5 md:flex"
              aria-label="Primary navigation"
            >
              <HeaderNavLink href={WEB_APP_ROUTES.listings} active={buyActive}>
                Buy
              </HeaderNavLink>
              {!hasAuthState ? (
                <HeaderNavLink href={guestSellHref} active={false}>
                  Sell
                </HeaderNavLink>
              ) : null}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {hasAuthState && user?.role ? (
              <NotificationBell
                href={notificationsHref}
                variant="site"
                className="hidden sm:inline-flex md:hidden"
              />
            ) : null}
            <div className="hidden shrink-0 items-center gap-3 md:flex">
              {hasAuthState && user && navLinks && menuUser ? (
                <>
                  {user.role ? (
                    <NotificationBell href={notificationsHref} variant="site" />
                  ) : null}
                  <UserMenuDropdown
                    user={menuUser}
                    menuItems={menuItems}
                    onSignOut={handleSignOut}
                  />
                </>
              ) : (
                <>
                  <Link
                    href={WEB_APP_ROUTES.login}
                    className={cn(
                      NAV_LINK_CLASS,
                      onLoginPage &&
                        "font-semibold text-primary after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary",
                    )}
                    aria-current={onLoginPage ? "page" : undefined}
                  >
                    Sign in
                  </Link>
                  <Link href={WEB_APP_ROUTES.register}>
                    <span
                      className={cn(
                        "btn-brand-accent inline-flex h-10 items-center px-5",
                        onRegisterPage && "ring-2 ring-primary/30 ring-offset-2",
                      )}
                    >
                      Join free
                    </span>
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-foreground/80 transition-colors duration-150 hover:bg-muted md:hidden"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        isAuthenticated={hasAuthState}
        userDisplayName={user?.displayName ?? user?.email ?? undefined}
        navLinks={navLinks}
        menuItems={menuItems}
        sellHref={hasAuthState ? memberListHref : guestSellHref}
        showSellCta={!hasAuthState || showMemberListCta}
        sellCtaLabel={showMemberListCta ? "List an item" : "Sell"}
        onSignOut={handleSignOut}
      />
    </>
  );
}
