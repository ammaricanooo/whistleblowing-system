"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  Search,
  Send,
  Ticket,
} from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/components/AuthProvider";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { TimelineList } from "@/components/TimelineList";
import { getCategoryLabel, REPORT_STATUS_META } from "@/lib/constants";
import { getFirebaseDb } from "@/lib/firebase";
import {
  addReporterClarification,
  getMyReports,
  trackReportByTicketAndPin,
} from "@/lib/wbs-service";
import type { PublicTrackingRecord, WbsReport } from "@/types/wbs";

function LacakContent() {
  const searchParams = useSearchParams();
  const { user, configured } = useAuth();

  const [ticketNumber, setTicketNumber] = useState(
    searchParams.get("ticket") || ""
  );
  const [pin, setPin] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<PublicTrackingRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotFound(false);
    setReplySuccess(false);

    if (!configured) {
      setError("Firebase belum dikonfigurasi pada .env.local.");
      return;
    }

    if (!ticketNumber.trim() || !pin.trim()) {
      setError("Mohon isi Nomor Tiket dan PIN Akses Rahasia.");
      return;
    }

    setSearching(true);
    try {
      const found = await trackReportByTicketAndPin(ticketNumber, pin);
      if (!found) {
        setRecord(null);
        setNotFound(true);
      } else {
        setRecord(found);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memeriksa status laporan di Firestore.";
      setError(msg);
    } finally {
      setSearching(false);
    }
  };

  const canReplyInSession = Boolean(
    user && record && user.uid === record.reporterUid
  );

  const handleSendClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record || !user || !replyText.trim()) return;

    setSendingReply(true);
    setError(null);
    setReplySuccess(false);
    try {
      const myReports = await getMyReports(user.uid);
      const targetReport: WbsReport | undefined = myReports.find(
        (r) => r.trackingHash === record.trackingHash
      );

      if (!targetReport) {
        throw new Error(
          "Sesi pelapor asli tidak ditemukan untuk menambahkan klarifikasi."
        );
      }

      const updated = await addReporterClarification({
        report: targetReport,
        message: replyText,
      });

      const refreshedSnap = await getDoc(
        doc(getFirebaseDb(), "tracking_public", record.trackingHash)
      );
      if (refreshedSnap.exists()) {
        setRecord(refreshedSnap.data() as PublicTrackingRecord);
      } else {
        setRecord({ ...record, timeline: updated.timeline });
      }

      setReplyText("");
      setReplySuccess(true);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengirim klarifikasi.";
      setError(msg);
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Pelacakan Tiket
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Lacak Status Laporan WBS
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Masukkan Nomor Tiket dan PIN Akses Rahasia untuk melihat perkembangan
          penanganan laporan.
        </p>
      </div>

      <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
        <form onSubmit={handleTrack} className="p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket"
                className="block text-xs font-medium text-slate-700"
              >
                Nomor Tiket
              </label>
              <div className="relative mt-1">
                <Ticket className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="ticket"
                  type="text"
                  required
                  value={ticketNumber}
                  onChange={(e) => setTicketNumber(e.target.value.toUpperCase())}
                  placeholder="WBS-BGR-2026-XXXXXX"
                  className="w-full border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm uppercase focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="pin"
                className="block text-xs font-medium text-slate-700"
              >
                PIN Akses Rahasia
              </label>
              <div className="relative mt-1">
                <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="pin"
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.toUpperCase())}
                  placeholder="ABC-123"
                  className="w-full border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm uppercase focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Cek Status
            </button>
          </div>
        </form>

        {notFound && (
          <div className="bg-slate-50 p-6 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Laporan Tidak Ditemukan
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Periksa kembali Nomor Tiket dan PIN Akses Rahasia Anda.
            </p>
          </div>
        )}

        {record && (
          <>
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-500">
                    {record.ticketNumber}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {record.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {getCategoryLabel(record.category)} • {record.unitTerkait} •{" "}
                    {record.evidenceCount} lampiran bukti
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={record.status} />
                  <PriorityBadge priority={record.priority} />
                </div>
              </div>

              <div className="mt-4 border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                <strong>Status Saat Ini:</strong>{" "}
                {REPORT_STATUS_META[record.status].description}
              </div>
            </div>

            <div className="bg-slate-50 p-6">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Riwayat Penanganan & Tanggapan
              </h3>
              <TimelineList entries={record.timeline} />
            </div>

            {canReplyInSession && (
              <form onSubmit={handleSendClarification} className="p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <MessageSquarePlus className="h-4 w-4 text-slate-700" />
                  Kirim Klarifikasi Tambahan
                </div>
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis klarifikasi atau keterangan tambahan..."
                  className="mt-3 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
                {replySuccess && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Klarifikasi berhasil dikirim ke tim verifikator.
                  </p>
                )}
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    {sendingReply ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Kirim Klarifikasi
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function LacakPage() {
  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500">
            Memuat halaman pelacakan...
          </div>
        }
      >
        <LacakContent />
      </Suspense>
    </div>
  );
}
