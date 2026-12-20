'use client';

import { useMemo, useState } from 'react';
import { X } from 'lucide-react';

import { Button } from '@community-marketplace/ui';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
import { FilterableSelect } from '@/components/shared/filterable-select';
import { IRELAND_COUNTIES, type IrelandPlace } from '@/lib/ireland-locations';

interface LocationPickerModalProps {
  open: boolean;
  onSelect: (place: IrelandPlace & { county: string }) => void;
  onClose: () => void;
  onRetryGps?: () => void;
}

export function LocationPickerModal({
  open,
  onSelect,
  onClose,
  onRetryGps,
}: LocationPickerModalProps) {
  const [countyName, setCountyName] = useState('');
  const [placeName, setPlaceName] = useState('');

  const county = useMemo(
    () => IRELAND_COUNTIES.find((entry) => entry.name === countyName),
    [countyName],
  );

  const place = useMemo(
    () => county?.places.find((entry) => entry.name === placeName),
    [county, placeName],
  );

  return (
    <DismissibleOverlay
      open={open}
      onClose={onClose}
      panelClassName="max-w-md"
      closeLabel="Close area picker"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="location-picker-title" className="text-lg font-semibold text-foreground">
              Choose your area
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              We use your area to show nearby listings and local community buttons.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="county-select" className="text-sm font-medium text-foreground">
              County
            </label>
            <FilterableSelect
              id="county-select"
              value={countyName}
              onChange={(nextCounty) => {
                setCountyName(nextCounty);
                setPlaceName('');
              }}
              options={IRELAND_COUNTIES.map((entry) => ({
                value: entry.name,
                label: entry.name,
              }))}
              placeholder="Select county…"
              className="mt-1"
              aria-label="County"
            />
          </div>

          <div>
            <label htmlFor="place-select" className="text-sm font-medium text-foreground">
              Town / suburb
            </label>
            <FilterableSelect
              id="place-select"
              value={placeName}
              disabled={!county}
              onChange={setPlaceName}
              options={(county?.places ?? []).map((entry) => ({
                value: entry.name,
                label: entry.name,
              }))}
              placeholder="Select town…"
              className="mt-1"
              aria-label="Town or suburb"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            className="flex-1"
            disabled={!place || !county}
            onClick={() => {
              if (!place || !county) return;
              onSelect({ ...place, county: county.name });
            }}
          >
            Use this area
          </Button>
          {onRetryGps ? (
            <Button type="button" variant="outline" onClick={onRetryGps}>
              Use GPS
            </Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </DismissibleOverlay>
  );
}
