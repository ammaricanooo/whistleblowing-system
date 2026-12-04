"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/AuthProvider";

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function getScrollSnapshot() {
  return window.scrollY > 0;
}

function getServerScrollSnapshot() {
  return false;
}

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isStaff, signOut, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isScrolled = useSyncExternalStore(
    subscribeScroll,
    getScrollSnapshot,
    getServerScrollSnapshot
  );

  const navItems = [
    { href: "/", label: "Beranda" },
    { href: "/lapor", label: "Buat Laporan" },
    { href: "/lacak", label: "Lacak Tiket" },
    ...(user && !user.isAnonymous
      ? [{ href: "/laporan-saya", label: "Laporan Saya" }]
      : []),
    ...(isStaff ? [{ href: "/admin", label: "Panel Verifikator" }] : []),
  ];

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-40 bg-white transition-colors ${
        isScrolled ? "border-b border-slate-200" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <div className="flex items-center gap-2">
            <Image
              src="/images/logo-kota-bogor.svg"
              alt="Lambang Kota Bogor"
              width={26}
              height={32}
              className="h-8 w-auto object-contain"
              priority
            />
            <Image
              src="/images/logo-kemenpppa.svg"
              alt="Logo Pemberdayaan Perempuan dan Perlindungan Anak"
              width={28}
              height={25}
              className="h-7 w-auto object-contain"
              priority
            />
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-slate-900">
              WBS DP3AP2KB
            </span>
            <span className="block text-[11px] text-slate-500">
              Pemerintah Kota Bogor
            </span>
          </div>
        </Link>

        <nav
          className="hidden items-center gap-6 md:flex"
          aria-label="Utama"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors ${
                  active
                    ? "font-semibold text-slate-900"
                    : "font-medium text-slate-500 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          {loading ? (
            <span className="text-xs text-slate-400">Memuat...</span>
          ) : user && !user.isAnonymous ? (
            <div className="flex items-center gap-4">
              <div className="text-right leading-tight">
                <p className="max-w-[150px] truncate text-xs font-medium text-slate-900">
                  {profile?.displayName || user.email}
                </p>
                <p className="text-[11px] capitalize text-slate-500">
                  {profile?.role || "pelapor"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
              >
                Keluar
              </button>
            </div>
          ) : (
            <Link
              href="/masuk"
              className="inline-flex items-center justify-center bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Masuk
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-8 w-8 flex-col items-center justify-center gap-1.5 text-slate-900 focus:outline-none md:hidden"
          aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={mobileOpen}
        >
          <span
            className={`block h-0.5 w-5 bg-slate-900 transition-transform duration-150 ${
              mobileOpen ? "translate-y-1 rotate-45" : ""
            }`}
          />
          <span
            className={`block h-0.5 w-5 bg-slate-900 transition-transform duration-150 ${
              mobileOpen ? "-translate-y-1 -rotate-45" : ""
            }`}
          />
        </button>
      </div>

      {mobileOpen && (
        <div className="bg-white px-4 pb-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-1.5 text-sm ${
                    active
                      ? "font-semibold text-slate-900"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2">
              {user && !user.isAnonymous ? (
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setMobileOpen(false);
                  }}
                  className="py-1.5 text-left text-sm font-medium text-slate-700 hover:text-slate-900"
                >
                  Keluar ({profile?.displayName || user.email})
                </button>
              ) : (
                <Link
                  href="/masuk"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex w-full items-center justify-center bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Masuk / Portal Petugas
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
