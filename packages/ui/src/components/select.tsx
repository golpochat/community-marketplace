'use client';

import * as React from 'react';

import { cn } from '../lib/utils';

export interface SelectProps extends Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'size'
> {
  /**
   * Control density. Prefer `default` / `compact` for UI.
   * Numeric values are accepted for native `<select size>` API compat and ignored.
   */
  size?: 'default' | 'compact' | number;
  /** Alias for size="compact" — shorter trigger for filter/toolbars. */
  density?: 'default' | 'compact';
}

type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

function parseOptions(children: React.ReactNode): SelectOption[] {
  const options: SelectOption[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type !== 'option') return;

    const props = child.props as {
      value?: string | number;
      disabled?: boolean;
      children?: React.ReactNode;
    };

    options.push({
      value: props.value == null ? '' : String(props.value),
      label: extractLabel(props.children),
      disabled: Boolean(props.disabled),
    });
  });

  return options;
}

function extractLabel(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractLabel).join('');
  if (React.isValidElement(node)) {
    return extractLabel(
      (node.props as { children?: React.ReactNode }).children,
    );
  }
  return '';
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

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      children,
      value,
      defaultValue,
      onChange,
      onBlur,
      disabled,
      id,
      name,
      required,
      autoFocus,
      size,
      density,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...rest
    },
    ref,
  ) => {
    const compact =
      density === 'compact' || size === 'compact';
    const options = React.useMemo(() => parseOptions(children), [children]);
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState(() =>
      defaultValue == null ? options[0]?.value ?? '' : String(defaultValue),
    );
    const selectedValue = isControlled
      ? String(value ?? '')
      : uncontrolledValue;

    const [open, setOpen] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(-1);
    const rootRef = React.useRef<HTMLDivElement>(null);
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    const listRef = React.useRef<HTMLDivElement>(null);
    const hiddenSelectRef = React.useRef<HTMLSelectElement>(null);

    React.useImperativeHandle(ref, () => hiddenSelectRef.current as HTMLSelectElement);

    const selectedOption =
      options.find((option) => option.value === selectedValue) ?? options[0];
    const enabledIndexes = options
      .map((option, index) => (option.disabled ? -1 : index))
      .filter((index) => index >= 0);

    const emitChange = React.useCallback(
      (nextValue: string) => {
        if (!isControlled) setUncontrolledValue(nextValue);
        if (!onChange) return;
        const target = {
          value: nextValue,
          name: name ?? '',
        };
        onChange({
          target,
          currentTarget: target,
        } as React.ChangeEvent<HTMLSelectElement>);
      },
      [isControlled, name, onChange],
    );

    const close = React.useCallback(() => {
      setOpen(false);
      setActiveIndex(-1);
    }, []);

    const openList = React.useCallback(() => {
      if (disabled) return;
      const selectedIndex = options.findIndex(
        (option) => option.value === selectedValue && !option.disabled,
      );
      setActiveIndex(
        selectedIndex >= 0 ? selectedIndex : (enabledIndexes[0] ?? -1),
      );
      setOpen(true);
    }, [disabled, enabledIndexes, options, selectedValue]);

    const selectIndex = React.useCallback(
      (index: number) => {
        const option = options[index];
        if (!option || option.disabled) return;
        emitChange(option.value);
        close();
        buttonRef.current?.focus();
      },
      [close, emitChange, options],
    );

    React.useEffect(() => {
      if (!open) return;

      function handlePointerDown(event: MouseEvent) {
        if (!rootRef.current?.contains(event.target as Node)) {
          close();
        }
      }

      function handleKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
          buttonRef.current?.focus();
        }
      }

      document.addEventListener('mousedown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handlePointerDown);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, [close, open]);

    React.useEffect(() => {
      if (!open || activeIndex < 0) return;
      const item = listRef.current?.querySelector<HTMLElement>(
        `[data-select-index="${activeIndex}"]`,
      );
      item?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, open]);

    function moveActive(delta: number) {
      if (enabledIndexes.length === 0) return;
      const currentPos = enabledIndexes.indexOf(activeIndex);
      const nextPos =
        currentPos < 0
          ? delta > 0
            ? 0
            : enabledIndexes.length - 1
          : (currentPos + delta + enabledIndexes.length) % enabledIndexes.length;
      setActiveIndex(enabledIndexes[nextPos]!);
    }

    function handleButtonKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
      if (disabled) return;

      if (
        !open &&
        (event.key === 'ArrowDown' ||
          event.key === 'ArrowUp' ||
          event.key === 'Enter' ||
          event.key === ' ')
      ) {
        event.preventDefault();
        openList();
        return;
      }

      if (!open) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveActive(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveActive(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(enabledIndexes[0] ?? -1);
      } else if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? -1);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (activeIndex >= 0) selectIndex(activeIndex);
      } else if (event.key === 'Tab') {
        close();
      }
    }

    const listId = id ? `${id}-listbox` : undefined;

    return (
      <div ref={rootRef} className={cn('relative w-full', className)}>
        <select
          ref={hiddenSelectRef}
          id={id ? `${id}-native` : undefined}
          name={name}
          value={selectedValue}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
          onChange={() => undefined}
          {...rest}
        >
          {options.map((option) => (
            <option
              key={`${option.value}::${option.label}`}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>

        <button
          ref={buttonRef}
          type="button"
          id={id}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          onBlur={onBlur as unknown as React.FocusEventHandler<HTMLButtonElement>}
          onClick={() => (open ? close() : openList())}
          onKeyDown={handleButtonKeyDown}
          className={cn(
            'relative flex w-full items-center rounded-lg border border-input bg-background pl-3 pr-10 text-left text-foreground shadow-sm transition-colors duration-150',
            compact
              ? 'h-9 py-1.5 text-sm'
              : 'h-11 py-2 text-base',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0',
            'disabled:cursor-not-allowed disabled:opacity-50',
            open && 'border-primary ring-2 ring-ring ring-offset-0',
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {selectedOption?.label || 'Select…'}
          </span>
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <ChevronIcon open={open} />
          </span>
        </button>

        {open ? (
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={id}
            className={cn(
              'absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-auto rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg',
            )}
          >
            {options.map((option, index) => {
              const selected = option.value === selectedValue;
              const active = index === activeIndex;
              return (
                <div
                  key={`${option.value}::${option.label}`}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  data-select-index={index}
                  tabIndex={-1}
                  className={cn(
                    'cursor-pointer rounded-md px-2.5 py-2 text-sm font-medium text-foreground transition-colors duration-150',
                    option.disabled && 'cursor-not-allowed opacity-50',
                    !option.disabled && active && 'bg-primary text-primary-foreground',
                    !option.disabled &&
                      !active &&
                      selected &&
                      'bg-muted font-medium',
                    !option.disabled && !active && !selected && 'hover:bg-muted hover:text-primary',
                  )}
                  onMouseEnter={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    if (!option.disabled) selectIndex(index);
                  }}
                >
                  {option.label}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  },
);
Select.displayName = 'Select';

export { Select };
