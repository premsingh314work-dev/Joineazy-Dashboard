import { ArrowUpDown, Search } from 'lucide-react';

export interface FilterOption<T extends string> {
  id: T;
  label: string;
}

interface ListToolbarProps<T extends string> {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  searchAriaLabel: string;
  filterOptions: readonly FilterOption<T>[];
  activeFilter: T;
  onFilterChange: (value: T) => void;
  sortOrder: 'due-asc' | 'due-desc';
  onToggleSort: () => void;
}

export function ListToolbar<T extends string>({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  filterOptions,
  activeFilter,
  onFilterChange,
  sortOrder,
  onToggleSort,
}: ListToolbarProps<T>) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchAriaLabel}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--primary)] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)]">
          {filterOptions.map((option) => {
            const isActive = activeFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onFilterChange(option.id)}
                className={`-mb-px inline-flex min-h-10 items-center border-b-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleSort}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--background)]"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          {sortOrder === 'due-asc' ? 'Due soonest' : 'Due latest'}
        </button>
      </div>
    </div>
  );
}
