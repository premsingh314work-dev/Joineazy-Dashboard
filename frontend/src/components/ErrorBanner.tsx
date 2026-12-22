interface ErrorBannerProps {
  error: string | null;
  onDismiss: () => void;
}

export function ErrorBanner({ error, onDismiss }: ErrorBannerProps) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-between rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger)]"
    >
      <span>{error}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="text-xs font-medium underline hover:opacity-80"
      >
        Dismiss
      </button>
    </div>
  );
}
