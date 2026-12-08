export function SkeletonBlock({ className = "h-4 w-full" }) {
  return <div className={`animate-pulse rounded-md bg-zinc-200/70 ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="qubenix-card p-4 space-y-3">
            <SkeletonBlock className="h-3 w-20" />
            <SkeletonBlock className="h-7 w-14" />
            <SkeletonBlock className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="qubenix-card p-5 space-y-4">
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
        <div className="qubenix-card p-5 space-y-4">
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-56 w-full" />
        </div>
      </div>
    </div>
  );
}
