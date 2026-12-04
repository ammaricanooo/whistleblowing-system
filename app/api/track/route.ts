import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  getAdminDb,
  getFirebaseAdminConfigError,
  isFirebaseAdminConfigured,
} from "@/lib/firebase-admin";
import type { PublicTrackingRecord } from "@/types/wbs";

export async function POST(request: Request) {
  try {
    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            getFirebaseAdminConfigError() ||
            "Firebase Admin SDK belum dikonfigurasi.",
          fallback: true,
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      ticketNumber?: string;
      pin?: string;
    };

    const ticket = (body.ticketNumber || "").trim().toUpperCase();
    const pin = (body.pin || "").trim().toUpperCase().replace(/\s+/g, "");

    if (!ticket || !pin) {
      return NextResponse.json(
        { error: "Nomor Tiket dan PIN wajib diisi." },
        { status: 400 }
      );
    }

    const trackingHash = crypto
      .createHash("sha256")
      .update(`${ticket}:${pin}`)
      .digest("hex");

    const snap = await getAdminDb()
      .collection("tracking_public")
      .doc(trackingHash)
      .get();

    if (!snap.exists) {
      return NextResponse.json({ record: null }, { status: 404 });
    }

    return NextResponse.json({
      record: snap.data() as PublicTrackingRecord,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal melacak laporan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
