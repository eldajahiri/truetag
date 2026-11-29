import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, color: "text-emerald-600", bar: "bg-emerald-500" },
  error: { icon: XCircle, color: "text-rose-600", bar: "bg-rose-500" },
  warning: { icon: AlertTriangle, color: "text-amber-600", bar: "bg-amber-500" },
  info: { icon: Info, color: "text-sky-600", bar: "bg-sky-500" },
};

let counter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    ({ type = "info", title, message, duration = 4500 }) => {
      const id = ++counter;
      setToasts((list) => [...list.slice(-3), { id, type, title, message }]);
      if (duration) setTimeout(() => remove(id), duration);
      return id;
    },
    [remove]
  );

  const value = useMemo(
    () => ({
      push,
      success: (title, message) => push({ type: "success", title, message }),
      error: (title, message) => push({ type: "error", title, message, duration: 6500 }),
      warning: (title, message) => push({ type: "warning", title, message }),
      info: (title, message) => push({ type: "info", title, message }),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-3 p-4 sm:inset-x-auto sm:right-0 sm:top-16 sm:bottom-auto sm:items-end"
      >
        {toasts.map((t) => {
          const s = STYLES[t.type] ?? STYLES.info;
          const Icon = s.icon;
          return (
            <div
              key={t.id}
              role={t.type === "error" ? "alert" : "status"}
              className="pointer-events-auto relative w-full max-w-sm animate-slide-in overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200"
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${s.bar}`} />
              <div className="flex items-start gap-3 p-4 pl-5">
                <Icon className={`mt-0.5 size-5 shrink-0 ${s.color}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink-900">{t.title}</p>
                  {t.message && <p className="mt-0.5 text-sm text-slate-600">{t.message}</p>}
                </div>
                <button
                  onClick={() => remove(t.id)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Mbyll njoftimin"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast duhet përdorur brenda <ToastProvider>");
  return ctx;
}