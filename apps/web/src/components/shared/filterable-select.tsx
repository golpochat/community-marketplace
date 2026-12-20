'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { cn, Input } from '@community-marketplace/ui';

import {
  filterSelectOptions,
  type FilterableSelectOption,
} from '@/lib/filterable-select';

interface FilterableSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterableSelectOption[];
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  'aria-label'?: string;
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
      className={cn(
        'h-4 w-4 text-muted-foreground transition-transform duration-150',
        open && 'rotate-180',
      )}
    >
      <path
        d="M5.5 7.5 10 12l4.5-4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FilterableSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
  className,
  'aria-label': ariaLabel,
}: FilterableSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    const matches = filterSelectOptions(options, query);
    if (query.trim()) return matches;
    return [{ value: '', label: placeholder }, ...matches];
  }, [options, placeholder, query]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  function close() {
    setOpen(false);
    setQuery('');
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  function openList() {
    if (disabled) return;
    setOpen(true);
    setQuery('');
  }

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <input
        type="hidden"
        name={id}
        value={value}
        required={required}
        disabled={disabled}
      />

      {open ? (
        <Input
          ref={inputRef}
          id={id}
          value={query}
          disabled={disabled}
          placeholder="Type to filter…"
          aria-label={ariaLabel ?? placeholder}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          role="combobox"
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close();
              return;
            }
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActiveIndex((current) =>
                filtered.length === 0 ? 0 : (current + 1) % filtered.length,
              );
              return;
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActiveIndex((current) =>
                filtered.length === 0
                  ? 0
                  : (current - 1 + filtered.length) % filtered.length,
              );
              return;
            }
            if (event.key === 'Enter') {
              event.preventDefault();
              const option = filtered[activeIndex];
              if (option) choose(option.value);
            }
          }}
        />
      ) : (
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={false}
          aria-label={ariaLabel}
          onClick={openList}
          onKeyDown={(event) => {
            if (
              event.key === 'ArrowDown' ||
              event.key === 'Enter' ||
              event.key === ' '
            ) {
              event.preventDefault();
              openList();
            }
          }}
          className={cn(
            'relative flex h-11 w-full items-center rounded-lg border border-input bg-background py-2 pl-3 pr-10 text-left text-base text-foreground shadow-sm transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-muted-foreground')}>
            {selected?.label ?? placeholder}
          </span>
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <ChevronIcon open={false} />
          </span>
        </button>
      )}

      {open ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-auto rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          {filtered.length === 0 ? (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">No matches</p>
          ) : (
            filtered.map((option, index) => {
              const isSelected = option.value === value;
              const active = index === activeIndex;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={cn(
                    'flex w-full cursor-pointer rounded-md px-2.5 py-2 text-left text-sm font-medium text-foreground transition-colors duration-150',
                    active && 'bg-primary text-primary-foreground',
                    !active && isSelected && 'bg-muted font-medium',
                    !active && !isSelected && 'hover:bg-muted hover:text-primary',
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option.value)}
                >
                  {option.label}
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
