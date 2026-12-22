"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Sparkles,
} from "lucide-react";
import { loginAction, type LoginState } from "@/app/actions/auth";

const DEMO_ACCOUNTS = [
  {
    label: "Ketua RT",
    identifier: "ketua@rt04.id",
    password: "rt04aman",
    badge: "Pengurus",
  },
  {
    label: "Bendahara",
    identifier: "bendahara@rt04.id",
    password: "kasrt04",
    badge: "Keuangan",
  },
  {
    label: "Warga",
    identifier: "warga@rt04.id",
    password: "warga123",
    badge: "Warga",
  },
] as const;

const initialState: LoginState = {};

export function LoginForm({ idleExpired = false }: { idleExpired?: boolean }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const fillDemo = (demoIdentifier: string, demoPassword: string) => {
    setIdentifier(demoIdentifier);
    setPassword(demoPassword);
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
          Layanan Online
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Masuk ke Portal RT
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Gunakan email atau nomor HP yang terdaftar untuk mengakses layanan
          lingkungan RT.
        </p>
      </div>

      {idleExpired && !state.error && (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Sesi Anda berakhir otomatis karena tidak ada aktivitas selama 3 menit.
            Silakan masuk kembali.
          </span>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="identifier"
            className="block text-sm font-medium text-slate-700"
          >
            Email atau No. HP
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="contoh: ketua@rt04.id atau 0812..."
              aria-invalid={Boolean(state.fieldErrors?.identifier)}
              className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          {state.fieldErrors?.identifier && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {state.fieldErrors.identifier}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Kata Sandi
            </label>
            <span className="text-xs font-medium text-emerald-700">
              Lupa sandi? Hubungi pengurus RT
            </span>
          </div>
          <div className="relative mt-1.5">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              aria-invalid={Boolean(state.fieldErrors?.password)}
              className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {state.fieldErrors?.password && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {state.fieldErrors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              name="remember"
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <span>Ingat saya di perangkat ini</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memverifikasi...</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              <span>Masuk Sekarang</span>
            </>
          )}
        </button>
      </form>

      {/* Demo quick-fill helper */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
          <span>Akun Demo (Klik untuk isi otomatis)</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.identifier}
              type="button"
              onClick={() => fillDemo(acc.identifier, acc.password)}
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50"
            >
              <span className="text-xs font-semibold text-slate-800">
                {acc.label}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">
                {acc.badge}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
