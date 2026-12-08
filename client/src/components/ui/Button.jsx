export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  loading = false,
  type = "button",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25";

  const variants = {
    primary:
      "bg-[#18181B] hover:bg-[#27272A] text-white border border-[#18181B] hover:border-[#27272A] shadow-2xs",
    secondary:
      "bg-white hover:bg-zinc-50 text-[#09090B] border border-[#E4E4E7] hover:border-zinc-300 shadow-2xs",
    ghost: "bg-transparent hover:bg-zinc-100 text-[#52525B] hover:text-[#09090B]",
    danger: "bg-rose-600 hover:bg-rose-700 text-white border border-rose-600",
    success: "bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600",
    amber: "bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200",
  };

  const sizes = {
    xs: "text-xs px-2.5 py-1",
    sm: "text-xs px-3 py-1.5",
    md: "text-sm px-3.5 py-2",
    lg: "text-sm px-4 py-2.5",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </button>
  );
}
