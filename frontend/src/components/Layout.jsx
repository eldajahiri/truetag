import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Menu, PlusCircle, ScanSearch, X, FlaskConical, RotateCcw } from "lucide-react";
import Logo from "./Logo";
import ErrorBoundary from "./ErrorBoundary";
import { Button } from "./ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { initials } from "../utils/format";
import { USE_MOCK } from "../config";
import { resetMockDb } from "../api/mock";
import { IS_SIMULATED } from "../lib/blockchain";

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
  }`;

function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);

  function handleLogout() {
    logout();
    toast.info("U çkyçët me sukses", "Shihemi së shpejti!");
    navigate("/");
  }

  const links = (
    <>
      <NavLink to="/" end className={linkClass}>
        <ScanSearch className="size-4" /> Verifiko
      </NavLink>
      {user && (
        <>
          <NavLink to="/dashboard" className={linkClass}>
            <LayoutDashboard className="size-4" /> Paneli
          </NavLink>
          <NavLink to="/products/new" className={linkClass}>
            <PlusCircle className="size-4" /> Shto produkt
          </NavLink>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/95 backdrop-blur supports-[backdrop-filter]:bg-ink-950/80">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link to="/" aria-label="TrueTag – kryefaqja">
          <Logo light />
        </Link>

        <div className="ml-6 hidden items-center gap-1 md:flex">{links}</div>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-full bg-white/5 py-1 pl-1 pr-3 ring-1 ring-white/10">
                <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-xs font-bold text-white">
                  {initials(user.name || user.email)}
                </span>
                <span className="max-w-48 truncate text-sm text-slate-200" title={user.email}>
                  {user.email}
                </span>
              </div>
              <Button variant="light" size="sm" icon={LogOut} onClick={handleLogout}>
                Çkyçu
              </Button>
            </>
                    ) : (
            <>
              <Button variant="light" size="sm" onClick={() => navigate("/login")}>
                Kyçu
              </Button>
              <Button size="sm" onClick={() => navigate("/register")}>
                Regjistrohu
              </Button>
            </>
          )}
        </div>

        <button
          className="ml-auto rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Mbyll menunë" : "Hap menunë"}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </nav>

      {open && (
        <div className="animate-fade-in border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1">{links}</div>
          <div className="mt-3 border-t border-white/10 pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-sm text-slate-300">{user.email}</span>
                <Button variant="light" size="sm" icon={LogOut} onClick={handleLogout}>
                  Çkyçu
                </Button>
              </div>
                        ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="light" onClick={() => navigate("/login")}>
                  Kyçu
                </Button>
                <Button onClick={() => navigate("/register")}>Regjistrohu</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const toast = useToast();
  function handleReset() {
    resetMockDb();
    toast.success("Të dhënat demo u rivendosën");
    setTimeout(() => window.location.reload(), 600);
  }
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p>© {new Date().getFullYear()} TrueTag · Gjurmim i produkteve në Polygon</p>
        <div className="flex flex-wrap items-center gap-2">
          {USE_MOCK && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                <FlaskConical className="size-3.5" /> Mënyra demo
              </span>
              <button onClick={handleReset} className="inline-flex items-center gap-1 text-xs font-medium hover:text-ink-900">
                <RotateCcw className="size-3.5" /> Rivendos të dhënat
              </button>
            </>
          )}
          {IS_SIMULATED && (
            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200">
              Blockchain i simuluar
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const location = useLocation();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}