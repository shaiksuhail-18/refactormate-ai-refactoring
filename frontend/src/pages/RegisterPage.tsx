import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Code2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/api";
import { Navbar } from "../components/layout/Navbar";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const usernameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passRef = useRef<HTMLInputElement | null>(null);

  const nameError = touched.fullName && fullName.trim().length < 2 ? "Enter your full name (min 2 chars)." : null;
  const userError =
    touched.username && !/^[a-zA-Z0-9_-]{3,32}$/.test(username.trim())
      ? "Username must be 3-32 characters (letters, numbers, _ or -)."
      : null;
  const emailError =
    touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "Enter a valid email address."
      : null;
  const passError =
    touched.password && (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
      ? "Password must be at least 8 characters and include a letter and a number."
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTouched({ fullName: true, username: true, email: true, password: true });

    if (fullName.trim().length < 2) {
      nameRef.current?.focus();
      return;
    }
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username.trim())) {
      usernameRef.current?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      emailRef.current?.focus();
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      passRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
      });
      navigate("/workspace", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Could not create your account right now.");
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
              <h1 className="text-xl font-bold text-white">Create your account</h1>
              <p className="text-xs text-slate-400">Start analyzing and refactoring code with AI</p>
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

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-fullname" className="block text-sm font-medium text-slate-200">
                Full name <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={nameRef}
                id="reg-fullname"
                name="full_name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "reg-name-err" : undefined}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                placeholder="Shaik Suhail"
                className="mt-1.5 block min-h-12 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3.5 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              {nameError && <p id="reg-name-err" className="mt-1 text-xs text-rose-300">{nameError}</p>}
            </div>

            <div>
              <label htmlFor="reg-username" className="block text-sm font-medium text-slate-200">
                Username <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={usernameRef}
                id="reg-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                aria-invalid={Boolean(userError)}
                aria-describedby="reg-user-help"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, username: true }))}
                placeholder="shaiksuhail"
                className="mt-1.5 block min-h-12 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3.5 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <p id="reg-user-help" className={`mt-1 text-xs ${userError ? "text-rose-300" : "text-slate-400"}`}>
                {userError || "3-32 characters: letters, numbers, underscores, or hyphens."}
              </p>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-200">
                Email address <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={emailRef}
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                enterKeyHint="next"
                required
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "reg-email-err" : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="you@domain.com"
                className="mt-1.5 block min-h-12 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3.5 py-2.5 text-base text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              {emailError && <p id="reg-email-err" className="mt-1 text-xs text-rose-300">{emailError}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-200">
                Password <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={passRef}
                  id="reg-password"
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  required
                  minLength={8}
                  aria-invalid={Boolean(passError)}
                  aria-describedby="reg-pass-help"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="Create a strong password"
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
              <p id="reg-pass-help" className={`mt-1 text-xs ${passError ? "text-rose-300" : "text-slate-400"}`}>
                {passError || "At least 8 characters with at least one letter and one number."}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-sky-400 hover:text-sky-300">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
