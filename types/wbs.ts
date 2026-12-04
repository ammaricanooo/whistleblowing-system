export type ReportStatus =
  | "menunggu_verifikasi"
  | "verifikasi_awal"
  | "investigasi"
  | "selesai"
  | "ditolak";

export type ReportPriority = "rendah" | "sedang" | "tinggi" | "kritis";

export type ViolationCategory =
  | "korupsi_suap"
  | "pungli"
  | "penyalahgunaan_wewenang"
  | "kecurangan_pengadaan"
  | "pelanggaran_kode_etik"
  | "diskriminasi_layanan"
  | "lainnya";

export type UserRole = "pelapor" | "verifikator" | "admin";

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  unitKerja?: string;
  createdAt: string;
}

export interface EvidenceAttachment {
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  format: string;
  resourceType: "image" | "video" | "raw" | string;
  bytes: number;
  width?: number;
  height?: number;
  uploadedAt: string;
}

export interface TimelineEntry {
  id: string;
  type: "status" | "officer_reply" | "reporter_reply";
  status?: ReportStatus;
  title: string;
  message: string;
  actorLabel: string;
  createdAt: string;
}

export interface InternalNote {
  id: string;
  authorUid: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface WbsReport {
  id: string;
  ticketNumber: string;
  trackingHash: string;
  reporterUid: string;
  isAnonymous: boolean;
  reporterName: string | null;
  reporterEmail: string | null;
  reporterPhone: string | null;
  reporterRelation: string;

  title: string;
  category: ViolationCategory;
  description: string;
  incidentDate: string;
  incidentLocation: string;
  unitTerkait: string;
  reportedPersonName: string;
  reportedPersonPosition: string;
  estimatedLoss?: string;

  evidences: EvidenceAttachment[];
  status: ReportStatus;
  priority: ReportPriority;
  timeline: TimelineEntry[];
  internalNotes: InternalNote[];

  createdAt: string;
  updatedAt: string;
}

export interface PublicTrackingRecord {
  trackingHash: string;
  ticketNumber: string;
  reporterUid: string;
  title: string;
  category: ViolationCategory;
  status: ReportStatus;
  priority: ReportPriority;
  unitTerkait: string;
  evidenceCount: number;
  timeline: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}
