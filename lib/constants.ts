import type {
  ReportPriority,
  ReportStatus,
  ViolationCategory,
} from "@/types/wbs";

export const AGENCY_INFO = {
  shortName: "DP3AP2KB Kota Bogor",
  fullName:
    "Dinas Pemberdayaan Perempuan dan Perlindungan Anak serta Pengendalian Penduduk dan Keluarga Berencana Kota Bogor",
  city: "Pemerintah Daerah Kota Bogor",
  systemName: "WBS DP3AP2KB",
  systemTitle: "Whistleblowing System (WBS)",
  tagline:
    "Kanal pengaduan pelanggaran yang aman, rahasia, dan independen untuk mewujudkan tata kelola layanan publik yang bersih dan akuntabel.",
} as const;

export const VIOLATION_CATEGORIES: {
  value: ViolationCategory;
  label: string;
  description: string;
}[] = [
  {
    value: "korupsi_suap",
    label: "Korupsi, Suap & Gratifikasi",
    description:
      "Penerimaan/pemberian uang, hadiah, fasilitas, atau suap terkait layanan maupun kebijakan dinas.",
  },
  {
    value: "pungli",
    label: "Pungutan Liar (Pungli)",
    description:
      "Permintaan biaya di luar ketentuan resmi pada layanan administrasi, pendampingan, atau program KB/PPPA.",
  },
  {
    value: "penyalahgunaan_wewenang",
    label: "Penyalahgunaan Wewenang",
    description:
      "Tindakan oknum pegawai atau pejabat yang melampaui kewenangan demi kepentingan pribadi/kelompok.",
  },
  {
    value: "kecurangan_pengadaan",
    label: "Kecurangan Pengadaan & Anggaran",
    description:
      "Penggelembungan harga (mark-up), pengadaan fiktif, atau penyimpangan penyaluran bantuan/program.",
  },
  {
    value: "pelanggaran_kode_etik",
    label: "Pelanggaran Kode Etik & Disiplin ASN",
    description:
      "Konflik kepentingan, manipulasi data, kebocoran data rahasia klien/korban, atau pelanggaran disiplin.",
  },
  {
    value: "diskriminasi_layanan",
    label: "Penelantaran & Diskriminasi Layanan",
    description:
      "Penolakan layanan, perlakuan diskriminatif, atau tindakan tidak profesional dalam perlindungan perempuan & anak.",
  },
  {
    value: "lainnya",
    label: "Pelanggaran Tata Kelola Lainnya",
    description:
      "Bentuk penyimpangan atau indikasi kecurangan lain di lingkungan kerja DP3AP2KB Kota Bogor.",
  },
];

export const UNIT_KERJA_OPTIONS = [
  "Sekretariat Dinas DP3AP2KB",
  "Bidang Pemberdayaan Perempuan (PP)",
  "Bidang Pemenuhan Hak Anak (PHA)",
  "Bidang Perlindungan Khusus Anak & Perempuan",
  "Bidang Pengendalian Penduduk & Informasi Keluarga",
  "Bidang Keluarga Berencana & Ketahanan Keluarga (KB)",
  "UPTD Perlindungan Perempuan dan Anak (UPTD PPA)",
  "Balai Penyuluhan KB / Lapangan Kecamatan",
  "Tidak Diketahui / Umum",
] as const;

export const REPORTER_RELATIONS = [
  "Pegawai / ASN Internal DP3AP2KB",
  "Tenaga Kontrak / Pendamping / Penyuluh",
  "Masyarakat / Penerima Layanan",
  "Mitra Kerja / Penyedia Barang & Jasa",
  "Lainnya (Anonim)",
] as const;

export const REPORT_STATUS_META: Record<
  ReportStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    description: string;
  }
> = {
  menunggu_verifikasi: {
    label: "Menunggu Verifikasi",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    description: "Laporan telah diterima sistem dan menunggu penelaahan awal.",
  },
  verifikasi_awal: {
    label: "Verifikasi Awal",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    dotClass: "bg-sky-500",
    description:
      "Tim verifikator sedang memeriksa kelengkapan unsur 4W+1H dan bukti.",
  },
  investigasi: {
    label: "Dalam Investigasi",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dotClass: "bg-indigo-600",
    description:
      "Laporan memenuhi syarat dan sedang ditindaklanjuti melalui pemeriksaan mendalam.",
  },
  selesai: {
    label: "Selesai / Ditindaklanjuti",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-600",
    description:
      "Proses pemeriksaan selesai dan rekomendasi tindak lanjut telah ditetapkan.",
  },
  ditolak: {
    label: "Ditolak / Tidak Terbukti",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    dotClass: "bg-rose-500",
    description:
      "Laporan tidak memenuhi bukti awal atau bukan merupakan kewenangan WBS.",
  },
};

export const REPORT_PRIORITY_META: Record<
  ReportPriority,
  { label: string; badgeClass: string }
> = {
  rendah: {
    label: "Rendah",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  sedang: {
    label: "Sedang",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  tinggi: {
    label: "Tinggi",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  kritis: {
    label: "Kritis / Mendesak",
    badgeClass: "bg-red-50 text-red-800 border-red-200",
  },
};

export function getCategoryLabel(category: ViolationCategory): string {
  return (
    VIOLATION_CATEGORIES.find((item) => item.value === category)?.label ??
    category
  );
}
