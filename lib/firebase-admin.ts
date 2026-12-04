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

function loadServiceAccount(): ServiceAccount | null {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson) {
    return JSON.parse(inlineJson) as ServiceAccount;
  }

  const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (configuredPath) {
    const resolved = path.isAbsolute(configuredPath)
      ? configuredPath
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configuredPath);
    if (fs.existsSync(resolved)) {
      const raw = fs.readFileSync(resolved, "utf-8");
      return JSON.parse(raw) as ServiceAccount;
    }
  }

  // Auto-detect file service account di folder data/ jika ada
  const dataDir = path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
  if (fs.existsSync(dataDir)) {
    const jsonFile = fs
      .readdirSync(dataDir)
      .find(
        (name) =>
          name.endsWith(".json") && name.includes("firebase-adminsdk")
      );
    if (jsonFile) {
      const raw = fs.readFileSync(path.join(dataDir, jsonFile), "utf-8");
      return JSON.parse(raw) as ServiceAccount;
    }
  }

  return null;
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
      "Service Account Firebase Admin SDK tidak ditemukan. Atur FIREBASE_SERVICE_ACCOUNT_PATH atau FIREBASE_SERVICE_ACCOUNT_JSON di .env.local."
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
