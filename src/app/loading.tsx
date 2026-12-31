export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-64 rounded-xl bg-surface-muted" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-surface-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-surface-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}
