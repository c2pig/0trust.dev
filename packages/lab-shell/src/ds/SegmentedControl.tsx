import React from 'react';

export interface SegmentedOption<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  id?: string;
  className?: string;
}

/**
 * Shared light-first segmented toggle (`Guided | Self-drive`, `Split View | Desk | Control Plane`).
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  id,
  className = ''
}: SegmentedControlProps<T>): React.ReactElement {
  return (
    <div
      id={id}
      role="group"
      aria-label={ariaLabel}
      className={`ds-segmented ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={opt.disabled}
            aria-pressed={active}
            className={`ds-segmented-btn ${active ? 'is-active' : ''}`}
            onClick={() => onChange(opt.id)}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
