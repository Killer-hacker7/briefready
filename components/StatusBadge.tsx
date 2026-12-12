import type { Status } from "@/lib/schema";
import { ConfirmedIcon, MissingIcon, UnclearIcon } from "./Icons";

interface StatusBadgeProps {
  status: Status;
}

const STATUS_CONFIG: Record<
  Status,
  { label: string; className: string; Icon: typeof ConfirmedIcon }
> = {
  confirmed: {
    label: "Confirmed",
    className: "bg-[var(--confirmed-bg)] text-[var(--confirmed)]",
    Icon: ConfirmedIcon,
  },
  unclear: {
    label: "Unclear",
    className: "bg-[var(--unclear-bg)] text-[var(--unclear-text)]",
    Icon: UnclearIcon,
  },
  missing: {
    label: "Missing",
    className: "bg-[var(--missing-bg)] text-[var(--missing)]",
    Icon: MissingIcon,
  },
};

/**
 * Status pill with an inline SVG icon and text label so colour is never the only signal.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, className, Icon } = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
