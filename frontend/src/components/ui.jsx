import { Loader2, AlertCircle, CheckCircle2, Info, AlertTriangle, RotateCcw } from "lucide-react";

/* ───────── Button ───────── */
const BTN_VARIANTS = {
  primary:
    "bg-brand-600 text-white shadow-sm shadow-brand-700/20 hover:bg-brand-700 focus-visible:outline-brand-600",
  dark: "bg-ink-900 text-white hover:bg-ink-800 focus-visible:outline-ink-900",
  secondary: "bg-white text-ink-800 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-brand-600",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-ink-900 focus-visible:outline-brand-600",
  danger: "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-600",
  light: "bg-white/10 text-white ring-1 ring-inset ring-white/20 hover:bg-white/15 focus-visible:outline-white",
};
const BTN_SIZES = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-5 py-3 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  icon: Icon,
  className = "",
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </button>
  );
}

/* ───────── Fushat e formës ───────── */
export function Field({ id, label, error, hint, required, children, action }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-ink-800">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex animate-fade-in items-start gap-1.5 text-sm text-rose-600">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

const fieldClass = (error) =>
  `block w-full rounded-xl border-0 px-3.5 py-2.5 text-sm text-ink-900 shadow-sm ring-1 ring-inset transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset disabled:bg-slate-100 disabled:text-slate-500 ${
    error ? "bg-rose-50/50 ring-rose-300 focus:ring-rose-500" : "bg-white ring-slate-300 hover:ring-slate-400 focus:ring-brand-500"
  }`;

export function Input({ id, error, className = "", ...props }) {
  return (
    <input
      id={id}
      name={id}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${fieldClass(error)} ${className}`}
      {...props}
    />
  );
}

export function Select({ id, error, className = "", children, ...props }) {
  return (
    <select
      id={id}
      name={id}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${fieldClass(error)} pr-9 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ id, error, className = "", ...props }) {
  return (
    <textarea
      id={id}
      name={id}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${fieldClass(error)} resize-y ${className}`}
      {...props}
    />
  );
}

/* ───────── Alert ───────── */
const ALERTS = {
  error: { icon: AlertCircle, box: "bg-rose-50 ring-rose-200 text-rose-800", iconColor: "text-rose-500" },
  success: { icon: CheckCircle2, box: "bg-emerald-50 ring-emerald-200 text-emerald-800", iconColor: "text-emerald-500" },
  warning: { icon: AlertTriangle, box: "bg-amber-50 ring-amber-200 text-amber-900", iconColor: "text-amber-500" },
  info: { icon: Info, box: "bg-sky-50 ring-sky-200 text-sky-900", iconColor: "text-sky-500" },
};

export function Alert({ type = "error", title, children, onRetry, className = "" }) {
  const a = ALERTS[type];
  const Icon = a.icon;
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex animate-fade-in gap-3 rounded-xl p-4 ring-1 ring-inset ${a.box} ${className}`}
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${a.iconColor}`} />
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-1 opacity-90" : ""}>{children}</div>}
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/70 px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ring-current/20 transition hover:bg-white"
          >
            <RotateCcw className="size-3.5" /> Provo përsëri
          </button>
        )}
      </div>
    </div>
  );
}

/* ───────── Loading ───────── */
export function Spinner({ label = "Duke u ngarkuar…", className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 text-slate-500 ${className}`}>
      <Loader2 className="size-8 animate-spin text-brand-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}