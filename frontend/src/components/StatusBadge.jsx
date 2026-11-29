import { getStatus } from "../utils/status";

export default function StatusBadge({ status, size = "md", withIcon = true }) {
  const s = getStatus(status);
  const Icon = s.icon;
  const sizes = size === "lg" ? "px-3 py-1.5 text-sm gap-2" : "px-2.5 py-1 text-xs gap-1.5";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full font-semibold ring-1 ring-inset ${s.badge} ${sizes}`}>
      {withIcon ? <Icon className={size === "lg" ? "size-4" : "size-3.5"} /> : <span className={`size-1.5 rounded-full ${s.dot}`} />}
      {s.label}
    </span>
  );
}