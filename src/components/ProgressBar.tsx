interface ProgressBarProps {
  value?: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'primary' | 'success' | 'warning';
}

export function ProgressBar({
  value = 0,
  max = 100,
  label,
  showPercentage = true,
  size = 'md',
  tone = 'primary',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const percentage = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  const heightClass = size === 'sm' ? 'h-2' : size === 'lg' ? 'h-3.5' : 'h-2.5';

  const barColors: Record<'primary' | 'success' | 'warning', string> = {
    primary: 'bg-[var(--primary)]',
    success: 'bg-[var(--success)]',
    warning: 'bg-[var(--warning)]',
  };

  const resolvedTone = percentage === 100 ? 'success' : tone;

  return (
    <div className="w-full">
      {(label || showPercentage) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
          {label ? <span>{label}</span> : <span />}
          {showPercentage && (
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
              {percentage}%
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-[var(--border)] ${heightClass}`}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Completion progress'}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColors[resolvedTone]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
