"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  FileText,
  Loader2,
  LogIn,
  MessageSquarePlus,
  PlusCircle,
  Send,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { EvidenceGallery } from "@/components/EvidenceGallery";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { TimelineList } from "@/components/TimelineList";
import { getCategoryLabel } from "@/lib/constants";
import { addReporterClarification, getMyReports } from "@/lib/wbs-service";
import type { WbsReport } from "@/types/wbs";

export default function LaporanSayaPage() {
  const { user, loading: authLoading, configured } = useAuth();
  const [reports, setReports] = useState<WbsReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!user || user.isAnonymous || !configured) return;
    let cancelled = false;

    const run = async () => {
      try {
        setError(null);
        setLoading(true);
        const items = await getMyReports(user.uid);
        if (cancelled) return;
        setReports(items);
        if (items.length > 0) {
          setSelectedId((prev) => prev ?? items[0].id);
        }
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : "Gagal memuat daftar laporan.";
        setError(msg);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [user, configured]);

  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];

  const handleClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    setError(null);
    try {
      const updated = await addReporterClarification({
        report: selected,
        message: replyText,
      });
      setReports((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setReplyText("");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengirim klarifikasi.";
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Riwayat Laporan Saya
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Pantau progres dan tanggapan resmi atas laporan yang dikirim
              melalui akun ini.
            </p>
          </div>
          <Link
            href="/lapor"
            className="inline-flex items-center gap-1.5 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4" />
            Buat Laporan Baru
          </Link>
        </div>

        {authLoading ? (
          <div className="mt-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memeriksa sesi akun...
          </div>
        ) : !user || user.isAnonymous ? (
          <div className="border border-slate-200 bg-white p-8 text-center">
            <FileText className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Masuk untuk Melihat Riwayat Laporan
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
              Halaman ini menampilkan laporan milik akun Anda. Jika melapor
              secara anonim, gunakan{" "}
              <Link
                href="/lacak"
                className="font-semibold text-slate-900 underline"
              >
                Lacak Tiket
              </Link>
              .
            </p>
            <Link
              href="/masuk"
              className="mt-4 inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk Akun
            </Link>
          </div>
        ) : loading ? (
          <div className="mt-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat laporan dari Firestore...
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : reports.length === 0 ? (
          <div className="border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Belum Ada Laporan Terdaftar
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Anda belum membuat pengaduan melalui akun ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 border border-slate-200 bg-white lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="min-w-0 divide-y divide-slate-200 lg:col-span-4">
              {reports.map((item) => {
                const active = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full p-4 text-left transition ${
                      active
                        ? "bg-slate-50 shadow-[inset_3px_0_0_#0f172a]"
                        : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-600">
                        {item.ticketNumber}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1.5 line-clamp-2 break-words text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-slate-500">
                      {getCategoryLabel(item.category)}
                    </p>
                  </button>
                );
              })}
            </div>

            {selected && (
              <div className="min-w-0 divide-y divide-slate-200 lg:col-span-8">
                <div className="p-4 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {selected.ticketNumber}
                      </span>
                      <h2 className="mt-1 break-words text-lg font-bold text-slate-900">
                        {selected.title}
                      </h2>
                      <p className="mt-1 break-words text-xs text-slate-500">
                        {getCategoryLabel(selected.category)} •{" "}
                        {selected.unitTerkait}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge status={selected.status} />
                      <PriorityBadge priority={selected.priority} />
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-1 divide-y divide-slate-200 border border-slate-200 bg-slate-50 text-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="min-w-0 p-3">
                      <dt className="text-slate-500">Pihak Terlapor</dt>
                      <dd className="mt-1 break-words font-semibold text-slate-900">
                        {selected.reportedPersonName} (
                        {selected.reportedPersonPosition})
                      </dd>
                    </div>
                    <div className="min-w-0 p-3">
                      <dt className="text-slate-500">Tanggal Kejadian</dt>
                      <dd className="mt-1 break-words font-semibold text-slate-900">
                        {selected.incidentDate}
                      </dd>
                    </div>
                    <div className="min-w-0 p-3">
                      <dt className="text-slate-500">Lokasi Kejadian</dt>
                      <dd className="mt-1 break-words font-semibold text-slate-900">
                        {selected.incidentLocation}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Kronologi Kejadian
                    </h3>
                    <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">
                      {selected.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Bukti Pendukung
                    </h3>
                    <EvidenceGallery evidences={selected.evidences} />
                  </div>
                </div>

                <div className="bg-slate-50 p-4 sm:p-6">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Riwayat Penanganan & Tanggapan
                  </h3>
                  <TimelineList entries={selected.timeline} />
                </div>

                <form onSubmit={handleClarification} className="p-4 sm:p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <MessageSquarePlus className="h-4 w-4 text-slate-700" />
                    Tambah Klarifikasi
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Sampaikan keterangan tambahan untuk verifikator..."
                    className="mt-3 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {sending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Kirim Klarifikasi
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
