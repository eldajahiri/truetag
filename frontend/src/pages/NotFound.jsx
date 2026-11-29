import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-slate-100">
        <Compass className="size-8 text-slate-500" />
      </div>
      <p className="mt-6 font-mono text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-1 text-2xl font-bold">Faqja nuk ekziston</h1>
      <p className="mt-2 text-slate-600">Adresa që keni hapur nuk është e saktë ose faqja është zhvendosur.</p>
      <Link to="/" className="mt-6 inline-flex rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800">
        Kthehu në kryefaqe
      </Link>
    </div>
  );
}