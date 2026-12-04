import { NextResponse } from "next/server";
import {
  getAdminAuth,
  getAdminDb,
  getFirebaseAdminConfigError,
  isFirebaseAdminConfigured,
} from "@/lib/firebase-admin";
import type { UserProfile, UserRole } from "@/types/wbs";

const ALLOWED_ROLES = new Set<UserRole>(["pelapor", "verifikator", "admin"]);

async function verifyAdminCaller(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { error: "Token autentikasi tidak ditemukan.", status: 401 };
  }

  const adminAuth = getAdminAuth();
  const decoded = await adminAuth.verifyIdToken(token);
  const adminDb = getAdminDb();
  const userDoc = await adminDb.collection("users").doc(decoded.uid).get();
  const role = userDoc.exists ? (userDoc.data()?.role as UserRole) : undefined;

  if (role !== "admin") {
    return {
      error: "Hanya Administrator utama yang dapat mengelola peran pengguna.",
      status: 403,
    };
  }

  return { uid: decoded.uid, adminDb, adminAuth };
}

export async function GET(request: Request) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            getFirebaseAdminConfigError() ||
            "Firebase Admin SDK belum dikonfigurasi di server.",
        },
        { status: 503 }
      );
    }

    const authCheck = await verifyAdminCaller(request);
    if ("error" in authCheck) {
      return NextResponse.json(
        { error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const snap = await authCheck.adminDb
      .collection("users")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    const users = snap.docs.map((d) => d.data() as UserProfile);
    return NextResponse.json({ users });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat daftar pengguna.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            getFirebaseAdminConfigError() ||
            "Firebase Admin SDK belum dikonfigurasi di server.",
        },
        { status: 503 }
      );
    }

    const authCheck = await verifyAdminCaller(request);
    if ("error" in authCheck) {
      return NextResponse.json(
        { error: authCheck.error },
        { status: authCheck.status }
      );
    }

    const body = (await request.json()) as {
      targetUid?: string;
      role?: UserRole;
    };

    if (!body.targetUid || !body.role || !ALLOWED_ROLES.has(body.role)) {
      return NextResponse.json(
        { error: "Parameter targetUid atau role tidak valid." },
        { status: 400 }
      );
    }

    if (body.targetUid === authCheck.uid && body.role !== "admin") {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan peran admin milik Anda sendiri." },
        { status: 400 }
      );
    }

    await authCheck.adminAuth.setCustomUserClaims(body.targetUid, {
      role: body.role,
    });

    await authCheck.adminDb
      .collection("users")
      .doc(body.targetUid)
      .set({ role: body.role }, { merge: true });

    return NextResponse.json({
      ok: true,
      targetUid: body.targetUid,
      role: body.role,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui peran pengguna.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
