import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Car, CheckCircle2, Gauge, Globe2, Loader2, MapPin, PackagePlus, Wand2, AlertCircle } from "lucide-react";
import { api } from "../api";
import { Alert, Button, Field, Input, Textarea } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { CATEGORIES, FUELS } from "../utils/status";
import { decodeVin, formatKm } from "../utils/history";
import { generateCode, hasErrors, normalizeCode, validateCode, validateProduct } from "../utils/validation";

const DUPLICATE_MSG = "Ky VIN është regjistruar tashmë.";
const EMPTY = { brand: "", model: "", year: "", code: "", origin: "", fuel: "diesel", engine: "", color: "", condition: "used", mileage: "", note: "" };
const FIELD_ORDER = ["brand", "model", "year", "origin", "code", "fuel", "engine", "color", "condition", "mileage", "note"];

/** Butona të mëdhenj për zgjedhje (karburanti, gjendja) */
function ChoiceCard({ name, value, checked, onChange, icon: Icon, label, disabled }) {
  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl p-4 text-center text-sm font-semibold ring-inset transition ${
        checked ? "bg-brand-50 text-brand-800 ring-2 ring-brand-500" : "bg-white text-slate-600 ring-1 ring-slate-300 hover:ring-slate-400"
      } ${disabled ? "pointer-events-none opacity-60" : ""}`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {Icon && <Icon className="size-6" />}
      {label}
    </label>
  );
}

function FieldError({ id, error }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 flex animate-fade-in items-start gap-1.5 text-sm text-rose-600">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      {error}
    </p>
  );
}

export default function AddProduct() {
  const { token } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [codeCheck, setCodeCheck] = useState({ checking: false, takenCode: "", freeCode: "" });

  const cat = CATEGORIES.car;

  const update = (field) => (e) => {
    let value = e.target.value;
    if (field === "code") value = value.toUpperCase();
    if (field === "year" || field === "mileage") value = value.replace(/[^\d]/g, "");
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((er) => ({ ...er, [field]: "" }));
    if (serverError) setServerError("");
  };

  const onBlur = (field) => () => {
    if (!values[field]) return;
    const errs = validateProduct(values);
    setErrors((er) => ({ ...er, [field]: errs[field] || "" }));
    if (field === "code" && !errs.code) checkDuplicate(values.code);
  };

  // Kontrollon në server nëse VIN / numri serik ekziston
  async function checkDuplicate(raw) {
    const code = normalizeCode(raw);
    if (validateCode(code)) return;
    setCodeCheck((c) => ({ ...c, checking: true }));
    try {
      await api.getProduct(code, token);
      setCodeCheck({ checking: false, takenCode: code, freeCode: "" });
      setErrors((er) => ({ ...er, code: DUPLICATE_MSG }));
    } catch (err) {
      setCodeCheck({ checking: false, takenCode: "", freeCode: err.status === 404 ? code : "" });
    }
  }

  function handleGenerate() {
    const code = generateCode();
    setValues((v) => ({ ...v, code }));
    setErrors((er) => ({ ...er, code: "" }));
    checkDuplicate(code);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    const errs = validateProduct(values);
    const code = normalizeCode(values.code);
    if (!errs.code && codeCheck.takenCode === code) errs.code = DUPLICATE_MSG;
    setErrors(errs);
    if (hasErrors(errs)) {
      const first = FIELD_ORDER.find((k) => errs[k]);
      document.getElementById(first)?.focus();
      document.getElementById(first)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const product = await api.createProduct(
        {
          category: "car",
          brand: values.brand.trim(),
          model: values.model.trim(),
          year: Number(values.year),
          code,
          origin: values.origin.trim(),
          condition: values.condition,
          fuel: values.fuel,
          engine: values.engine.trim(),
          color: values.color.trim(),
          mileage: values.mileage !== "" ? Number(values.mileage) : null,
          note: values.note.trim(),
        },
        token
      );
      toast.success("Vetura u regjistrua", `${product.brand} ${product.model} (${product.code})`);
      if (product.compellioWarning) toast.warning("Nuk u ruajt në Compellio", product.compellioWarning);
      navigate(`/products/${encodeURIComponent(product.code)}`);
    } catch (err) {
      if (err.status === 409) {
        setErrors((er) => ({ ...er, code: err.message || DUPLICATE_MSG }));
        setCodeCheck({ checking: false, takenCode: code, freeCode: "" });
        document.getElementById("code")?.focus();
      } else {
        setServerError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  const normalized = normalizeCode(values.code);
  const vin = !validateCode(normalized) ? decodeVin(normalized) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink-900">
        <ArrowLeft className="size-4" /> Kthehu te paneli
      </Link>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Regjistro veturë të re</h1>
      <p className="mt-1 text-sm text-slate-600">Fushat me * janë të detyrueshme.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <form noValidate onSubmit={handleSubmit} className="card space-y-6 p-5 sm:p-7">
          {serverError && (
            <Alert title="Vetura nuk u ruajt" onRetry={() => document.getElementById("submit-product")?.click()}>
              {serverError}
            </Alert>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="brand" label="Marka" error={errors.brand} required>
              <Input
                id="brand"
                value={values.brand}
                onChange={update("brand")}
                onBlur={onBlur("brand")}
                error={errors.brand}
                placeholder={cat.brandPlaceholder}
                maxLength={30}
                disabled={loading}
              />
            </Field>
            <Field id="model" label="Modeli" error={errors.model} required>
              <Input
                id="model"
                value={values.model}
                onChange={update("model")}
                onBlur={onBlur("model")}
                error={errors.model}
                placeholder={cat.modelPlaceholder}
                maxLength={40}
                disabled={loading}
              />
            </Field>
            <Field id="year" label="Viti i prodhimit" error={errors.year} required>
              <Input
                id="year"
                inputMode="numeric"
                value={values.year}
                onChange={update("year")}
                onBlur={onBlur("year")}
                error={errors.year}
                placeholder={`p.sh. ${new Date().getFullYear() - 5}`}
                maxLength={4}
                disabled={loading}
              />
            </Field>
            <Field id="origin" label="Vendi i prodhimit" error={errors.origin} required>
              <Input
                id="origin"
                value={values.origin}
                onChange={update("origin")}
                onBlur={onBlur("origin")}
                error={errors.origin}
                placeholder="p.sh. Wolfsburg, Gjermani"
                disabled={loading}
              />
            </Field>
          </div>

          <Field
            id="code"
            label={cat.codeLabel}
            error={errors.code}
            required
            hint={cat.codeHint}
            action={
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
              >
                <Wand2 className="size-3.5" /> Gjenero për provë
              </button>
            }
          >
            <div className="relative">
              <Input
                id="code"
                value={values.code}
                onChange={update("code")}
                onBlur={onBlur("code")}
                error={errors.code}
                placeholder={cat.codePlaceholder}
                autoComplete="off"
                spellCheck={false}
                maxLength={17}
                disabled={loading}
                className="pr-16 font-mono tracking-wide"
              />
              <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
                <span className={`text-xs tabular-nums ${normalized.length === 17 ? "text-emerald-600" : "text-slate-400"}`}>
                  {normalized.length}/17
                </span>
                {codeCheck.checking ? (
                  <Loader2 className="size-4 animate-spin text-slate-400" />
                ) : codeCheck.freeCode && codeCheck.freeCode === normalized && !errors.code ? (
                  <CheckCircle2 className="size-4 text-emerald-500" aria-label="I lirë" />
                ) : null}
              </span>
            </div>
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink-800">
              Karburanti <span className="text-rose-500">*</span>
            </legend>
            <div id="fuel" tabIndex={-1} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Object.entries(FUELS).map(([key, label]) => (
                <ChoiceCard key={key} name="fuel" value={key} checked={values.fuel === key} onChange={update("fuel")} label={label} disabled={loading} />
              ))}
            </div>
            <FieldError id="fuel" error={errors.fuel} />
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="engine" label="Motori (opsional)" error={errors.engine}>
              <Input
                id="engine"
                value={values.engine}
                onChange={update("engine")}
                error={errors.engine}
                placeholder="p.sh. 2.0 TDI · 150 KS"
                maxLength={40}
                disabled={loading}
              />
            </Field>
            <Field id="color" label="Ngjyra (opsional)" error={errors.color}>
              <Input id="color" value={values.color} onChange={update("color")} error={errors.color} placeholder="p.sh. E zezë" maxLength={20} disabled={loading} />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-ink-800">
                Gjendja <span className="text-rose-500">*</span>
              </legend>
              <div id="condition" tabIndex={-1} className="grid grid-cols-2 gap-2">
                <ChoiceCard name="condition" value="new" checked={values.condition === "new"} onChange={update("condition")} label="E re" disabled={loading} />
                <ChoiceCard
                  name="condition"
                  value="used"
                  checked={values.condition === "used"}
                  onChange={update("condition")}
                  label="E përdorur"
                  disabled={loading}
                />
              </div>
              <FieldError id="condition" error={errors.condition} />
            </fieldset>

            <Field
              id="mileage"
              label="Kilometrazhi aktual"
              error={errors.mileage}
              required={values.condition === "used"}
              hint="Vetëm numra, pa pika (p.sh. 125000)."
            >
              <div className="relative">
                <Gauge className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="mileage"
                  inputMode="numeric"
                  value={values.mileage}
                  onChange={update("mileage")}
                  onBlur={onBlur("mileage")}
                  error={errors.mileage}
                  placeholder="0"
                  maxLength={7}
                  disabled={loading}
                  className="pl-10 pr-12"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">km</span>
              </div>
            </Field>
          </div>

          <Field id="note" label="Shënim (opsional)" error={errors.note} hint={`${values.note.length}/200`}>
            <Textarea
              id="note"
              rows={3}
              value={values.note}
              onChange={update("note")}
              error={errors.note}
              placeholder="p.sh. Paketa S-Line, gomat e dimrit të reja"
              maxLength={200}
              disabled={loading}
            />
          </Field>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => navigate("/dashboard")} disabled={loading}>
              Anulo
            </Button>
            <Button id="submit-product" type="submit" icon={PackagePlus} loading={loading}>
              {loading ? "Duke ruajtur…" : "Regjistro veturën"}
            </Button>
          </div>
        </form>

        {/* Parapamja */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Parapamja</p>
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-br from-ink-900 to-ink-700 p-5 text-white">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-white/10">
                  <Car className="size-6 text-brand-300" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">
                    {[values.brand.trim(), values.model.trim()].filter(Boolean).join(" ") || "Marka dhe modeli"}
                  </p>
                  <p className="text-sm text-slate-400">
                    {FUELS[values.fuel]}
                    {values.year && ` · ${values.year}`}
                  </p>
                </div>
              </div>
              <p className="mt-4 truncate font-mono text-xs tracking-wide text-brand-300">{normalized || cat.codePlaceholder}</p>
            </div>
            <dl className="space-y-3 p-5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Gjendja</dt>
                <dd className="font-medium">{values.condition === "new" ? "E re" : "E përdorur"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Kilometrazhi</dt>
                <dd className="font-medium">{values.mileage ? formatKm(Number(values.mileage)) : "—"}</dd>
              </div>
              {values.engine.trim() && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Motori</dt>
                  <dd className="truncate font-medium">{values.engine.trim()}</dd>
                </div>
              )}
              {vin?.country && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Prodhuesi sipas VIN</dt>
                  <dd className="flex items-center gap-1 font-medium">
                    <Globe2 className="size-3.5 text-slate-400" /> {vin.country}
                  </dd>
                </div>
              )}
              {vin?.modelYear && (
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Viti sipas VIN</dt>
                  <dd className={`font-medium ${values.year && Math.abs(vin.modelYear - Number(values.year)) > 1 ? "text-amber-700" : ""}`}>
                    {vin.modelYear}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Prodhuar në</dt>
                <dd className="flex items-center gap-1 truncate font-medium">
                  <MapPin className="size-3.5 text-slate-400" /> {values.origin.trim() || "—"}
                </dd>
              </div>
            </dl>
          </div>
          <p className="mt-3 px-1 text-xs text-slate-500">
            Pas regjistrimit mund të shtoni historikun (servise, aksidente, pronarë, kontrolle teknike) dhe ta ruani veturën në blockchain.
          </p>
        </aside>
      </div>
    </div>
  );
}