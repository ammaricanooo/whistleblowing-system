import type { EvidenceAttachment } from "@/types/wbs";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_MIME_PREFIXES = ["image/", "video/", "audio/"];
const ALLOWED_EXACT_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
]);

export function validateEvidenceFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File "${file.name}" melebihi batas maksimal 15 MB.`;
  }

  const isAllowed =
    ALLOWED_MIME_PREFIXES.some((prefix) => file.type.startsWith(prefix)) ||
    ALLOWED_EXACT_MIMES.has(file.type) ||
    file.type === "";

  if (!isAllowed) {
    return `Format file "${file.name}" (${file.type || "tidak dikenal"}) tidak didukung. Gunakan gambar, PDF, dokumen Office, audio, atau video.`;
  }

  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** idx;
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

interface SignResponse {
  mode: "signed" | "unsigned";
  cloudName: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  uploadPreset?: string;
  folder: string;
  error?: string;
}

export async function uploadEvidenceToCloudinary(
  file: File,
  onProgress?: (percent: number) => void
): Promise<EvidenceAttachment> {
  const validationError = validateEvidenceFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const signRes = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });

  const signText = await signRes.text();
  let signData: SignResponse = { mode: "signed", cloudName: "", folder: "" };
  if (signText) {
    try {
      signData = JSON.parse(signText) as SignResponse;
    } catch {
      throw new Error(
        `Respons sign Cloudinary tidak valid (HTTP ${signRes.status}).`
      );
    }
  }
  if (!signRes.ok || signData.error) {
    throw new Error(
      signData.error ||
        `Gagal mempersiapkan unggahan Cloudinary (HTTP ${signRes.status}).`
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", signData.folder);

  if (signData.mode === "signed") {
    formData.append("api_key", signData.apiKey ?? "");
    formData.append("timestamp", String(signData.timestamp ?? ""));
    formData.append("signature", signData.signature ?? "");
  } else {
    formData.append("upload_preset", signData.uploadPreset ?? "");
  }

  const uploadUrl = `https://api.cloudinary.com/v1_1/${signData.cloudName}/auto/upload`;

  const result = await new Promise<{
    public_id: string;
    secure_url: string;
    original_filename?: string;
    format?: string;
    resource_type?: string;
    bytes?: number;
    width?: number;
    height?: number;
  }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed?.error?.message ||
                `Unggahan Cloudinary gagal (HTTP ${xhr.status}).`
            )
          );
        }
      } catch {
        reject(new Error("Respons tidak valid dari server Cloudinary."));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error("Koneksi ke Cloudinary terputus. Periksa jaringan Anda.")
      );
    };

    xhr.send(formData);
  });

  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    originalFilename: result.original_filename || file.name,
    format: result.format || file.name.split(".").pop() || "file",
    resourceType: result.resource_type || "raw",
    bytes: result.bytes ?? file.size,
    width: result.width,
    height: result.height,
    uploadedAt: new Date().toISOString(),
  };
}
