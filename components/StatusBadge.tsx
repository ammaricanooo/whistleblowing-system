import type { ReportPriority, ReportStatus } from "@/types/wbs";

const STATUS_STYLES: Record<ReportStatus, { label: string; cls: string }> = {
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    cls: "border-slate-300 bg-slate-100 text-slate-700",
  },
  verifikasi_awal: {
    label: "Verifikasi Awal",
    cls: "border-slate-300 bg-slate-100 text-slate-800",
  },
  investigasi: {
    label: "Dalam Investigasi",
    cls: "border-slate-400 bg-slate-200 text-slate-900",
  },
  selesai: {
    label: "Selesai / Ditindaklanjuti",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  ditolak: {
    label: "Ditolak / Tidak Terbukti",
    cls: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

const PRIORITY_STYLES: Record<ReportPriority, { label: string; cls: string }> =
  {
    rendah: {
      label: "Rendah",
      cls: "border-slate-200 bg-white text-slate-600",
    },
    sedang: {
      label: "Sedang",
      cls: "border-slate-200 bg-slate-50 text-slate-700",
    },
    tinggi: {
      label: "Tinggi",
      cls: "border-amber-200 bg-amber-50 text-amber-800",
    },
    kritis: {
      label: "Kritis",
      cls: "border-rose-200 bg-rose-50 text-rose-800",
    },
  };

export function StatusBadge({ status }: { status: ReportStatus }) {
  const meta = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ReportPriority }) {
  const meta = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium ${meta.cls}`}
    >
      Prioritas: {meta.label}
    </span>
  );
}
