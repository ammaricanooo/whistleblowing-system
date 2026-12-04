"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  FileCheck2,
  Loader2,
  Lock,
  Printer,
  Search,
  Send,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { EvidenceUploader } from "@/components/EvidenceUploader";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";
import {
  REPORTER_RELATIONS,
  UNIT_KERJA_OPTIONS,
  VIOLATION_CATEGORIES,
} from "@/lib/constants";
import { formatFirebaseAuthError } from "@/lib/firebase-errors";
import { exportReceiptToPdf } from "@/lib/export-reports";
import { createWbsReport, type CreatedReportReceipt } from "@/lib/wbs-service";
import type { EvidenceAttachment, ViolationCategory } from "@/types/wbs";

export default function LaporPage() {
  const { user, profile, configured, ensureAnonymousAuth } = useAuth();
  const isRegisteredUser = Boolean(user && !user.isAnonymous);

  const [anonymousOverride, setAnonymousOverride] = useState<boolean | null>(
    null
  );
  const isAnonymous = anonymousOverride ?? !isRegisteredUser;

  const [reporterNameInput, setReporterNameInput] = useState<string | null>(
    null
  );
  const [reporterEmailInput, setReporterEmailInput] = useState<string | null>(
    null
  );
  const reporterName =
    reporterNameInput ??
    (isRegisteredUser
      ? profile?.displayName || user?.displayName || ""
      : "");
  const reporterEmail =
    reporterEmailInput ?? (isRegisteredUser ? user?.email || "" : "");
  const [reporterPhone, setReporterPhone] = useState("");
  const [reporterRelation, setReporterRelation] = useState<string>(
    REPORTER_RELATIONS[2]
  );

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ViolationCategory>("pungli");
  const [unitTerkait, setUnitTerkait] = useState<string>(UNIT_KERJA_OPTIONS[0]);
  const [reportedPersonName, setReportedPersonName] = useState("");
  const [reportedPersonPosition, setReportedPersonPosition] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [incidentLocation, setIncidentLocation] = useState("");
  const [estimatedLoss, setEstimatedLoss] = useState("");
  const [description, setDescription] = useState("");
  const [evidences, setEvidences] = useState<EvidenceAttachment[]>([]);
  const [agreed, setAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<CreatedReportReceipt | null>(null);
  const [copiedField, setCopiedField] = useState<"ticket" | "pin" | null>(null);

  const copyValue = async (value: string, field: "ticket" | "pin") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        "Firebase belum dikonfigurasi. Lengkapi .env.local terlebih dahulu."
      );
      return;
    }

    if (!agreed) {
      setError("Mohon centang pernyataan kebenaran informasi sebelum mengirim.");
      return;
    }

    if (description.trim().length < 30) {
      setError("Uraian kronologi minimal 30 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const activeUser = user ?? (await ensureAnonymousAuth());

      const created = await createWbsReport({
        reporterUid: activeUser.uid,
        isAnonymous,
        reporterName: isAnonymous ? null : reporterName.trim() || null,
        reporterEmail: isAnonymous ? null : reporterEmail.trim() || null,
        reporterPhone: isAnonymous ? null : reporterPhone.trim() || null,
        reporterRelation,
        title: title.trim(),
        category,
        description: description.trim(),
        incidentDate,
        incidentLocation: incidentLocation.trim(),
        unitTerkait,
        reportedPersonName: reportedPersonName.trim(),
        reportedPersonPosition: reportedPersonPosition.trim(),
        estimatedLoss: estimatedLoss.trim(),
        evidences,
      });

      setReceipt(created);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes("auth/")
          ? formatFirebaseAuthError(err)
          : err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengirim laporan ke Firestore.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <FileCheck2 className="h-6 w-6 text-slate-900" />
              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  Tanda Terima Laporan WBS
                </h1>
                <p className="text-xs text-slate-600">
                  DP3AP2KB Pemerintah Daerah Kota Bogor
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Image
                src="/images/logo-kota-bogor.svg"
                alt="Lambang Kota Bogor"
                width={26}
                height={32}
                className="h-8 w-auto object-contain"
              />
              <Image
                src="/images/logo-kemenpppa.svg"
                alt="Logo PPPA"
                width={28}
                height={25}
                className="h-7 w-auto object-contain"
              />
            </div>
          </div>

          <div className="grid divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="bg-slate-50 p-5">
              <p className="text-xs font-medium text-slate-500">Nomor Tiket</p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-slate-900">
                  {receipt.ticketNumber}
                </span>
                <button
                  type="button"
                  onClick={() => void copyValue(receipt.ticketNumber, "ticket")}
                  className="no-print inline-flex items-center gap-1 border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {copiedField === "ticket" ? (
                    <>
                      <Check className="h-3 w-3" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-slate-50 p-5">
              <p className="text-xs font-medium text-slate-500">
                PIN Akses Rahasia
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-slate-900">
                  {receipt.accessPin}
                </span>
                <button
                  type="button"
                  onClick={() => void copyValue(receipt.accessPin, "pin")}
                  className="no-print inline-flex items-center gap-1 border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {copiedField === "pin" ? (
                    <>
                      <Check className="h-3 w-3" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 p-4 text-xs text-amber-900">
            <strong>Penting:</strong> PIN Akses disimpan dalam bentuk hash
            SHA-256 dan tidak dapat dipulihkan jika hilang. Catat atau cetak
            tanda terima ini.
          </div>

          <div className="no-print flex flex-wrap items-center divide-x divide-slate-300 border-t border-slate-200">
            <Link
              href={`/lacak?ticket=${encodeURIComponent(receipt.ticketNumber)}`}
              className="inline-flex items-center gap-2 bg-slate-900 px-5 py-3 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Search className="h-3.5 w-3.5" />
              Lacak Status Laporan
            </Link>
            <button
              type="button"
              onClick={() => void exportReceiptToPdf(receipt)}
              className="inline-flex items-center gap-2 bg-white px-5 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Unduh Tanda Terima (PDF)
            </button>
            {isRegisteredUser && (
              <Link
                href="/laporan-saya"
                className="inline-flex items-center gap-2 bg-white px-5 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Lihat di Laporan Saya
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            WBS DP3AP2KB Kota Bogor
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Formulir Pengaduan Pelanggaran
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lengkapi rincian dugaan pelanggaran berdasarkan fakta (unsur 4W+1H).
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="divide-y divide-slate-200 border border-slate-200 bg-white"
        >
          {/* 1. Identitas */}
          <section className="p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              1. Identitas Pelapor
            </h2>

            <div className="mt-3 grid divide-y divide-slate-200 border border-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <button
                type="button"
                onClick={() => setAnonymousOverride(true)}
                className={`p-3.5 text-left transition ${
                  isAnonymous
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-900 hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-semibold">Lapor Anonim</p>
                <p
                  className={`mt-1 text-xs ${isAnonymous ? "text-slate-300" : "text-slate-600"}`}
                >
                  Nama, email, dan nomor telepon tidak disimpan.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAnonymousOverride(false)}
                className={`p-3.5 text-left transition ${
                  !isAnonymous
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-900 hover:bg-slate-50"
                }`}
              >
                <p className="text-sm font-semibold">Cantumkan Identitas</p>
                <p
                  className={`mt-1 text-xs ${!isAnonymous ? "text-slate-300" : "text-slate-600"}`}
                >
                  Identitas dirahasiakan dan hanya diakses tim verifikator.
                </p>
              </button>
            </div>

            {!isAnonymous && (
              <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required={!isAnonymous}
                    value={reporterName}
                    onChange={(e) => setReporterNameInput(e.target.value)}
                    placeholder="Nama Anda"
                    className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    type="email"
                    required={!isAnonymous}
                    value={reporterEmail}
                    onChange={(e) => setReporterEmailInput(e.target.value)}
                    placeholder="email@contoh.com"
                    className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    No. Telepon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={reporterPhone}
                    onChange={(e) => setReporterPhone(e.target.value)}
                    placeholder="Opsional"
                    className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">
                Hubungan Pelapor dengan DP3AP2KB
              </label>
              <select
                value={reporterRelation}
                onChange={(e) => setReporterRelation(e.target.value)}
                className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                {REPORTER_RELATIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 2. Detail Pelanggaran */}
          <section className="space-y-4 p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              2. Detail Dugaan Pelanggaran
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Judul / Perihal Laporan <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                minLength={8}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ringkasan singkat dugaan pelanggaran"
                className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Kategori Pelanggaran <span className="text-rose-600">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ViolationCategory)
                  }
                  className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {VIOLATION_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Bidang / Unit Kerja <span className="text-rose-600">*</span>
                </label>
                <select
                  value={unitTerkait}
                  onChange={(e) => setUnitTerkait(e.target.value)}
                  className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {UNIT_KERJA_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Pihak Terlapor <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={reportedPersonName}
                  onChange={(e) => setReportedPersonName(e.target.value)}
                  placeholder="Nama atau inisial oknum"
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Jabatan / Peran Terlapor{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={reportedPersonPosition}
                  onChange={(e) => setReportedPersonPosition(e.target.value)}
                  placeholder="Jabatan atau peran"
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tanggal Kejadian <span className="text-rose-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Lokasi Kejadian <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={incidentLocation}
                  onChange={(e) => setIncidentLocation(e.target.value)}
                  placeholder="Lokasi kejadian"
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Estimasi Nilai / Kerugian
                </label>
                <input
                  type="text"
                  value={estimatedLoss}
                  onChange={(e) => setEstimatedLoss(e.target.value)}
                  placeholder="Opsional"
                  className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Uraian Kronologi Kejadian <span className="text-rose-600">*</span>
              </label>
              <textarea
                required
                rows={5}
                minLength={30}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan kronologi kejadian secara rinci..."
                className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              <p className="mt-1 text-right text-[11px] text-slate-400">
                {description.trim().length} karakter (min. 30)
              </p>
            </div>
          </section>

          {/* 3. Upload Bukti */}
          <section className="p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              3. Lampiran Bukti Pendukung
            </h2>
            <p className="mt-1 mb-3 text-xs text-slate-500">
              Unggah foto, dokumen, audio, atau video pendukung.
            </p>
            <EvidenceUploader
              evidences={evidences}
              onChange={setEvidences}
              maxFiles={5}
            />
          </section>

          {/* 4. Konfirmasi */}
          <section className="bg-slate-50 p-6">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span className="text-xs leading-relaxed text-slate-700">
                Saya menyatakan bahwa informasi yang disampaikan adalah benar
                berdasarkan fakta yang diketahui dan disampaikan dengan itikad
                baik.
              </span>
            </label>

            {error && (
              <div className="mt-4 flex items-start gap-2 border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {isRegisteredUser
                    ? `Akun: ${user?.email}`
                    : isAnonymous
                      ? "Mode anonim"
                      : "Identitas hanya untuk verifikator"}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mengirim...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Kirim Laporan
                  </>
                )}
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
}
