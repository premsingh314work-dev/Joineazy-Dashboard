interface LoadingSkeletonProps {
  rows?: number;
}

export function LoadingSkeleton({ rows = 3 }: LoadingSkeletonProps) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={`${index === 0 ? 'h-28' : 'h-36'} animate-pulse rounded-lg bg-[var(--border)]`}
        />
      ))}
    </div>
  );
}
