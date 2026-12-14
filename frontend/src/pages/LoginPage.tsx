import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Code2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";
import { Navbar } from "../components/layout/Navbar";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/dashboard";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ identifier?: boolean; password?: boolean }>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const idInputRef = useRef<HTMLInputElement | null>(null);
  const passInputRef = useRef<HTMLInputElement | null>(null);

  const idInvalid = Boolean(touched.identifier && identifier.trim().length < 3);
  const passInvalid = Boolean(touched.password && password.length === 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTouched({ identifier: true, password: true });

    if (identifier.trim().length < 3) {
      idInputRef.current?.focus();
      return;
    }
    if (!password) {
      passInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      navigate(fromPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Unable to sign in right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-slate-100">
      <Navbar />
      <main className="grid-backdrop flex min-h-[calc(100vh-68px)] items-center justify-center px-4 py-12">
        <div className="glass-card w-full max-w-md rounded-2xl p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Sign in to RefactorMate</h1>
              <p className="text-xs text-slate-400">Access your workspace, history, and projects</p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              aria-live="assertive"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-identifier" className="block text-sm font-medium text-slate-200">
                Email or username <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={idInputRef}
                id="login-identifier"
                name="username"
                type="text"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                aria-invalid={idInvalid}
                aria-describedby={idInvalid ? "login-id-err" : undefined}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                onBlur={() => setTouched((t) => ({ ...t, identifier: true }))}
                placeholder="you@example.com or username"
                className="mt-1.5 block min-h-12 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3.5 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              {idInvalid && (
                <p id="login-id-err" className="mt-1.5 text-xs text-rose-300">
                  Enter your email address or username (at least 3 characters).
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-200">
                  Password <span aria-hidden="true" className="text-rose-400">*</span>
                </label>
              </div>
              <div className="relative mt-1.5">
                <input
                  ref={passInputRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  aria-invalid={passInvalid}
                  aria-describedby={passInvalid ? "login-pass-err" : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="Enter your password"
                  className="block min-h-12 w-full rounded-xl border border-slate-700 bg-[#070b17] py-2.5 pl-3.5 pr-12 text-base text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passInvalid && (
                <p id="login-pass-err" className="mt-1.5 text-xs text-rose-300">
                  Password is required.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            New to RefactorMate?{" "}
            <Link to="/register" className="font-semibold text-sky-400 hover:text-sky-300">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
