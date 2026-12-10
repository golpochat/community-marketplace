'use client';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
import { useCallback, useEffect, useState } from 'react';

import type {
  SellerStore,
  StoreSlotCatalogResponse,
  StoreSlotIntentResponse,
} from '@community-marketplace/types';
import { Button, Input, Label } from '@community-marketplace/ui';

import { BoostCheckoutPanel } from '@/components/payments/boost-checkout-panel';
import {
  CouponCodeField,
  couponCodePayload,
} from '@/components/monetization/coupon-code-field';
import { IrelandCountySelect } from '@/components/seller/ireland-location-fields';
import { matchIrelandCounty } from '@/lib/ireland-locations';
import { userFacingErrorMessage } from '@/lib/user-facing-error';
import { sellerService } from '@/services/marketplace.service';
import { monetizationService } from '@/services/monetization.service';

const TEXTAREA_CLASSES =
  'flex min-h-[5rem] w-full resize-y rounded-md border border-[hsl(var(--dashboard-sidebar-border))] bg-[hsl(var(--dashboard-topbar-bg))] px-3 py-2 text-sm text-[hsl(var(--dashboard-main-fg))] placeholder:text-[hsl(var(--dashboard-sidebar-muted))] focus:border-[hsl(var(--dashboard-accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--dashboard-accent))]';

type WizardStep = 'unlock' | 'create';

interface AddStorefrontWizardProps {
  open: boolean;
  /** True when the seller must buy/unlock a slot before creating. */
  needsUnlock: boolean;
  onClose: () => void;
  /** Refresh parent limits/stores after a slot unlock. */
  onUnlocked: () => void;
  onCreated: (store: SellerStore) => void;
}

