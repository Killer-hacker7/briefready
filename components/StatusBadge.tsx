import type { Status } from "@/lib/schema";

interface StatusBadgeProps {
  status: Status;
}

const STATUS_CONFIG: Record<
  Status,
  { label: string; icon: string; className: string }
> = {
  confirmed: {
    label: "Confirmed",
    icon: "✓",
    className: "bg-[var(--confirmed-bg)] text-[var(--confirmed)]",
  },
  unclear: {
    label: "Unclear",
    icon: "!",
    className: "bg-[var(--unclear-bg)] text-[var(--unclear)]",
  },
  missing: {
    label: "Missing",
    icon: "×",
    className: "bg-[var(--missing-bg)] text-[var(--missing)]",
  },
};

/**
 * Status pill with both an icon and a text label so colour is never the only signal.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className}`}
    >
      <span aria-hidden="true" className="font-bold leading-none">
        {config.icon}
      </span>
      <span>{config.label}</span>
    </span>
  );
}
