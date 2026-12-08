import Skeleton from './Skeleton';

const shellClassName = 'mx-auto w-full max-w-7xl space-y-6 pb-8';
const cardClassName =
  'min-w-0 rounded-[var(--radius,0.75rem)] border border-gray-200 bg-white p-5 shadow-sm sm:p-6';

export function PageShell({ children, className = '' }) {
  return <div className={`${shellClassName} ${className}`}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  actions,
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">
          {title}
        </h1>
        {description && (
          <div className="mt-1 max-w-3xl text-sm leading-6 text-gray-600">
            {description}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {actions}
        </div>
      )}
    </header>
  );
}

export function PageCard({ children, className = '', ...props }) {
  return (
    <section className={`${cardClassName} ${className}`} {...props}>
      {children}
    </section>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  delay = 0,
  className = '',
  style = {},
}) {
  return (
    <article
      className={`dashboard-animated-card rounded-xl border border-gray-200 bg-linear-to-t from-white to-gray-50 p-5 shadow-sm transition-shadow hover:shadow-md ${className}`}
      style={{ animationDelay: `${delay}ms`, ...style }}
    >
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-4 text-3xl font-semibold tabular-nums tracking-tight text-gray-900">
        {value}
      </p>
      <p className="mt-3 text-sm text-gray-500">{detail}</p>
    </article>
  );
}

export function PageSkeleton({
  label = 'Loading page',
  variant = 'content',
}) {
  return (
    <div
      className={shellClassName}
      role="status"
      aria-label={label}
      aria-busy="true"
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-5">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          {variant === 'table' && <Skeleton className="h-10 w-32" />}
        </div>

        {variant === 'profile' ? (
          <>
            <PageCard className="overflow-hidden p-0">
              <Skeleton className="h-36 w-full rounded-none" />
              <div className="flex items-end gap-4 px-6 pb-6">
                <Skeleton className="-mt-10 h-24 w-24 shrink-0 rounded-full border-4 border-white" />
                <div className="space-y-2 pb-1">
                  <Skeleton className="h-6 w-56 max-w-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </PageCard>
            <div className="flex gap-5 border-b border-gray-200 pb-2">
              {[0, 1, 2, 3].map((tab) => (
                <Skeleton key={tab} className="h-8 w-20" />
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
              {[0, 1].map((card) => (
                <PageCard key={card} className="space-y-4">
                  <Skeleton className="h-5 w-40" />
                  {[0, 1, 2, 3].map((row) => (
                    <Skeleton key={row} className="h-4 w-full max-w-64" />
                  ))}
                </PageCard>
              ))}
            </div>
          </>
        ) : variant === 'dashboard' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <PageCard key={item} className="space-y-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-3 w-36 max-w-full" />
                </PageCard>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]">
              <PageCard className="space-y-4">
                <Skeleton className="h-5 w-48" />
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-4 border-t border-gray-100 pt-4">
                    <Skeleton className="h-4 w-40 max-w-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </PageCard>
              <PageCard className="space-y-4">
                <Skeleton className="h-5 w-40" />
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 35 }, (_, day) => (
                    <Skeleton key={day} className="aspect-square w-full rounded-full" />
                  ))}
                </div>
              </PageCard>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[0, 1].map((panel) => (
                <PageCard key={panel} className="space-y-4">
                  <Skeleton className="h-5 w-40" />
                  {[0, 1, 2].map((row) => (
                    <Skeleton key={row} className="h-4 w-full max-w-64" />
                  ))}
                </PageCard>
              ))}
            </div>
          </>
        ) : variant === 'table' ? (
          <PageCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Skeleton className="h-10 w-full max-w-sm" />
              <Skeleton className="h-9 w-28" />
            </div>
            <div className="space-y-4 pt-2">
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4 sm:grid-cols-4"
                >
                  {[0, 1, 2, 3].map((cell) => (
                    <Skeleton
                      key={cell}
                      className={`h-4 w-full ${cell === 0 ? 'max-w-40' : 'max-w-28'}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </PageCard>
        ) : variant === 'form' ? (
          <PageCard className="space-y-6">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="grid gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className={field === 2 ? 'h-24 w-full' : 'h-11 w-full'} />
              </div>
            ))}
          </PageCard>
        ) : (
          <PageCard className="space-y-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6 max-w-full" />
            <Skeleton className="h-32 w-full" />
          </PageCard>
        )}
      </div>
    </div>
  );
}

export function PageError({ children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 ${className}`}
      role="alert"
    >
      {children}
    </div>
  );
}
