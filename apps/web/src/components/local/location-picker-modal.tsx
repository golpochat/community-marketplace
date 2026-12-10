'use client';

import { useMemo, useState } from 'react';
import { X } from 'lucide-react';

import { Button, Select } from '@community-marketplace/ui';

import { DismissibleOverlay } from '@/components/shared/dismissible-overlay';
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
        className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-brand-lg"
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
            <Select
              id="county-select"
              value={countyName}
              onChange={(e) => {
                setCountyName(e.target.value);
                setPlaceName('');
              }}
              className="mt-1 w-full"
              aria-label="County"
            >
              <option value="">Select county…</option>
              {IRELAND_COUNTIES.map((entry) => (
                <option key={entry.name} value={entry.name}>
                  {entry.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="place-select" className="text-sm font-medium text-foreground">
              Town / suburb
            </label>
            <Select
              id="place-select"
              value={placeName}
              disabled={!county}
              onChange={(e) => setPlaceName(e.target.value)}
              className="mt-1 w-full"
              aria-label="Town or suburb"
            >
              <option value="">Select town…</option>
              {county?.places.map((entry) => (
                <option key={entry.name} value={entry.name}>
                  {entry.name}
                </option>
              ))}
            </Select>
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
