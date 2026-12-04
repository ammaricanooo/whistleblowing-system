"use client";

import { AlertTriangle } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export function FirebaseSetupBanner() {
  const { configured } = useAuth();

  if (configured) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="mx-auto flex max-w-7xl items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">
            Konfigurasi Firebase & Cloudinary belum aktif (`.env.local` belum diisi).
          </p>
          <p className="mt-0.5 text-xs text-amber-800">
            Salin <code className="bg-amber-100 px-1 py-0.5 font-mono">.env.example</code> ke{" "}
            <code className="bg-amber-100 px-1 py-0.5 font-mono">.env.local</code> lalu isi kredensial
            Firebase Auth/Firestore dan Cloudinary Anda agar fitur autentikasi, penyimpanan laporan, dan unggah bukti berjalan penuh.
          </p>
        </div>
      </div>
    </div>
  );
}
