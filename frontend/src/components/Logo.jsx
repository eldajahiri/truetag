import { ShieldCheck } from "lucide-react";

export default function Logo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-md shadow-brand-700/30">
        <ShieldCheck className="size-5 text-white" strokeWidth={2.4} />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        True<span className="text-brand-500">Tag</span>
      </span>
    </span>
  );
}