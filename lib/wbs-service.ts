import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { getFirebaseDb } from "@/lib/firebase";
import {
  computeTrackingHash,
  createEntryId,
  generateAccessPin,
  generateTicketNumber,
} from "@/lib/crypto";
import { REPORT_STATUS_META } from "@/lib/constants";
import type {
  EvidenceAttachment,
  InternalNote,
  PublicTrackingRecord,
  ReportPriority,
  ReportStatus,
  TimelineEntry,
  UserProfile,
  ViolationCategory,
  WbsReport,
} from "@/types/wbs";

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const db = getFirebaseDb();
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? null,
    displayName:
      user.displayName ?? (user.isAnonymous ? "Pelapor Anonim" : "Pelapor"),
    role: "pelapor",
    createdAt: new Date().toISOString(),
  };

  if (!user.isAnonymous) {
    await setDoc(userRef, profile);
  }
  return profile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export interface CreateReportInput {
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
}

export interface CreatedReportReceipt {
  reportId: string;
  ticketNumber: string;
  accessPin: string;
  trackingHash: string;
  createdAt: string;
}

export async function createWbsReport(
  input: CreateReportInput
): Promise<CreatedReportReceipt> {
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  const ticketNumber = generateTicketNumber();
  const accessPin = generateAccessPin();
  const trackingHash = await computeTrackingHash(ticketNumber, accessPin);

  const reportRef = doc(collection(db, "reports"));
  const trackingRef = doc(db, "tracking_public", trackingHash);

  const initialTimeline: TimelineEntry[] = [
    {
      id: createEntryId("status"),
      type: "status",
      status: "menunggu_verifikasi",
      title: "Laporan Diterima Sistem",
      message:
        "Laporan pengaduan telah berhasil dicatat dalam sistem WBS DP3AP2KB Kota Bogor dan menunggu penelaahan awal oleh Tim Verifikator.",
      actorLabel: "Sistem WBS",
      createdAt: now,
    },
  ];

  const reportPayload: Omit<WbsReport, "id"> = {
    ticketNumber,
    trackingHash,
    reporterUid: input.reporterUid,
    isAnonymous: input.isAnonymous,
    reporterName: input.isAnonymous ? null : input.reporterName,
    reporterEmail: input.isAnonymous ? null : input.reporterEmail,
    reporterPhone: input.isAnonymous ? null : input.reporterPhone,
    reporterRelation: input.reporterRelation,
    title: input.title,
    category: input.category,
    description: input.description,
    incidentDate: input.incidentDate,
    incidentLocation: input.incidentLocation,
    unitTerkait: input.unitTerkait,
    reportedPersonName: input.reportedPersonName,
    reportedPersonPosition: input.reportedPersonPosition,
    estimatedLoss: input.estimatedLoss || "",
    evidences: input.evidences,
    status: "menunggu_verifikasi",
    priority: "sedang",
    timeline: initialTimeline,
    internalNotes: [],
    createdAt: now,
    updatedAt: now,
  };

  const trackingPayload: PublicTrackingRecord = {
    trackingHash,
    ticketNumber,
    reporterUid: input.reporterUid,
    title: input.title,
    category: input.category,
    status: "menunggu_verifikasi",
    priority: "sedang",
    unitTerkait: input.unitTerkait,
    evidenceCount: input.evidences.length,
    timeline: initialTimeline,
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(reportRef, reportPayload);
  batch.set(trackingRef, trackingPayload);
  await batch.commit();

  return {
    reportId: reportRef.id,
    ticketNumber,
    accessPin,
    trackingHash,
    createdAt: now,
  };
}

export async function getMyReports(uid: string): Promise<WbsReport[]> {
  const db = getFirebaseDb();
  try {
    const q = query(
      collection(db, "reports"),
      where("reporterUid", "==", uid),
      orderBy("createdAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(
      (docSnap) => ({ id: docSnap.id, ...docSnap.data() }) as WbsReport
    );
  } catch (err) {
    // Fallback jika composite index Firestore belum dibuat
    const message = err instanceof Error ? err.message : "";
    if (message.includes("index") || message.includes("failed-precondition")) {
      const fallbackQ = query(
        collection(db, "reports"),
        where("reporterUid", "==", uid)
      );
      const snapshot = await getDocs(fallbackQ);
      return snapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }) as WbsReport)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    throw err;
  }
}

export async function getAllReportsForStaff(): Promise<WbsReport[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(
    (docSnap) => ({ id: docSnap.id, ...docSnap.data() }) as WbsReport
  );
}

