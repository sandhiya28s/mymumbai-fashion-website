export default function Loading() {
  return (
    <section aria-label="Loading catalog" className="mx-auto max-w-7xl px-4 py-10">
      <div className="h-4 w-40 animate-pulse rounded bg-[var(--gold)]/20" />
      <div className="mt-5 h-10 w-64 animate-pulse rounded bg-[var(--gold)]/25" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded border border-[var(--gold)]/30 bg-white">
            <div className="aspect-[4/5] animate-pulse bg-[var(--gold)]/15" />
            <div className="space-y-2 p-3">
              <div className="h-4 animate-pulse rounded bg-[var(--gold)]/20" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--gold)]/20" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
