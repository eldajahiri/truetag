import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Car, Copy, ExternalLink, FileDown, Gauge, PackageX, Plus, User } from "lucide-react";
import { api } from "../api";
import { Alert, Button, Field, Input, Select, Spinner, Textarea } from "../components/ui";
import StatusBadge from "../components/StatusBadge";
import Timeline from "../components/Timeline";
import HistorySummary from "../components/HistorySummary";
import QrCard from "../components/QrCard";
import BlockchainPanel from "../components/BlockchainPanel";
import CompellioPanel from "../components/CompellioPanel";
import TrustScore from "../components/TrustScore";
import MileageChart from "../components/MileageChart";
import VehicleSpecs from "../components/VehicleSpecs";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { EVENT_TYPES, SEVERITIES, eventTypesFor } from "../utils/status";
import { analyzeHistory, formatKm } from "../utils/history";
import { hasErrors, todayStr, validateEvent } from "../utils/validation";
import { formatDate } from "../utils/format";

const emptyEvent = () => ({ type: "service", date: todayStr(), location: "", mileage: "", severity: "", note: "" });

/** Forma për të shtuar një ngjarje në historik */
function AddEventForm({ product, onAdded }) {
  const { token } = useAuth();
  const toast = useToast();
  const { lastKm } = analyzeHistory(product);
  const [values, setValues] = useState(emptyEvent);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const showMileage = values.type !== "flagged";
  const isAccident = values.type === "accident";
  const isFlag = values.type === "flagged";

  const update = (field) => (e) => {
    const value = field === "mileage" ? e.target.value.replace(/[^\d]/g, "") : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
    if (serverError) setServerError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    const errs = validateEvent(values, product);
    setErrors(errs);
    if (hasErrors(errs)) return;

    setLoading(true);
    try {
      const updated = await api.addEvent(
        product.code,
        {
          type: values.type,
          date: values.date,
          location: values.location.trim(),
          mileage: showMileage && values.mileage !== "" ? Number(values.mileage) : null,
          severity: isAccident ? values.severity : null,
          note: values.note.trim(),
        },
        token
      );
      toast.success("U shtua në historik", `${EVENT_TYPES[values.type].label} · ${values.location.trim()}`);
      if (updated.compellioWarning) toast.warning("Nuk u ruajt në Compellio", updated.compellioWarning);
      onAdded(updated);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 sm:p-5">
      <h3 className="flex items-center gap-2 font-semibold">
        <Plus className="size-4 text-brand-600" /> Shto ngjarje në historik
      </h3>
      {serverError && <Alert>{serverError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ev-type" label="Çfarë ndodhi?" error={errors.type} required>
          <Select id="ev-type" value={values.type} onChange={update("type")} error={errors.type} disabled={loading}>
            {eventTypesFor().map((t) => (
              <option key={t} value={t}>
                {EVENT_TYPES[t].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="ev-date" label="Data" error={errors.date} required>
          <Input
            id="ev-date"
            type="date"
            value={values.date}
            min={`${product.year}-01-01`}
            max={todayStr()}
            onChange={update("date")}
            error={errors.date}
            disabled={loading}
          />
        </Field>
        <Field id="ev-location" label="Vendndodhja" error={errors.location} required>
          <Input
            id="ev-location"
            value={values.location}
            onChange={update("location")}
            error={errors.location}
            placeholder={isAccident ? "p.sh. Rruga Prishtinë–Ferizaj" : "p.sh. Autoservisi, Prishtinë"}
            disabled={loading}
          />
        </Field>
        {showMileage && (
          <Field
            id="ev-mileage"
            label="Kilometrazhi"
            error={errors.mileage}
            required={!!EVENT_TYPES[values.type]?.mileageRequired}
            hint={lastKm !== null ? `Leximi i fundit: ${formatKm(lastKm)}` : "Vetëm numra, pa pika."}
          >
            <div className="relative">
              <Gauge className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="ev-mileage"
                inputMode="numeric"
                value={values.mileage}
                onChange={update("mileage")}
                error={errors.mileage}
                placeholder={lastKm !== null ? String(lastKm) : "0"}
                maxLength={7}
                disabled={loading}
                className="pl-10 pr-12"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">km</span>
            </div>
          </Field>
        )}
        {isAccident && (
          <Field id="ev-severity" label="Sa i rëndë ishte?" error={errors.severity} required>
            <Select id="ev-severity" value={values.severity} onChange={update("severity")} error={errors.severity} disabled={loading}>
              <option value="">Zgjidhni…</option>
              {Object.entries(SEVERITIES).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>

      <Field
        id="ev-note"
        label={isAccident ? "Përshkrimi i dëmit" : isFlag ? "Arsyeja" : "Shënim (opsional)"}
        error={errors.note}
        required={isAccident || isFlag}
      >
        <Textarea
          id="ev-note"
          rows={2}
          maxLength={200}
          value={values.note}
          onChange={update("note")}
          error={errors.note}
          placeholder={
            isAccident
              ? "p.sh. Goditje në derën e majtë, pa airbag"
              : isFlag
              ? "p.sh. VIN-i në shasi nuk përputhet me librezën"
              : "p.sh. Ndërrim vaji dhe filtrash"
          }
          disabled={loading}
        />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" variant={isFlag ? "danger" : "primary"} icon={Plus} loading={loading}>
          {loading ? "Duke ruajtur…" : isFlag ? "Shëno si të dyshimtë" : "Shto në historik"}
        </Button>
      </div>
    </form>
  );
}

export default function ProductDetails() {
  const { code } = useParams();
  const { token } = useAuth();
  const toast = useToast();
  const [state, setState] = useState({ loading: true, product: null, error: "", notFound: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ loading: true, product: null, error: "", notFound: false });
    api
      .getProduct(code, token, ctrl.signal)
      .then((product) => !ctrl.signal.aborted && setState({ loading: false, product, error: "", notFound: false }))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setState({ loading: false, product: null, error: err.status === 404 ? "" : err.message, notFound: err.status === 404 });
      });
    return () => ctrl.abort();
  }, [code, token, attempt]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(state.product.code);
      toast.success("U kopjua");
    } catch {
      toast.error("Kopjimi dështoi", "Shfletuesi nuk e lejoi kopjimin.");
    }
  }

  const { loading, product, error, notFound } = state;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink-900">
        <ArrowLeft className="size-4" /> Kthehu te paneli
      </Link>

      {loading && <Spinner label="Po ngarkohet historiku…" />}

      {error && (
        <Alert className="mt-6" title="Detajet nuk u ngarkuan" onRetry={() => setAttempt((a) => a + 1)}>
          {error}
        </Alert>
      )}

      {notFound && (
        <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-rose-100">
            <PackageX className="size-7 text-rose-600" />
          </span>
          <h1 className="mt-4 text-xl font-bold">Vetura nuk u gjet</h1>
          <p className="mt-1 text-sm text-slate-500">
            Nuk ekziston asnjë veturë me VIN-in <span className="font-mono text-ink-900">{code}</span>.
          </p>
        </div>
      )}

      {product && (
        <div className="mt-5 animate-fade-in space-y-6">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex min-w-0 items-start gap-4">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
                  <Car className="size-7" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    Veturë · {product.year}
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {product.brand} {product.model}
                  </h1>
                  <button
                    onClick={copyCode}
                    className="group mt-2 inline-flex max-w-full items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-sm tracking-wide text-ink-800 transition hover:bg-slate-200"
                    title="Kopjo"
                  >
                    <span className="truncate">{product.code}</span>
                    <Copy className="size-3.5 shrink-0 text-slate-400 group-hover:text-slate-600" />
                  </button>
                </div>
              </div>
              <StatusBadge status={product.status} size="lg" />
            </div>

            <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <CalendarDays className="size-4 text-slate-400" />
                <dt>Në TrueTag që nga:</dt>
                <dd className="font-medium text-ink-900">{formatDate(product.createdAt, { dateStyle: "medium" })}</dd>
              </div>
              {product.createdBy && (
                <div className="flex items-center gap-2 text-slate-600">
                  <User className="size-4 text-slate-400" />
                  <dt>Nga:</dt>
                  <dd className="truncate font-medium text-ink-900">{product.createdBy}</dd>
                </div>
              )}
            </dl>

            <div className="mt-5">
              <VehicleSpecs product={product} />
            </div>

            <div className="mt-6">
              <HistorySummary product={product} />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="card p-5 sm:p-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Kilometrazhi</h2>
                <div className="flex gap-2">
                  <Link
                    to={`/verify/${encodeURIComponent(product.code)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
                  >
                    <ExternalLink className="size-4" /> Pasaporta publike
                  </Link>
                  <Link
                    to={`/report/${encodeURIComponent(product.code)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-ink-800"
                  >
                    <FileDown className="size-4" /> Raporti PDF
                  </Link>
                </div>
              </div>
              <MileageChart product={product} />
            </section>
            <TrustScore product={product} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <section className="card p-5 sm:p-7">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-bold">Historiku i plotë</h2>
                <span className="text-sm text-slate-500">{product.events?.length ?? 0} ngjarje</span>
              </div>
              <Timeline product={product} />
              <div className="mt-8">
                <AddEventForm
                  key={product.updatedAt}
                  product={product}
                  onAdded={(updated) => setState((s) => ({ ...s, product: updated }))}
                />
              </div>
            </section>

            <div className="space-y-6">
              <QrCard code={product.code} />
              <CompellioPanel product={product} onUpdated={(updated) => setState((s) => ({ ...s, product: updated }))} />
              <BlockchainPanel product={product} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}