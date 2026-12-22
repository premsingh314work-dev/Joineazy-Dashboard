import { useState } from 'react';

export interface DialSegment {
  key: string;
  label: string;
  count: number;
  color: string;
}

interface AssignmentStatusDialProps {
  segments: DialSegment[];
  total: number;
  activeKey: string;
  onSelectSegment: (key: string) => void;
}

export function AssignmentStatusDial({
  segments,
  total,
  activeKey,
  onSelectSegment,
}: AssignmentStatusDialProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const size = 180;
  const center = size / 2;
  const radius = 66;
  const baseStroke = 24;
  const circumference = 2 * Math.PI * radius;

  const focusedKey = hoveredKey ?? (activeKey !== 'all' ? activeKey : null);
  const hoveredSegment = hoveredKey ? segments.find((s) => s.key === hoveredKey) : null;

  const arcs = segments.map((seg, index) => {
    const percent = total > 0 ? seg.count / total : 0;
    const priorPercent =
      total > 0
        ? segments.slice(0, index).reduce((sum, item) => sum + item.count / total, 0)
        : 0;
    const dashLength = percent * circumference;
    const dashOffset = -priorPercent * circumference;
    return {
      ...seg,
      percent,
      percentageLabel: total > 0 ? Math.round(percent * 100) : 0,
      dashLength,
      dashOffset,
    };
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex shrink-0 items-center justify-center">
        {hoveredSegment && total > 0 && (
          <div
            role="tooltip"
            className="pointer-events-none absolute -top-3 left-1/2 z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: hoveredSegment.color }}
              />
              <span className="font-semibold text-[var(--text-primary)]">
                {hoveredSegment.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {hoveredSegment.count} assignment{hoveredSegment.count === 1 ? '' : 's'} ·{' '}
              <span className="font-medium text-[var(--text-primary)]">
                {Math.round((hoveredSegment.count / total) * 100)}%
              </span>
            </p>
          </div>
        )}

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          role="img"
          aria-label={`Assignment status breakdown: ${total} total assignments`}
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth={baseStroke}
          />

          {total > 0 &&
            arcs.map((arc) => {
              if (arc.count === 0) return null;
              const isHighlighted = focusedKey === arc.key;
              const isDimmed = focusedKey !== null && focusedKey !== arc.key;

              return (
                <circle
                  key={arc.key}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={isHighlighted ? baseStroke + 5 : baseStroke}
                  strokeDasharray={`${arc.dashLength} ${circumference}`}
                  strokeDashoffset={arc.dashOffset}
                  transform={`rotate(-90 ${center} ${center})`}
                  className="cursor-pointer transition-all duration-300 ease-out"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setHoveredKey(arc.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => onSelectSegment(arc.key)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Filter by ${arc.label}: ${arc.count} assignments (${arc.percentageLabel}%)`}
                  aria-pressed={activeKey === arc.key}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSegment(arc.key);
                    }
                  }}
                />
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {total}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-secondary)]">
            {total === 1 ? 'Assignment' : 'Assignments'}
          </span>
        </div>
      </div>

      <div className="grid w-full flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
        {total === 0 ? (
          <p className="col-span-full py-2 text-xs text-[var(--text-secondary)]">
            No assignments assigned yet.
          </p>
        ) : (
          arcs.map((seg) => {
            const isActive = activeKey === seg.key;
            const isDimmed = activeKey !== 'all' && !isActive;

            return (
              <button
                key={seg.key}
                type="button"
                onClick={() => onSelectSegment(seg.key)}
                onMouseEnter={() => setHoveredKey(seg.key)}
                onMouseLeave={() => setHoveredKey(null)}
                aria-pressed={isActive}
                className={`flex items-center justify-between rounded-md border px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'border-[var(--primary)] bg-[var(--soft-blue)]/50'
                    : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--secondary)] hover:bg-[var(--surface)]'
                }`}
                style={{ opacity: isDimmed ? 0.65 : 1 }}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {seg.label}
                  </span>
                </span>
                <span className="ml-2 shrink-0 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                  {seg.count}{' '}
                  <span className="font-normal">({seg.percentageLabel}%)</span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