export async function trackReportByTicketAndPin(
  ticketNumber: string,
  pin: string
): Promise<PublicTrackingRecord | null> {
  // Coba melalui API server (Firebase Admin SDK) terlebih dahulu
  try {
    const res = await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketNumber, pin }),
    });
    if (res.ok) {
      const rawText = await res.text();
      if (rawText) {
        const data = JSON.parse(rawText) as {
          record: PublicTrackingRecord | null;
        };
        return data.record;
      }
    }
    if (res.status === 404) {
      return null;
    }
  } catch {
    // Fallback ke pembacaan client Firestore
  }

  const db = getFirebaseDb();
  const hash = await computeTrackingHash(ticketNumber, pin);
  const snap = await getDoc(doc(db, "tracking_public", hash));
  if (!snap.exists()) return null;
  return snap.data() as PublicTrackingRecord;
}

export async function updateReportByStaff(params: {
  report: WbsReport;
  newStatus: ReportStatus;
  newPriority: ReportPriority;
  publicMessage: string;
  officerName: string;
}): Promise<WbsReport> {
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  const statusChanged = params.newStatus !== params.report.status;
  const hasMessage = params.publicMessage.trim().length > 0;

  const newEntries: TimelineEntry[] = [];
  if (statusChanged) {
    const statusLabel = REPORT_STATUS_META[params.newStatus].label;
    newEntries.push({
      id: createEntryId("status"),
      type: "status",
      status: params.newStatus,
      title: `Status Diperbarui: ${statusLabel}`,
      message: hasMessage
        ? params.publicMessage.trim()
        : REPORT_STATUS_META[params.newStatus].description,
      actorLabel: `Tim Verifikator (${params.officerName})`,
      createdAt: now,
    });
  } else if (hasMessage) {
    newEntries.push({
      id: createEntryId("reply"),
      type: "officer_reply",
      title: "Tanggapan Resmi Tim Verifikator",
      message: params.publicMessage.trim(),
      actorLabel: `Tim Verifikator (${params.officerName})`,
      createdAt: now,
    });
  }

  const updatedTimeline = [...params.report.timeline, ...newEntries];

  const batch = writeBatch(db);
  const reportRef = doc(db, "reports", params.report.id);
  const trackingRef = doc(db, "tracking_public", params.report.trackingHash);

  batch.update(reportRef, {
    status: params.newStatus,
    priority: params.newPriority,
    timeline: updatedTimeline,
    updatedAt: now,
  });

  batch.update(trackingRef, {
    status: params.newStatus,
    priority: params.newPriority,
    timeline: updatedTimeline,
    updatedAt: now,
  });

  await batch.commit();

  return {
    ...params.report,
    status: params.newStatus,
    priority: params.newPriority,
    timeline: updatedTimeline,
    updatedAt: now,
  };
}

export async function addInternalNoteToReport(params: {
  report: WbsReport;
  authorUid: string;
  authorName: string;
  note: string;
}): Promise<WbsReport> {
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  const entry: InternalNote = {
    id: createEntryId("note"),
    authorUid: params.authorUid,
    authorName: params.authorName,
    note: params.note.trim(),
    createdAt: now,
  };

  const updatedNotes = [...(params.report.internalNotes || []), entry];
  const reportRef = doc(db, "reports", params.report.id);

  const batch = writeBatch(db);
  batch.update(reportRef, {
    internalNotes: updatedNotes,
    updatedAt: now,
  });
  await batch.commit();

  return {
    ...params.report,
    internalNotes: updatedNotes,
    updatedAt: now,
  };
}

export async function addReporterClarification(params: {
  report: WbsReport;
  message: string;
}): Promise<WbsReport> {
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  const entry: TimelineEntry = {
    id: createEntryId("reporter"),
    type: "reporter_reply",
    title: "Klarifikasi / Informasi Tambahan Pelapor",
    message: params.message.trim(),
    actorLabel: params.report.isAnonymous
      ? "Pelapor (Anonim)"
      : params.report.reporterName || "Pelapor",
    createdAt: now,
  };

  const updatedTimeline = [...params.report.timeline, entry];
  const batch = writeBatch(db);
  batch.update(doc(db, "reports", params.report.id), {
    timeline: updatedTimeline,
    updatedAt: now,
  });
  batch.update(doc(db, "tracking_public", params.report.trackingHash), {
    timeline: updatedTimeline,
    updatedAt: now,
  });
  await batch.commit();

  return {
    ...params.report,
    timeline: updatedTimeline,
    updatedAt: now,
  };
}
