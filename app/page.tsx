import Link from "next/link";
import { AGENCY_INFO, VIOLATION_CATEGORIES } from "@/lib/constants";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Kirim Pengaduan & Bukti",
    description:
      "Isi formulir dugaan pelanggaran secara anonim atau menggunakan akun, serta unggah bukti pendukung.",
  },
  {
    step: "02",
    title: "Terima Nomor Tiket & PIN",
    description:
      "Sistem menerbitkan Nomor Tiket dan PIN Rahasia terenkripsi SHA-256 untuk pemantauan kasus.",
  },
  {
    step: "03",
    title: "Verifikasi & Investigasi",
    description:
      "Tim Verifikator DP3AP2KB menelaah unsur 4W+1H, memeriksa bukti, dan melakukan penelusuran.",
  },
  {
    step: "04",
    title: "Tindak Lanjut & Tanggapan",
    description:
      "Pelapor menerima pembaruan status serta tanggapan resmi melalui halaman Lacak Tiket atau Akun.",
  },
];

const REPORT_ELEMENTS = [
  {
    code: "WHAT",
    title: "Apa Pelanggarannya",
    detail: "Jenis dugaan pelanggaran atau penyimpangan secara spesifik.",
  },
  {
    code: "WHO",
    title: "Siapa yang Terlibat",
    detail: "Nama, jabatan, atau unit kerja pihak yang diduga terlibat.",
  },
  {
    code: "WHERE",
    title: "Di Mana Kejadiannya",
    detail: "Lokasi kejadian, bidang layanan, atau UPTD terkait.",
  },
  {
    code: "WHEN",
    title: "Kapan Terjadinya",
    detail: "Tanggal atau rentang waktu dugaan pelanggaran terjadi.",
  },
  {
    code: "HOW",
    title: "Bagaimana Kronologinya",
    detail: "Uraian kronologi kejadian beserta lampiran bukti pendukung.",
  },
];

export default function HomePage() {
  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Whistleblowing System (WBS)
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              {AGENCY_INFO.tagline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="/lapor"
                className="inline-flex items-center bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Buat Laporan
              </Link>
              <Link
                href="/lacak"
                className="inline-flex items-center px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:text-slate-900"
              >
                Lacak Status Tiket
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Alur Penanganan Pengaduan
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Setiap laporan diproses secara objektif dari penerimaan hingga
            penyelesaian.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="bg-white p-5">
              <span className="font-mono text-xs font-semibold text-slate-400">
                TAHAP {item.step}
              </span>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories & 4W+1H */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid divide-y divide-slate-200 border border-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">
                  Ruang Lingkup Pelanggaran
                </h2>
                <Link
                  href="/lapor"
                  className="text-xs font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-900"
                >
                  Kirim Laporan
                </Link>
              </div>
              <div className="group/scope divide-y divide-slate-200">
                {VIOLATION_CATEGORIES.map((cat) => (
                  <div
                    key={cat.value}
                    className="group/item p-4 transition-colors"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 transition-colors group-hover/scope:text-slate-400 group-hover/item:!text-slate-900">
                      {cat.label}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 transition-colors group-hover/scope:text-slate-300 group-hover/item:!text-slate-600">
                      {cat.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 lg:col-span-5">
              <div className="border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-sm font-bold text-slate-900">
                  Unsur Laporan (4W + 1H)
                </h2>
              </div>
              <div className="divide-y divide-slate-200">
                {REPORT_ELEMENTS.map((el) => (
                  <div key={el.code} className="flex items-start gap-3 p-4">
                    <span className="w-14 shrink-0 border border-slate-300 bg-white px-1.5 py-0.5 text-center font-mono text-[11px] font-semibold text-slate-700">
                      {el.code}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {el.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {el.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
