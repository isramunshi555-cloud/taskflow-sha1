
import { useState } from "react";
import { saveToken } from "./services/taskService";
import {
  ClipboardList,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";

// Production and local API configuration
const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth`;

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isRegister = mode === "register";

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (isRegister && name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? "register" : "login";

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(isRegister ? { name: name.trim() } : {}),
          email: email.trim(),
          password,
        }),
      });

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          "Invalid server response. Please try again."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Authentication failed."
        );
      }

      const token = result.data?.token;

      if (!token) {
        throw new Error(
          "Server did not return an authentication token."
        );
      }

      saveToken(token);

      setSuccess(
        isRegister
          ? "Account created successfully!"
          : "Login successful!"
      );

      onAuthenticated();
    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          "Unable to connect to the server. Check your connection and try again."
        );
      } else {
        setError(
          err.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    if (loading) return;

    setMode(isRegister ? "login" : "register");
    setError("");
    setSuccess("");
    setPassword("");
  };

  const inputClass =
    "w-full bg-transparent py-3 pl-11 pr-11 text-sm text-slate-800 outline-none placeholder:text-slate-400";

  const inputWrapperClass =
    "flex items-center rounded-xl border border-slate-200 bg-white transition-all duration-200 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <main className="flex min-h-screen bg-white">
      {/* LEFT BRANDING PANEL */}
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 p-12 text-white lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/20 backdrop-blur">
            <ClipboardList size={26} />
          </div>

          <span className="text-2xl font-bold tracking-tight">
            TaskFlow
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <span className="mb-6 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold tracking-[0.2em] text-indigo-100 backdrop-blur">
            YOUR PRODUCTIVITY SPACE
          </span>

          <h1 className="text-5xl font-bold leading-[1.15] tracking-tight xl:text-6xl">
            Turn your
            <br />
            plans into
            <br />
            <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">
              progress.
            </span>
          </h1>

          <p className="mt-7 max-w-md text-base leading-8 text-indigo-100/80">
            Organize your work, manage priorities, and keep
            everything moving forward in one place.
          </p>

          <div className="mt-10 space-y-5">
            {[
              "Everything organized in one workspace",
              "Track tasks and monitor your progress",
              "Stay focused on what matters",
            ].map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3 text-sm font-medium text-indigo-50"
              >
                <CheckCircle2
                  size={20}
                  className="shrink-0 text-indigo-300"
                />
                {feature}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-sm text-indigo-200/70">
          Make every day productive.
        </div>
      </section>

      {/* RIGHT AUTHENTICATION PANEL */}
      <section className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-5 py-10 sm:px-10 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* MOBILE BRAND */}
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
              <ClipboardList size={24} />
            </div>

            <span className="text-2xl font-bold tracking-tight text-slate-900">
              TaskFlow
            </span>
          </div>

          {/* HEADING */}
          <div className="mb-9">
            <span className="text-xs font-bold tracking-[0.2em] text-indigo-600">
              {isRegister ? "GET STARTED" : "WELCOME BACK"}
            </span>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {isRegister
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isRegister
                ? "Create your account to start managing your tasks."
                : "Sign in to continue to your workspace."}
            </p>
          </div>

          {/* AUTH FORM */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label htmlFor="auth-name" className={labelClass}>
                  Full name
                </label>

                <div className={inputWrapperClass}>
                  <User
                    size={18}
                    className="ml-4 shrink-0 text-slate-400"
                  />

                  <input
                    id="auth-name"
                    type="text"
                    placeholder="Enter your full name"
                    className={inputClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={50}
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className={labelClass}>
                Email address
              </label>

              <div className={inputWrapperClass}>
                <Mail
                  size={18}
                  className="ml-4 shrink-0 text-slate-400"
                />

                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@example.com"
                  className={inputClass}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className={labelClass}>
                Password
              </label>

              <div className={inputWrapperClass}>
                <Lock
                  size={18}
                  className="ml-4 shrink-0 text-slate-400"
                />

                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 8 characters"
                  className={inputClass}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="mr-3 flex shrink-0 items-center justify-center text-slate-400 transition hover:text-indigo-600"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
              >
                {error}
              </div>
            )}

            {/* SUCCESS MESSAGE */}
            {success && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
              >
                {success}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-xl bg-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl hover:shadow-indigo-600/25 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Please wait...
                </>
              ) : (
                <>
                  {isRegister ? "Create account" : "Sign in"}

                  <ArrowRight
                    size={19}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* SWITCH AUTH MODE */}
          <div className="mt-8 text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={switchMode}
              disabled={loading}
              className="ml-2 font-bold text-indigo-600 transition hover:text-indigo-800 disabled:opacity-50"
            >
              {isRegister ? "Sign in" : "Create account"}
            </button>
          </div>

          {/* SECURITY NOTE */}
          <div className="mt-12 flex items-center justify-center gap-2 border-t border-slate-200 pt-6 text-xs text-slate-400">
            <ShieldCheck size={16} />
            Your workspace is protected with secure authentication.
          </div>
        </div>
      </section>
    </main>
  );
}
