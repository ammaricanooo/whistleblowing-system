"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  Loader2,
  Lock,
  LogIn,
  Printer,
  RefreshCw,
  Search,
  Send,
  StickyNote,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { EvidenceGallery } from "@/components/EvidenceGallery";
import { FirebaseSetupBanner } from "@/components/FirebaseSetupBanner";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { TimelineList } from "@/components/TimelineList";
import {
  getCategoryLabel,
  REPORT_PRIORITY_META,
  REPORT_STATUS_META,
  VIOLATION_CATEGORIES,
} from "@/lib/constants";
import {
  exportRecapToPdf,
  exportReportsToExcel,
  exportSingleReportToPdf,
} from "@/lib/export-reports";
import {
  addInternalNoteToReport,
  getAllReportsForStaff,
  updateReportByStaff,
} from "@/lib/wbs-service";
import type {
  ReportPriority,
  ReportStatus,
  UserProfile,
  UserRole,
  ViolationCategory,
  WbsReport,
} from "@/types/wbs";

export default function AdminDashboardPage() {
  const { user, profile, isStaff, loading: authLoading, configured } =
    useAuth();

  const [reports, setReports] = useState<WbsReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReportStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<
    ViolationCategory | "all"
  >("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [draftStatus, setDraftStatus] = useState<ReportStatus | null>(null);
  const [draftPriority, setDraftPriority] = useState<ReportPriority | null>(
    null
  );
  const [publicMessage, setPublicMessage] = useState("");
  const [savingUpdate, setSavingUpdate] = useState(false);

  const [internalNote, setInternalNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"reports" | "roles">("reports");
  const [managedUsers, setManagedUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    if (!configured || !isStaff) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getAllReportsForStaff();
      setReports(data);
      if (data.length > 0) {
        setSelectedId((prev) => prev ?? data[0].id);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar laporan dari Firestore.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [configured, isStaff]);

  useEffect(() => {
    if (!configured || !isStaff) return;
    let cancelled = false;

    const run = async () => {
      try {
        setError(null);
        setLoading(true);
        const data = await getAllReportsForStaff();
        if (cancelled) return;
        setReports(data);
        if (data.length > 0) {
          setSelectedId((prev) => prev ?? data[0].id);
        }
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar laporan dari Firestore.";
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
  }, [configured, isStaff]);

  const fetchManagedUsers = useCallback(async () => {
    if (!user || profile?.role !== "admin") return;
    setLoadingUsers(true);
    setError(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/roles", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const rawText = await res.text();
      let data: { users?: UserProfile[]; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            users?: UserProfile[];
            error?: string;
          };
        } catch {
          throw new Error(
            `Respons server tidak valid (HTTP ${res.status}). Periksa Environment Variables Firebase Admin SDK di Vercel.`
          );
        }
      }
      if (!res.ok) {
        throw new Error(
          data.error || `Gagal memuat daftar pengguna (HTTP ${res.status}).`
        );
      }
      setManagedUsers(data.users ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar pengguna."
      );
    } finally {
      setLoadingUsers(false);
    }
  }, [user, profile?.role]);

  const handleChangeUserRole = async (targetUid: string, role: UserRole) => {
    if (!user) return;
    setUpdatingRoleUid(targetUid);
    setError(null);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/roles", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetUid, role }),
      });
      const rawText = await res.text();
      let data: { error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { error?: string };
        } catch {
          throw new Error(
            `Respons server tidak valid (HTTP ${res.status}). Periksa Environment Variables Firebase Admin SDK di Vercel.`
          );
        }
      }
      if (!res.ok) {
        throw new Error(
          data.error || `Gagal memperbarui peran (HTTP ${res.status}).`
        );
      }
      setManagedUsers((prev) =>
        prev.map((u) => (u.uid === targetUid ? { ...u, role } : u))
      );
      setFeedback("Peran pengguna berhasil diperbarui.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui peran."
      );
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter)
        return false;
      if (!q) return true;
      return (
        item.ticketNumber.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.reportedPersonName.toLowerCase().includes(q) ||
        item.unitTerkait.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery, statusFilter, categoryFilter]);

  const selected =
    filteredReports.find((r) => r.id === selectedId) ??
    filteredReports[0] ??
    null;

  const nextStatus = draftStatus ?? selected?.status ?? "verifikasi_awal";
  const nextPriority = draftPriority ?? selected?.priority ?? "sedang";

  const stats = useMemo(() => {
    return {
      total: reports.length,
      waiting: reports.filter((r) => r.status === "menunggu_verifikasi").length,
      active: reports.filter(
        (r) => r.status === "verifikasi_awal" || r.status === "investigasi"
      ).length,
      done: reports.filter((r) => r.status === "selesai").length,
    };
  }, [reports]);

  const handleUpdateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !profile) return;

    setSavingUpdate(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await updateReportByStaff({
        report: selected,
        newStatus: nextStatus,
        newPriority: nextPriority,
        publicMessage,
        officerName: profile.displayName || profile.email || "Verifikator",
      });
      setReports((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setDraftStatus(null);
      setDraftPriority(null);
      setPublicMessage("");
      setFeedback("Pembaruan status & tanggapan berhasil disimpan.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui laporan.";
      setError(msg);
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !user || !profile || !internalNote.trim()) return;

    setSavingNote(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await addInternalNoteToReport({
        report: selected,
        authorUid: user.uid,
        authorName: profile.displayName || profile.email || "Verifikator",
        note: internalNote,
      });
      setReports((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setInternalNote("");
      setFeedback("Catatan internal investigator berhasil ditambahkan.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan catatan internal.";
      setError(msg);
    } finally {
      setSavingNote(false);
    }
  };

  const [exportingType, setExportingType] = useState<
    "excel" | "recap-pdf" | "single-pdf" | null
  >(null);

  const handleExportExcel = async () => {
    if (filteredReports.length === 0) return;
    setExportingType("excel");
    setError(null);
    try {
      await exportReportsToExcel(filteredReports);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengekspor file Excel."
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleExportRecapPdf = async () => {
    if (filteredReports.length === 0) return;
    setExportingType("recap-pdf");
    setError(null);
    try {
      await exportRecapToPdf(filteredReports);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat file PDF rekap."
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleExportSinglePdf = async () => {
    if (!selected) return;
    setExportingType("single-pdf");
    setError(null);
    try {
      await exportSingleReportToPdf(selected);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat file PDF laporan."
      );
    } finally {
      setExportingType(null);
    }
  };

  return (
    <div className="bg-slate-50">
      <FirebaseSetupBanner />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Panel Verifikator Internal • DP3AP2KB Kota Bogor
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Pengelolaan Laporan WBS
            </h1>
          </div>

          {isStaff && (
            <div className="no-print grid w-full grid-cols-3 divide-x divide-slate-300 border border-slate-300 bg-white sm:inline-flex sm:w-auto">
              <button
                type="button"
                onClick={() => void fetchReports()}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 sm:py-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Muat Ulang</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportExcel()}
                disabled={
                  filteredReports.length === 0 || exportingType !== null
                }
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:px-3 sm:py-1.5"
              >
                {exportingType === "excel" ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">Excel</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportRecapPdf()}
                disabled={
                  filteredReports.length === 0 || exportingType !== null
                }
                className="inline-flex items-center justify-center gap-1.5 bg-slate-900 px-2.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 sm:px-3.5 sm:py-1.5"
              >
                {exportingType === "recap-pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <Printer className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">Rekap PDF</span>
              </button>
            </div>
          )}
        </div>

        {authLoading ? (
          <div className="mt-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memverifikasi hak akses petugas...
          </div>
        ) : !user || user.isAnonymous ? (
          <div className="border border-slate-200 bg-white p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Autentikasi Petugas Diperlukan
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
              Silakan masuk menggunakan akun dengan peran{" "}
              <code className="bg-slate-100 px-1 py-0.5 font-mono">
                verifikator
              </code>{" "}
              atau{" "}
              <code className="bg-slate-100 px-1 py-0.5 font-mono">admin</code>.
            </p>
            <Link
              href="/masuk"
              className="mt-4 inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk Portal Petugas
            </Link>
          </div>
        ) : !isStaff ? (
          <div className="border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-slate-900">
              Akses Terbatas Khusus Tim Verifikator
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Akun Anda ({user.email}) saat ini memiliki peran{" "}
              <span className="font-mono font-semibold">
                {profile?.role || "pelapor"}
              </span>
              . Jalankan{" "}
              <code className="bg-slate-100 px-1 py-0.5 font-mono">
                npm run set-admin -- {user.email} admin
              </code>{" "}
              untuk mengaktifkan akses Admin.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {profile?.role === "admin" && (
              <div className="no-print inline-flex border border-slate-200 bg-white divide-x divide-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab("reports")}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition ${
                    activeTab === "reports"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Daftar Laporan ({reports.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("roles");
                    void fetchManagedUsers();
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition ${
                    activeTab === "roles"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Kelola Tim Verifikator
                </button>
              </div>
            )}

            {activeTab === "roles" && profile?.role === "admin" ? (
              <div className="border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Manajemen Peran Pengguna
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Tetapkan peran Verifikator atau Admin untuk staf DP3AP2KB
                      Kota Bogor.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchManagedUsers()}
                    className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Segarkan
                  </button>
                </div>

                {error && (
                  <div className="mt-4 flex items-center gap-2 border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                {feedback && (
                  <div className="mt-4 flex items-center gap-2 border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {feedback}
                  </div>
                )}

                {loadingUsers ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat data akun...
                  </div>
                ) : managedUsers.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    Belum ada pengguna terdaftar pada koleksi users.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-4 font-semibold">Nama</th>
                          <th className="py-2.5 pr-4 font-semibold">Email</th>
                          <th className="py-2.5 pr-4 font-semibold">UID</th>
                          <th className="py-2.5 font-semibold">Peran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {managedUsers.map((u) => (
                          <tr key={u.uid}>
                            <td className="py-3 pr-4 font-medium text-slate-900">
                              {u.displayName || "-"}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {u.email || "-"}
                            </td>
                            <td className="py-3 pr-4 font-mono text-slate-400">
                              {u.uid}
                            </td>
                            <td className="py-3">
                              <select
                                value={u.role}
                                disabled={updatingRoleUid === u.uid}
                                onChange={(e) =>
                                  void handleChangeUserRole(
                                    u.uid,
                                    e.target.value as UserRole
                                  )
                                }
                                className="border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none disabled:opacity-50"
                              >
                                <option value="pelapor">Pelapor</option>
                                <option value="verifikator">Verifikator</option>
                                <option value="admin">Admin</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
                {/* KPI Summary Cards - Merged */}
                <div className="grid grid-cols-2 gap-px bg-slate-200 lg:grid-cols-4">
                  <div className="bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Total Laporan
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {stats.total}
                    </p>
                  </div>
                  <div className="bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Menunggu Verifikasi
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {stats.waiting}
                    </p>
                  </div>
                  <div className="bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Verifikasi & Investigasi
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {stats.active}
                    </p>
                  </div>
                  <div className="bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Selesai Ditindaklanjuti
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {stats.done}
                    </p>
                  </div>
                </div>

                {/* Filters - Merged */}
                <div className="no-print grid divide-y divide-slate-200 bg-slate-50 md:grid-cols-4 md:divide-x md:divide-y-0">
                  <div className="relative md:col-span-2">
                    <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nomor tiket, judul, terlapor, atau unit..."
                      className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="relative">
                    <Filter className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as ReportStatus | "all")
                      }
                      className="w-full bg-transparent py-2.5 pl-9 pr-3 text-sm focus:bg-white focus:outline-none"
                    >
                      <option value="all">Semua Status</option>
                      {Object.entries(REPORT_STATUS_META).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <select
                      value={categoryFilter}
                      onChange={(e) =>
                        setCategoryFilter(
                          e.target.value as ViolationCategory | "all"
                        )
                      }
                      className="w-full bg-transparent px-3 py-2.5 text-sm focus:bg-white focus:outline-none"
                    >
                      <option value="all">Semua Kategori</option>
                      {VIOLATION_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                {feedback && (
                  <div className="flex items-center gap-2 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {feedback}
                  </div>
                )}

                {loading ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat laporan dari Cloud Firestore...
                  </div>
                ) : filteredReports.length === 0 ? (
                  <div className="p-10 text-center">
                    <FileText className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      Tidak ada laporan sesuai filter
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                    {/* Report List - Merged */}
                    <div className="no-print min-w-0 divide-y divide-slate-200 lg:col-span-4">
                      {filteredReports.map((item) => {
                        const active = selected?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSelectedId(item.id);
                              setDraftStatus(null);
                              setDraftPriority(null);
                              setFeedback(null);
                            }}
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
                            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span className="min-w-0 truncate">
                                {item.unitTerkait}
                              </span>
                              <span className="shrink-0">
                                {item.isAnonymous
                                  ? "Anonim"
                                  : item.reporterName}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Report Detail & Actions - Merged */}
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
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={selected.status} />
                              <PriorityBadge priority={selected.priority} />
                              <button
                                type="button"
                                onClick={() => void handleExportSinglePdf()}
                                disabled={exportingType !== null}
                                className="no-print inline-flex items-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              >
                                {exportingType === "single-pdf" ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Printer className="h-3 w-3" />
                                )}
                                Unduh PDF
                              </button>
                            </div>
                          </div>

                          <dl className="mt-4 grid grid-cols-1 gap-px border border-slate-200 bg-slate-200 text-xs sm:grid-cols-2">
                            <div className="min-w-0 bg-slate-50 p-3">
                              <dt className="text-slate-500">
                                Identitas Pelapor
                              </dt>
                              <dd className="mt-1 break-words font-semibold text-slate-900">
                                {selected.isAnonymous
                                  ? `Anonim (${selected.reporterRelation})`
                                  : `${selected.reporterName || "-"} • ${selected.reporterEmail || "-"} ${selected.reporterPhone ? `• ${selected.reporterPhone}` : ""}`}
                              </dd>
                            </div>
                            <div className="min-w-0 bg-slate-50 p-3">
                              <dt className="text-slate-500">Pihak Terlapor</dt>
                              <dd className="mt-1 break-words font-semibold text-slate-900">
                                {selected.reportedPersonName} (
                                {selected.reportedPersonPosition})
                              </dd>
                            </div>
                            <div className="min-w-0 bg-slate-50 p-3">
                              <dt className="text-slate-500">
                                Waktu & Lokasi Kejadian
                              </dt>
                              <dd className="mt-1 break-words font-semibold text-slate-900">
                                {selected.incidentDate} •{" "}
                                {selected.incidentLocation}
                              </dd>
                            </div>
                            <div className="min-w-0 bg-slate-50 p-3">
                              <dt className="text-slate-500">
                                Estimasi Nilai / Kerugian
                              </dt>
                              <dd className="mt-1 break-words font-semibold text-slate-900">
                                {selected.estimatedLoss || "Tidak disebutkan"}
                              </dd>
                            </div>
                          </dl>

                          <div className="mt-4">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Uraian Kronologi
                            </h3>
                            <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">
                              {selected.description}
                            </p>
                          </div>

                          <div className="mt-5">
                            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Lampiran Bukti (Cloudinary)
                            </h3>
                            <EvidenceGallery evidences={selected.evidences} />
                          </div>
                        </div>

                        {/* Verifier Action Form */}
                        <form
                          onSubmit={handleUpdateReport}
                          className="no-print space-y-4 p-4 sm:p-6"
                        >
                          <h3 className="text-sm font-semibold text-slate-900">
                            Tindak Lanjut & Tanggapan Resmi
                          </h3>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Status Laporan
                              </label>
                              <select
                                value={nextStatus}
                                onChange={(e) =>
                                  setDraftStatus(e.target.value as ReportStatus)
                                }
                                className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                              >
                                {Object.entries(REPORT_STATUS_META).map(
                                  ([key, meta]) => (
                                    <option key={key} value={key}>
                                      {meta.label}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-700">
                                Tingkat Prioritas
                              </label>
                              <select
                                value={nextPriority}
                                onChange={(e) =>
                                  setDraftPriority(
                                    e.target.value as ReportPriority
                                  )
                                }
                                className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                              >
                                {Object.entries(REPORT_PRIORITY_META).map(
                                  ([key, meta]) => (
                                    <option key={key} value={key}>
                                      {meta.label}
                                    </option>
                                  )
                                )}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700">
                              Tanggapan ke Pelapor (terlihat di Lacak Tiket)
                            </label>
                            <textarea
                              rows={3}
                              value={publicMessage}
                              onChange={(e) => setPublicMessage(e.target.value)}
                              placeholder="Tulis hasil verifikasi atau ringkasan tindak lanjut..."
                              className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                            />
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="submit"
                              disabled={savingUpdate}
                              className="inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                            >
                              {savingUpdate ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              Simpan Perubahan
                            </button>
                          </div>
                        </form>

                        {/* Private Internal Investigator Notes */}
                        <div className="space-y-3 bg-slate-50 p-4 sm:p-6">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <StickyNote className="h-4 w-4 text-slate-600" />
                            Catatan Internal Verifikator (Rahasia)
                          </div>

                          {selected.internalNotes &&
                          selected.internalNotes.length > 0 ? (
                            <ul className="divide-y divide-slate-200 border border-slate-200 bg-white">
                              {selected.internalNotes.map((note) => (
                                <li key={note.id} className="p-3 text-xs">
                                  <div className="flex justify-between font-medium text-slate-900">
                                    <span>{note.authorName}</span>
                                    <span className="text-slate-400">
                                      {new Date(note.createdAt).toLocaleString(
                                        "id-ID"
                                      )}
                                    </span>
                                  </div>
                                  <p className="mt-1 whitespace-pre-line text-slate-700">
                                    {note.note}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Belum ada catatan internal untuk laporan ini.
                            </p>
                          )}

                          <form
                            onSubmit={handleAddInternalNote}
                            className="no-print flex flex-col sm:flex-row"
                          >
                            <input
                              type="text"
                              required
                              value={internalNote}
                              onChange={(e) => setInternalNote(e.target.value)}
                              placeholder="Tambahkan catatan telaah internal..."
                              className="flex-1 border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={savingNote}
                              className="inline-flex items-center justify-center gap-1.5 border border-t-0 sm:border-t sm:border-l-0 border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                            >
                              {savingNote && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              Simpan Catatan
                            </button>
                          </form>
                        </div>

                        {/* Timeline */}
                        <div className="p-4 sm:p-6">
                          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Jejak Audit & Linimasa Laporan
                          </h3>
                          <TimelineList entries={selected.timeline} />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
