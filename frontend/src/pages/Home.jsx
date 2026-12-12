import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Blocks,
  Car,
  FileDown,
  Gauge,
  Landmark,
  QrCode,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "../components/ui";
import { ScoreRing } from "../components/TrustScore";
import { useAuth } from "../context/AuthContext";
import { normalizeCode, validateCode } from "../utils/validation";

const EXAMPLES = [
  { code: "WVWZZZAUZHW123456", label: "VW Golf – e verifikuar" },
  { code: "WBA8E11050K123789", label: "BMW – km i kthyer" },
  { code: "WDD205004G1R12345", label: "Mercedes – nga Zvicra" },
  { code: "VF1RJA00XJ0123456", label: "Renault – dëm total" },
];

const FEATURES = [
  {
    icon: QrCode,
    title: "Pasaportë digjitale",
    text: "Çdo veturë ka pasaportën e vet me VIN dhe kod QR: pronarët, serviset, aksidentet, importi dhe kontrollet teknike.",
  },
  {
    icon: Gauge,
    title: "Zbulon km e kthyer",
    text: "Nëse kilometrazhi zbret, TrueTag e zbulon, e vizaton në grafik dhe vlerëson sa km ka bërë vetura realisht.",
  },
  {
    icon: Blocks,
    title: "Blockchain që s'gënjen",
    text: "Leximet ruhen në Polygon. Smart contract-i refuzon çdo km më të ulët dhe zbulon nëse dikush e ndryshon databazën.",
  },
  {
    icon: Landmark,
    title: "Vetëm autoritete",
    text: "Vetëm sallonet, serviset, dogana dhe kontrolli teknik i autorizuar mund të shkruajnë në blockchain.",
  },
];

function ReportRow({ icon: Icon, label, value, tone = "text-ink-900" }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="size-4 text-slate-600" />
      </span>
      <span className="text-sm text-slate-600">{label}</span>
      <span className={`ml-auto text-sm font-semibold ${tone}`}>{value}</span>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);

  function goVerify(value) {
    const err = validateCode(value);
    if (err) {
      setError(err);
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    navigate(`/verify/${encodeURIComponent(normalizeCode(value))}`);
  }

  return (
    <>
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div aria-hidden className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div className="animate-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-brand-300 ring-1 ring-white/10">
              <Sparkles className="size-3.5" /> Pasaporta digjitale e automjeteve në Polygon
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Para se ta blini veturën,{" "}
              <span className="bg-gradient-to-r from-brand-300 to-brand-500 bg-clip-text text-transparent">mësoni të vërtetën.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Shkruani VIN-in dhe shihni pasaportën e plotë: sa pronarë ka pasur, a ka pasur aksidente dhe sa kilometra ka bërë
              realisht – e garantuar nga blockchain-i.
            </p>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                goVerify(code);
              }}
              className="mt-8 max-w-xl"
            >
              <label htmlFor="hero-code" className="sr-only">
                VIN i veturës
              </label>
              <div
                className={`flex flex-col gap-2 rounded-2xl bg-white/5 p-2 ring-1 transition sm:flex-row ${
                  error ? "ring-rose-400/70" : "ring-white/15 focus-within:ring-brand-400"
                } ${shake ? "animate-shake" : ""}`}
              >
                <div className="relative flex-1">
                  <ScanSearch className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="hero-code"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="VIN (17 karaktere)"
                    maxLength={17}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={!!error}
                    aria-describedby={error ? "hero-code-error" : undefined}
                    className="w-full rounded-xl bg-transparent py-3 pl-11 pr-3 font-mono text-base uppercase tracking-wide text-white placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <Button type="submit" size="lg" icon={ShieldCheck}>
                  Hap pasaportën
                </Button>
              </div>
              {error && (
                <p id="hero-code-error" className="mt-2 animate-fade-in text-sm text-rose-300">
                  {error}
                </p>
              )}
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-400">
              <span>Provo:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.code}
                  onClick={() => goVerify(ex.code)}
                  title={ex.code}
                  className="rounded-lg bg-white/5 px-2.5 py-1 text-xs text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kartë ilustruese: pasaporta */}
          <div className="relative mx-auto w-full max-w-sm animate-fade-in [animation-delay:150ms] lg:mx-0 lg:justify-self-end">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-rose-400/30 to-transparent blur-2xl" />
            <div className="relative rounded-3xl bg-white p-6 text-ink-900 shadow-2xl">
              <div className="flex items-start gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
                  <Car className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pasaporta digjitale</p>
                  <p className="text-lg font-bold">BMW 320d · 2015</p>
                  <p className="font-mono text-xs text-slate-500">WBA8E11050K123789</p>
                </div>
                <ScoreRing score={23} grade="F" color="#e11d48" size={64} />
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                <ReportRow icon={Users} label="Pronarë" value="3" />
                <ReportRow icon={Gauge} label="Ora tregon" value="89.700 km" tone="text-rose-700 line-through" />
                <ReportRow icon={Gauge} label="Realisht (vlerësim)" value="~187.500 km" tone="text-rose-700" />
                <ReportRow icon={AlertTriangle} label="Aksidente" value="1 (i rëndë)" tone="text-rose-700" />
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800 ring-1 ring-rose-200">
                <Blocks className="size-5" /> Blockchain-i e refuzoi km më të ulët
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">Si funksionon</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">Asnjë histori e fshehur, asnjë kilometër i kthyer</h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card group relative p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="absolute right-5 top-5 font-mono text-sm text-slate-300">0{i + 1}</span>
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-ink-900 to-ink-800 p-6 text-white sm:p-8">
            <div>
              <h3 className="text-lg font-bold">Jeni auto-sallon, servis apo doganë?</h3>
              <p className="mt-1 text-sm text-slate-300">Krijoni llogari për të regjistruar vetura dhe për të shtuar historikun e tyre.</p>
            </div>
            <Link
              to={user ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-brand-400"
            >
              {user ? "Hap panelin" : "Krijo llogari"} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:p-8">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <FileDown className="size-5 text-brand-600" /> Raport PDF për blerësin
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Çdo pasaportë ka raportin e printueshëm me notën A–F, grafikun e km dhe verifikimin në blockchain.
              </p>
            </div>
            <Link
              to="/report/WBA8E11050K123789"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-ink-800 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
            >
              Shiko një raport shembull <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}