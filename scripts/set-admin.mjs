import fs from "node:fs";
import path from "node:path";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const email = process.argv[2];
const role = process.argv[3] || "admin";
const allowedRoles = new Set(["admin", "verifikator", "pelapor"]);

if (!email || !allowedRoles.has(role)) {
  console.error(
    "Penggunaan: node scripts/set-admin.mjs <email-terdaftar> [admin|verifikator|pelapor]"
  );
  process.exit(1);
}

const defaultKeyPath = path.resolve(
  process.cwd(),
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    "data/whistleblowing-system-v1-firebase-adminsdk-fbsvc-6ae833ffc2.json"
);

if (!fs.existsSync(defaultKeyPath)) {
  console.error(`File service account tidak ditemukan: ${defaultKeyPath}`);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(defaultKeyPath, "utf-8"));

initializeApp({
  credential: cert(serviceAccount),
});

const auth = getAuth();
const db = getFirestore();

async function main() {
  const userRecord = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(userRecord.uid, { role });

  await db
    .collection("users")
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        email: userRecord.email ?? email,
        displayName: userRecord.displayName ?? email.split("@")[0],
        role,
        createdAt: new Date().toISOString(),
      },
      { merge: true }
    );

  console.log(
    `Berhasil menetapkan role "${role}" untuk ${email} (UID: ${userRecord.uid}).`
  );
}

main().catch((err) => {
  console.error("Gagal menetapkan role:", err.message || err);
  process.exit(1);
});
