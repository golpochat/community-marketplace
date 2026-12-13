/** Shared modal / overlay chrome — keep Dialog and dashboard overlays aligned. */

export const MODAL_SCRIM_CLASS = 'bg-black/50 backdrop-blur-[2px]';

/** Base overlay (first modal). Nested confirms/pickers use the elevated layer. */
export const MODAL_LAYER_CLASS = 'z-[60]';
export const MODAL_LAYER_ELEVATED_CLASS = 'z-[80]';

/** Default centred dialog panel (public + shared Dialog). */
export const MODAL_PANEL_CLASS =
  'relative z-10 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg';

/** Dashboard-themed panel (DismissibleOverlay children). Same radius/shadow as Dialog. */
export const DASHBOARD_MODAL_PANEL_CLASS =
  'relative z-10 w-full max-w-lg rounded-xl border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] p-6 shadow-lg';
