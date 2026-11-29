import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LogIn, Mail } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { Alert, Button, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { hasErrors, validateLogin } from "../utils/validation";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [values, setValues] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const update = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
    if (serverError) setServerError("");
  };

  const onBlur = (field) => () => {
    if (!values[field]) return;
    const errs = validateLogin(values);
    setErrors((er) => ({ ...er, [field]: errs[field] || "" }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return; // mbrojtje nga klikimi i dyfishtë

    const errs = validateLogin(values);
    setErrors(errs);
    if (hasErrors(errs)) {
      document.getElementById(Object.keys(errs)[0])?.focus();
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const user = await login(values.email.trim(), values.password, values.remember);
      toast.success("Mirë se erdhët!", `U kyçët si ${user.email}`);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message || "Kyçja dështoi. Provoni përsëri.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Kyçuni në llogari" subtitle="Mirë se u kthyet! Shkruani të dhënat tuaja për të vazhduar.">
      <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-5">
        {serverError && <Alert title="Kyçja dështoi">{serverError}</Alert>}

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
            autoComplete="current-password"
            placeholder="Shkruani fjalëkalimin"
            value={values.password}
            onChange={update("password")}
            onBlur={onBlur("password")}
            error={errors.password}
            disabled={loading}
          />
        </Field>

        <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={values.remember}
            onChange={update("remember")}
            className="size-4 rounded border-slate-300 accent-brand-600"
          />
          Më mbaj të kyçur në këtë pajisje
        </label>

        <Button type="submit" size="lg" icon={LogIn} loading={loading} className="w-full">
          {loading ? "Duke u kyçur…" : "Kyçu"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600">
        Nuk keni llogari?{" "}
        <Link to="/register" state={location.state} className="font-semibold text-brand-700 hover:text-brand-800 hover:underline">
          Regjistrohuni
        </Link>
      </p>
    </AuthLayout>
  );
}