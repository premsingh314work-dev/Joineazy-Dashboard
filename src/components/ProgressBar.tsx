interface ProgressBarProps {
  value?: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'indigo' | 'emerald' | 'amber';
}

export function ProgressBar({
  value = 0,
  max = 100,
  label,
  showPercentage = true,
  size = 'md',
  tone = 'indigo',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const percentage = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  const heightClass = size === 'sm' ? 'h-2' : size === 'lg' ? 'h-3.5' : 'h-2.5';

  const barColors: Record<'indigo' | 'emerald' | 'amber', string> = {
    indigo: 'bg-indigo-600 dark:bg-indigo-500',
    emerald: 'bg-emerald-600 dark:bg-emerald-500',
    amber: 'bg-amber-500 dark:bg-amber-400',
  };

  const resolvedTone = percentage === 100 ? 'emerald' : tone;

  return (
    <div className="w-full">
      {(label || showPercentage) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
          {label ? <span>{label}</span> : <span />}
          {showPercentage && (
            <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-100">
              {percentage}%
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${heightClass}`}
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
