const TONE_MAP = {
  // Emerald: Completed / Active / Approved
  Active: "bg-emerald-50/70 text-emerald-700 border-emerald-200/80",
  Completed: "bg-emerald-50/70 text-emerald-700 border-emerald-200/80",
  Approved: "bg-emerald-50/70 text-emerald-700 border-emerald-200/80",
  success: "bg-emerald-50/70 text-emerald-700 border-emerald-200/80",

  // Amber: In Progress / Pending Review / Medium
  "In Progress": "bg-amber-50/70 text-amber-700 border-amber-200/80",
  "Pending Review": "bg-amber-50/70 text-amber-700 border-amber-200/80",
  Medium: "bg-amber-50/70 text-amber-700 border-amber-200/80",
  warning: "bg-amber-50/70 text-amber-700 border-amber-200/80",

  // Rose: High / Changes Requested / Overdue
  High: "bg-rose-50/70 text-rose-700 border-rose-200/80",
  "Changes Requested": "bg-rose-50/70 text-rose-700 border-rose-200/80",
  danger: "bg-rose-50/70 text-rose-700 border-rose-200/80",

  // Zinc: Pending / Inactive / Low / Not Submitted / Neutral
  Pending: "bg-zinc-100/80 text-zinc-700 border-zinc-200/90",
  Inactive: "bg-zinc-100/80 text-zinc-600 border-zinc-200/90",
  Low: "bg-zinc-100/80 text-zinc-600 border-zinc-200/90",
  "Not Submitted": "bg-zinc-100/70 text-zinc-500 border-zinc-200/80",
  neutral: "bg-zinc-100/80 text-zinc-700 border-zinc-200/90",

  // Slate Blue accent (sparingly used)
  accent: "bg-blue-50/70 text-[#2563EB] border-blue-200/80",
  indigo: "bg-blue-50/70 text-[#2563EB] border-blue-200/80",
};

export default function Badge({ children, tone, className = "", dot = false }) {
  const resolvedTone = TONE_MAP[tone || children] || TONE_MAP.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${resolvedTone} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />}
      {children}
    </span>
  );
}