export function AddStorefrontWizard({
  open,
  needsUnlock,
  onClose,
  onUnlocked,
  onCreated,
}: AddStorefrontWizardProps) {
  const [step, setStep] = useState<WizardStep>(needsUnlock ? 'unlock' : 'create');
  const [error, setError] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<StoreSlotCatalogResponse | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedSku, setSelectedSku] = useState<
    StoreSlotCatalogResponse['options'][number]['sku'] | null
  >(null);
  const [intent, setIntent] = useState<StoreSlotIntentResponse | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const [createName, setCreateName] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createLocation, setCreateLocation] = useState('');
  const [creating, setCreating] = useState(false);

  const reset = useCallback(() => {
    setStep(needsUnlock ? 'unlock' : 'create');
    setError(null);
    setCatalog(null);
    setSelectedSku(null);
    setIntent(null);
    setCouponCode('');
    setCheckoutLoading(false);
    setCreateName('');
    setCreateDescription('');
    setCreateLocation('');
    setCreating(false);
  }, [needsUnlock]);

  useEffect(() => {
    if (!open) {
      reset();
      return;
    }
    setStep(needsUnlock ? 'unlock' : 'create');
    setError(null);
  }, [open, needsUnlock, reset]);

  useEffect(() => {
    if (!open || step !== 'unlock') return;
    let cancelled = false;
    setCatalogLoading(true);
    setError(null);
    void monetizationService
      .getStoreSlotCatalog()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            userFacingErrorMessage(
              err,
              'We could not load storefront unlock options. Please try again.',
            ),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, step]);

  const handleUnlocked = useCallback(() => {
    setIntent(null);
    setSelectedSku(null);
    setStep('create');
    onUnlocked();
  }, [onUnlocked]);

  async function startCheckout(sku: StoreSlotCatalogResponse['options'][number]['sku']) {
    setCheckoutLoading(true);
    setError(null);
    setSelectedSku(sku);
    try {
      const response = await monetizationService.createStoreSlotIntent({
        sku,
        ...couponCodePayload(couponCode),
      });
      // Free/coupon unlocks return null clientSecret and are already fulfilled.
      if (!response.clientSecret || (response.amountDue != null && response.amountDue <= 0)) {
        handleUnlocked();
        return;
      }
      setIntent(response);
    } catch (err) {
      setError(
        userFacingErrorMessage(
          err,
          'We could not start the storefront unlock. Check your coupon code or try again.',
        ),
      );
      setSelectedSku(null);
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleCreate() {
    if (!createName.trim()) return;
    const county = matchIrelandCounty(createLocation);
    if (!county) {
      setError('Select an Irish county for the storefront location.');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await sellerService.createStore({
        name: createName.trim(),
        description: createDescription.trim() || undefined,
        location: county.name,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        userFacingErrorMessage(err, 'We could not create that storefront. Please try again.'),
      );
    } finally {
      setCreating(false);
    }
  }

  if (!open) return null;

  const eligibleOptions = catalog?.options.filter((option) => option.eligible) ?? [];
  const showUnlock = step === 'unlock';
  const stepLabel = showUnlock ? 'Step 1 of 2' : needsUnlock ? 'Step 2 of 2' : 'New storefront';

  return (
    <DismissibleOverlay open={open} onClose={onClose} scrimClassName="bg-black/40">
      <div
        role="dialog"
        aria-modal
        aria-labelledby="add-storefront-wizard-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-[hsl(var(--dashboard-topbar-bg))] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[hsl(var(--dashboard-sidebar-muted))]">
              {stepLabel}
            </p>
            <h2
              id="add-storefront-wizard-title"
              className="mt-1 text-lg font-semibold text-[hsl(var(--dashboard-main-fg))]"
            >
              {showUnlock ? 'Unlock a storefront slot' : 'Name your new shop'}
            </h2>
            <p className="mt-1 text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
              {showUnlock
                ? 'Choose a package to raise your storefront limit. Then you will set the shop name.'
                : 'Buyers will see this name on your public store page and listings.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm text-[hsl(var(--dashboard-sidebar-muted))] hover:bg-[hsl(var(--dashboard-sidebar-active))]"
            aria-label="Close"
          >
            Close
          </button>
        </div>

        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

        {showUnlock ? (
          <div className="mt-4 space-y-4">
            {catalogLoading && (
              <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                Loading unlock options…
              </p>
            )}

            {!catalogLoading && catalog && eligibleOptions.length === 0 && (
              <p className="text-sm text-[hsl(var(--dashboard-sidebar-muted))]">
                No storefront unlocks are available right now. If you need verification first,
                finish that, then try again.
              </p>
            )}

            {intent ? (
              <div>
                <BoostCheckoutPanel
                  intent={intent}
                  confirmPurchase={monetizationService.confirmStoreSlot}
                  confirmLabel="Pay and unlock storefront"
                  onSuccess={handleUnlocked}
                />
                <button
                  type="button"
                  className="mt-3 text-sm text-[hsl(var(--dashboard-sidebar-muted))] hover:underline"
                  onClick={() => {
                    setIntent(null);
                    setSelectedSku(null);
                  }}
                >
                  Choose a different option
                </button>
              </div>
            ) : (
              catalog &&
              eligibleOptions.length > 0 && (
                <>
                  <ul className="space-y-3">
                    {eligibleOptions.map((option) => (
                      <li
                        key={option.sku}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[hsl(var(--dashboard-sidebar-border))] px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">
                            {option.label}
                          </p>
                          <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
                            Raises your limit to{' '}
                            {catalog.storeSlotLimit + option.slotsGranted} storefront
                            {catalog.storeSlotLimit + option.slotsGranted === 1 ? '' : 's'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={checkoutLoading && selectedSku === option.sku}
                          onClick={() => void startCheckout(option.sku)}
                          className="rounded-lg bg-[hsl(var(--dashboard-accent))] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                        >
                          {checkoutLoading && selectedSku === option.sku
                            ? 'Starting…'
                            : `€${option.price.toFixed(2)}`}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <CouponCodeField
                    id="add-storefront-coupon"
                    value={couponCode}
                    onChange={setCouponCode}
                    disabled={checkoutLoading}
                  />
                </>
              )
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="wizard-store-name">Store name</Label>
              <Input
                id="wizard-store-name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Second brand"
                disabled={creating}
              />
            </div>
            <div>
              <Label htmlFor="wizard-store-description">Store description</Label>
              <textarea
                id="wizard-store-description"
                rows={3}
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                className={TEXTAREA_CLASSES}
                disabled={creating}
              />
            </div>
            <IrelandCountySelect
              id="wizard-store-location"
              label="Store county"
              value={createLocation}
              onChange={setCreateLocation}
              disabled={creating}
              required
              hint="Used as the default county when you create listings."
            />
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="outline" disabled={creating} onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  creating || !createName.trim() || !matchIrelandCounty(createLocation)
                }
                onClick={() => void handleCreate()}
              >
                {creating ? 'Creating…' : 'Create storefront'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </DismissibleOverlay>
  );
}
