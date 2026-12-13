import { cn, DASHBOARD_MODAL_PANEL_CLASS } from '@community-marketplace/ui';

/** Re-export shared chrome for dashboard modals. */
export {
  MODAL_SCRIM_CLASS,
  MODAL_PANEL_CLASS,
  DASHBOARD_MODAL_PANEL_CLASS,
  MODAL_LAYER_CLASS,
  MODAL_LAYER_ELEVATED_CLASS,
} from '@community-marketplace/ui';

/** Dashboard modal panel with optional size / scroll overrides. */
export function dashboardModalPanelClass(...extras: Array<string | undefined | false>) {
  return cn(DASHBOARD_MODAL_PANEL_CLASS, ...extras);
}
