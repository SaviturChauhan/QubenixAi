export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="qubenix-card p-10 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-10 w-10 rounded-lg bg-zinc-100 border border-[#E4E4E7] text-[#52525B] flex items-center justify-center mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#09090B]">{title}</h3>
      {description && (
        <p className="text-xs text-[#71717A] mt-1 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
