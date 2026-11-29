import { ShieldCheck } from "lucide-react";
import Logo from "./Logo";

/** Pamja e përbashkët për Kyçu dhe Regjistrohu */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="absolute inset-0 bg-grid opacity-60" />
        <div aria-hidden className="absolute -bottom-32 -left-32 size-[28rem] rounded-full bg-brand-500/25 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative mt-auto max-w-md">
          <ShieldCheck className="size-10 text-brand-400" />
          <p className="mt-5 text-3xl font-bold leading-tight">Besimi i klientit fillon me transparencë.</p>
          <p className="mt-4 text-slate-300">
            Menaxhoni produktet tuaja, shënoni çdo hap të zinxhirit të furnizimit dhe lejoni këdo t’i verifikojë në blockchain.
          </p>
        </div>
      </aside>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8 sm:py-12">
        <div className="w-full max-w-md animate-fade-in">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-600">{subtitle}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}