import { useRef } from 'react';
import { SET_CATEGORY_LABELS, setCategoryLabel } from '../../constants';

interface SetSwitcherProps {
  count: number;
  activeIndex: number;
  onChange: (index: number) => void;
  tabIdPrefix: string;
  panelId: string;
  disabled?: boolean;
}

export function SetSwitcher({
  count,
  activeIndex,
  onChange,
  tabIdPrefix,
  panelId,
  disabled = false,
}: SetSwitcherProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const safeCount = Math.max(1, Math.min(count, SET_CATEGORY_LABELS.length));

  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label="檢視選號組別"
        className="mb-3 grid grid-cols-5 gap-1"
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
          event.preventDefault();
          const delta = event.key === 'ArrowRight' ? 1 : -1;
          const next = (activeIndex + delta + safeCount) % safeCount;
          onChange(next);
          tabRefs.current[next]?.focus();
        }}
      >
        {Array.from({ length: safeCount }, (_, index) => {
          const selected = index === activeIndex;
          const label = setCategoryLabel(index);
          return (
            <button
              key={label}
              id={`${tabIdPrefix}-${index}`}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(index)}
              className="flex min-h-11 items-center justify-center rounded-xl border px-1 text-sm font-bold"
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
