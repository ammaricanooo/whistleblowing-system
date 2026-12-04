"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KeyRound, Loader2, Lock, Mail, User } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";
import { formatFirebaseAuthError } from "@/lib/firebase-errors";

export default function MasukPage() {
  const router = useRouter();
  const {
    user,
    isStaff,
    loading,
    configured,
    signInEmail,
    registerEmail,
    signInWithGoogle,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && !user.isAnonymous) {
      router.replace(isStaff ? "/admin" : "/laporan-saya");
    }
  }, [loading, user, isStaff, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError("Konfigurasi Firebase belum diisi di .env.local.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await signInEmail(email.trim(), password);
      } else {
        if (password.length < 6) {
          throw new Error("Kata sandi minimal 6 karakter.");
        }
        await registerEmail(name, email.trim(), password);
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    if (!configured) {
      setError("Konfigurasi Firebase belum diisi di .env.local.");
      return;
    }
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-slate-900">
            Portal Akun & Verifikator
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Masuk untuk memantau riwayat laporan Anda atau mengakses Panel
            Verifikator DP3AP2KB Kota Bogor.
          </p>
        </div>

        <div className="border border-slate-200 bg-white">
          <div className="grid grid-cols-2 border-b border-slate-200 divide-x divide-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-50 text-slate-600 hover:text-slate-900"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-50 text-slate-600 hover:text-slate-900"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Nama Lengkap / Alias
                  </label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama atau alias"
                      className="w-full border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Alamat Email
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1">
                  <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              {error && (
                <div className="border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                {mode === "login" ? "Masuk" : "Buat Akun"}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400">atau</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogle()}
              className="inline-flex w-full items-center justify-center gap-2.5 border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Lanjutkan dengan Google
            </button>
          </div>

          <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-xs text-slate-600">
            Ingin melapor tanpa akun?{" "}
            <Link
              href="/lapor"
              className="font-semibold text-slate-900 underline underline-offset-4"
            >
              Kirim laporan anonim
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
