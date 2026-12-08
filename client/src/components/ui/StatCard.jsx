export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  badge,
}) {
  return (
    <div className="qubenix-card qubenix-card-hover p-4 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#52525B] truncate">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-[#71717A] shrink-0" />}
      </div>

      <div className="text-2xl font-semibold text-[#09090B] tracking-tight tabular-nums leading-none">
        {value}
      </div>

      {(subtext || badge) && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 min-w-0">
          <span className="text-[11px] text-[#71717A] tabular-nums truncate">
            {subtext}
          </span>
          {badge}
        </div>
      )}
    </div>
  );
}
