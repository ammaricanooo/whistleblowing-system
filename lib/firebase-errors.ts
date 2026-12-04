export function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);

  if (raw.includes("auth/operation-not-allowed")) {
    return "Metode autentikasi ini belum diaktifkan di Firebase Console. Buka Authentication > Sign-in method lalu aktifkan Email/Password dan Anonymous.";
  }
  if (raw.includes("auth/email-already-in-use")) {
    return "Email ini sudah terdaftar. Silakan pindah ke tab Masuk atau gunakan email lain.";
  }
  if (
    raw.includes("auth/invalid-credential") ||
    raw.includes("auth/wrong-password") ||
    raw.includes("auth/user-not-found")
  ) {
    return "Email atau kata sandi tidak sesuai.";
  }
  if (raw.includes("auth/weak-password")) {
    return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.";
  }
  if (raw.includes("auth/invalid-email")) {
    return "Format alamat email tidak valid.";
  }
  if (raw.includes("auth/popup-closed-by-user")) {
    return "Proses masuk dengan Google dibatalkan sebelum selesai.";
  }
  if (raw.includes("auth/too-many-requests")) {
    return "Terlalu banyak percobaan. Silakan tunggu beberapa saat lalu coba lagi.";
  }

  return raw || "Gagal memproses autentikasi Firebase.";
}
