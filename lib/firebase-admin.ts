import fs from "node:fs";
import path from "node:path";
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

type RawServiceAccount = ServiceAccount & {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

let lastConfigError: string | null = null;

function normalizeServiceAccount(parsed: RawServiceAccount): ServiceAccount {
  const privateKey = parsed.privateKey ?? parsed.private_key;
  const projectId = parsed.projectId ?? parsed.project_id;
  const clientEmail = parsed.clientEmail ?? parsed.client_email;

  return {
    ...parsed,
    projectId,
    clientEmail,
    privateKey: privateKey ? privateKey.replace(/\\n/g, "\n") : undefined,
  };
}

function parseServiceAccountString(rawInput: string): ServiceAccount | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const candidates = [trimmed];
  // Jika value di-wrap tanda kutip di dashboard env
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    candidates.push(trimmed.slice(1, -1));
  }

  // Jika di-encode base64
  if (!trimmed.startsWith("{")) {
    try {
      candidates.push(Buffer.from(trimmed, "base64").toString("utf-8").trim());
    } catch {
      // Bukan base64 valid
    }
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as RawServiceAccount | string;
      if (typeof parsed === "string") {
        const inner = JSON.parse(parsed) as RawServiceAccount;
        return normalizeServiceAccount(inner);
      }
      return normalizeServiceAccount(parsed);
    } catch {
      // Coba perbaiki newline literal di dalam JSON string (kasus paste di Vercel UI)
      try {
        const repaired = candidate.replace(/\r?\n/g, "\\n");
        const parsed = JSON.parse(repaired) as RawServiceAccount;
        return normalizeServiceAccount(parsed);
      } catch {
        continue;
      }
    }
  }

  lastConfigError =
    "Format FIREBASE_SERVICE_ACCOUNT_JSON tidak valid. Pastikan berisi JSON utuh dari file service account atau gunakan FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.";
  return null;
}

function loadServiceAccount(): ServiceAccount | null {
  lastConfigError = null;

  // 1. Opsi paling stabil untuk Vercel/production: 3 variabel terpisah
  const envProjectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const envClientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const envPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (envProjectId && envClientEmail && envPrivateKey) {
    return {
      projectId: envProjectId,
      clientEmail: envClientEmail,
      privateKey: envPrivateKey.replace(/\\n/g, "\n"),
    };
  }

  // 2. Opsi JSON utuh via env var
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson) {
    const parsed = parseServiceAccountString(inlineJson);
    if (parsed) return parsed;
    return null;
  }

  // 3. Opsi file lokal (development)
  try {
    const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
    if (configuredPath) {
      const resolved = path.isAbsolute(configuredPath)
        ? configuredPath
        : path.resolve(
            /*turbopackIgnore: true*/ process.cwd(),
            configuredPath
          );
      if (fs.existsSync(resolved)) {
        const raw = fs.readFileSync(resolved, "utf-8");
        return parseServiceAccountString(raw);
      }
    }

    const dataDir = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
    if (fs.existsSync(dataDir)) {
      const jsonFile = fs
        .readdirSync(dataDir)
        .find(
          (name) => name.endsWith(".json") && name.includes("firebase-adminsdk")
        );
      if (jsonFile) {
        const raw = fs.readFileSync(path.join(dataDir, jsonFile), "utf-8");
        return parseServiceAccountString(raw);
      }
    }
  } catch (err) {
    lastConfigError =
      err instanceof Error
        ? err.message
        : "Gagal membaca file Service Account Firebase.";
    return null;
  }

  lastConfigError =
    "Firebase Admin SDK belum dikonfigurasi di server. Atur FIREBASE_SERVICE_ACCOUNT_JSON (atau FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY) pada Environment Variables.";
  return null;
}

export function getFirebaseAdminConfigError(): string | null {
  return lastConfigError;
}

export function isFirebaseAdminConfigured(): boolean {
  if (getApps().length > 0) return true;
  return loadServiceAccount() !== null;
}

export function getAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

  const serviceAccount = loadServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      lastConfigError ||
        "Service Account Firebase Admin SDK tidak ditemukan."
    );
  }

  return initializeApp({
    credential: cert(serviceAccount),
  });
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}
