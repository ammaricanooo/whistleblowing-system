import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <Image
            src="/images/logo-kota-bogor.svg"
            alt="Lambang Kota Bogor"
            width={28}
            height={35}
            className="h-9 w-auto shrink-0 object-contain"
          />
          <div>
            <p className="font-semibold text-slate-900">
              Whistleblowing System — DP3AP2KB Kota Bogor
            </p>
            <p className="mt-1 text-slate-500">
              Dinas Pemberdayaan Perempuan dan Perlindungan Anak serta
              Pengendalian Penduduk dan Keluarga Berencana Kota Bogor.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <Link href="/lapor" className="hover:text-slate-900">
            Buat Laporan
          </Link>
          <Link href="/lacak" className="hover:text-slate-900">
            Lacak Tiket
          </Link>
          <Link href="/laporan-saya" className="hover:text-slate-900">
            Laporan Saya
          </Link>
          <Link href="/masuk" className="hover:text-slate-900">
            Portal Akun
          </Link>
        </div>
      </div>
    </footer>
  );
}
