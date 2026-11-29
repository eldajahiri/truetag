import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Check, Mail, User, UserPlus, X } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { Alert, Button, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PASSWORD_RULES, hasErrors, passwordStrength, validateRegister } from "../utils/validation";

const EMPTY = { firstName: "", lastName: "", email: "", password: "", confirmPassword: "", terms: false };

/** Shiriti i fortësisë + lista e rregullave me ✓ / ✗ */
function PasswordStrength({ password }) {
  const { score, label, color } = passwordStrength(password);
  if (!password) return null;
  return (
    <div className="mt-3 animate-fade-in space-y-3">
      <div className="flex items-center gap-3">
        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${i <= score ? color : "bg-slate-200"}`} />
          ))}
        </div>
        <span className="w-24 text-right text-xs font-semibold text-slate-600">{label}</span>
      </div>
      <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <li key={rule.key} className={`flex items-center gap-1.5 transition-colors ${ok ? "text-emerald-700" : "text-slate-500"}`}>
              {ok ? <Check className="size-3.5 shrink-0" /> : <X className="size-3.5 shrink-0 text-slate-400" />}
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Register() {
  const { register, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const update = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((er) => {
      const next = { ...er, [field]: "" };
      if (field === "password" && er.confirmPassword) next.confirmPassword = "";
      return next;
    });
    if (serverError) setServerError("");
  };

  // Kontrolli i fushës sapo përdoruesi largohet prej saj
  const onBlur = (field) => () => {
    if (!values[field]) return;
    const errs = validateRegister(values);
    setErrors((er) => ({ ...er, [field]: errs[field] || "" }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    const errs = validateRegister(values);
    setErrors(errs);
    if (hasErrors(errs)) {
      const first = ["firstName", "lastName", "email", "password", "confirmPassword", "terms"].find((k) => errs[k]);
      document.getElementById(first)?.focus();
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const user = await register({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      toast.success("Llogaria u krijua!", `Mirë se erdhët, ${user.firstName || user.name}.`);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.status === 409) {
        setErrors((er) => ({ ...er, email: err.message || "Ekziston tashmë një llogari me këtë email." }));
        document.getElementById("email")?.focus();
      } else {
        setServerError(err.message || "Regjistrimi dështoi. Provoni përsëri.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Krijoni llogari" subtitle="Plotësoni të dhënat për të regjistruar dhe menaxhuar produktet tuaja.">
      <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-5">
        {serverError && <Alert title="Regjistrimi dështoi">{serverError}</Alert>}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="firstName" label="Emri" error={errors.firstName} required>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="firstName"
                autoComplete="given-name"
                placeholder="p.sh. Arta"
                value={values.firstName}
                onChange={update("firstName")}
                onBlur={onBlur("firstName")}
                error={errors.firstName}
                disabled={loading}
                maxLength={30}
                className="pl-10"
              />
            </div>
          </Field>
          <Field id="lastName" label="Mbiemri" error={errors.lastName} required>
            <Input
              id="lastName"
              autoComplete="family-name"
              placeholder="p.sh. Krasniqi"
              value={values.lastName}
              onChange={update("lastName")}
              onBlur={onBlur("lastName")}
              error={errors.lastName}
              disabled={loading}
              maxLength={30}
            />
          </Field>
        </div>

        <Field id="email" label="Email-i" error={errors.email} required>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="emri@shembull.com"
              value={values.email}
              onChange={update("email")}
              onBlur={onBlur("email")}
              error={errors.email}
              disabled={loading}
              className="pl-10"
            />
          </div>
        </Field>

        <Field id="password" label="Fjalëkalimi" error={errors.password} required>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Krijoni një fjalëkalim"
            value={values.password}
            onChange={update("password")}
            onBlur={onBlur("password")}
            error={errors.password}
            disabled={loading}
            maxLength={64}
          />
          <PasswordStrength password={values.password} />
        </Field>

        <Field id="confirmPassword" label="Konfirmo fjalëkalimin" error={errors.confirmPassword} required>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Shkruani fjalëkalimin përsëri"
            value={values.confirmPassword}
            onChange={update("confirmPassword")}
            onBlur={onBlur("confirmPassword")}
            error={errors.confirmPassword}
            disabled={loading}
            maxLength={64}
          />
          {values.confirmPassword && !errors.confirmPassword && values.confirmPassword === values.password && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-emerald-700">
              <Check className="size-4" /> Fjalëkalimet përputhen
            </p>
          )}
        </Field>

        <div>
          <label className="flex cursor-pointer select-none items-start gap-2.5 text-sm text-slate-600">
            <input
              id="terms"
              type="checkbox"
              checked={values.terms}
              onChange={update("terms")}
              disabled={loading}
              aria-invalid={!!errors.terms}
              className="mt-0.5 size-4 rounded border-slate-300 accent-brand-600"
            />
            <span>
              Pranoj <span className="font-semibold text-ink-800">kushtet e përdorimit</span> dhe{" "}
              <span className="font-semibold text-ink-800">politikën e privatësisë</span>.
            </span>
          </label>
          {errors.terms && <p className="mt-1.5 animate-fade-in text-sm text-rose-600">{errors.terms}</p>}
        </div>

        <Button type="submit" size="lg" icon={UserPlus} loading={loading} className="w-full">
          {loading ? "Duke krijuar llogarinë…" : "Krijo llogarinë"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600">
        Keni tashmë llogari?{" "}
        <Link to="/login" state={location.state} className="font-semibold text-brand-700 hover:text-brand-800 hover:underline">
          Kyçuni
        </Link>
      </p>
    </AuthLayout>
  );
}