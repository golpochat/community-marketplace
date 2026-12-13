export { DashboardLayout, default as defaultDashboardLayout } from './layouts/DashboardLayout';
export type { DashboardLayoutProps } from './layouts/DashboardLayout';

export { Sidebar, DashboardSidebar } from './sidebar/Sidebar';
export type { SidebarProps, DashboardSidebarProps } from './sidebar/Sidebar';

export { SidebarItem } from './sidebar/SidebarItem';
export type { SidebarItemProps } from './sidebar/SidebarItem';

export { SidebarBadge } from './sidebar/SidebarBadge';

export { Topbar, DashboardTopbar } from './topbar/Topbar';
export type { TopbarProps, DashboardTopbarProps } from './topbar/Topbar';

export { FooterBar } from './footer/FooterBar';
export type { FooterBarProps } from './footer/FooterBar';

export { ThemeProvider, DashboardThemeProvider } from './theme/ThemeProvider';
export type { DashboardThemeProviderProps } from './theme/ThemeProvider';

export {
  superAdminTheme,
  adminTheme,
  sellerTheme,
  buyerTheme,
  resolveThemeToken,
  getThemeDefinition,
  getThemeByRole,
  getThemeClassName,
  resolveDashboardThemeAttribute,
} from './theme/theme-tokens';
export type {
  DashboardTheme,
  DashboardThemeId,
  DashboardThemeVariant,
  DashboardThemeProp,
  DashboardThemeToken,
  RoleThemeDefinition,
} from './theme/theme-tokens';

export {
  SUPER_ADMIN_SIDEBAR,
  ADMIN_SIDEBAR,
  SELLER_SIDEBAR,
  BUYER_SIDEBAR,
  ACCOUNT_SIDEBAR,
} from './sidebar/sidebar-config';
export type { SidebarNavItem, SidebarNavChildItem } from './sidebar/sidebar-config';
export { SELLER_VERIFICATION_SIDEBAR_CHILDREN } from './sidebar/sidebar-config';
export {
  LISTINGS_SIDEBAR_CHILDREN,
  TRUST_SAFETY_SIDEBAR_CHILDREN,
  FINANCE_SIDEBAR_CHILDREN,
} from './sidebar/sidebar-config';

export { PageHeader } from './ui/PageHeader';
export type { PageHeaderProps } from './ui/PageHeader';

export { Card, DashboardCard } from './ui/Card';
export type { CardProps, DashboardCardProps } from './ui/Card';

export { ProfileDropdown } from './ui/ProfileDropdown';
export type { ProfileDropdownProps, ProfileDropdownUser } from './ui/ProfileDropdown';

export { NotificationBell } from './ui/NotificationBell';
export type { NotificationBellProps } from './ui/NotificationBell';

export { TopbarIconButton } from './ui/TopbarIconButton';
export type { TopbarIconButtonProps } from './ui/TopbarIconButton';

export { Tooltip } from './ui/Tooltip';
export type { TooltipProps, TooltipSide } from './ui/Tooltip';

export { IconActionButton, IconActionGroup } from './ui/IconActionButton';
export type { IconActionButtonProps } from './ui/IconActionButton';
export { shortActionCaption } from './ui/short-action-caption';

export { TruncatedText, TABLE_TITLE_MAX_LENGTH } from './ui/TruncatedText';
export type { TruncatedTextProps } from './ui/TruncatedText';

export { ListingStatusBadge, formatExpiresIn, formatExpiredAgo } from './ui/ListingStatusBadge';
export type { ListingStatusBadgeProps } from './ui/ListingStatusBadge';

export { Button } from './ui/Button';
export { Input } from './ui/Input';
export { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs';

export { Icon, DASHBOARD_ICONS } from './ui/Icon';
export type { IconProps, DashboardIconName } from './ui/Icon';

export { DashboardPagePlaceholder } from './components/dashboard-page-placeholder';
export type { DashboardPagePlaceholderProps } from './components/dashboard-page-placeholder';

export {
  getDashboardRouteByRole,
  getSidebarItemsByRole,
} from './lib/routes';

export { PageTitleProvider, usePageTitle } from './lib/page-title-context';
export { SidebarProvider, useSidebar } from './lib/sidebar-context';

export {
  getRoleRoutePrefix,
  isAdminDashboardRole,
  isWebDashboardRole,
  getRequiredRoleForPath,
  isDashboardRouteAllowed,
  getUnauthorizedRedirectPath,
} from './lib/guards';
