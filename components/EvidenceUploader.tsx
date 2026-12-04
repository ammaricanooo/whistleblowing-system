"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  FileText,
  Film,
  ImageIcon,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  formatBytes,
  uploadEvidenceToCloudinary,
} from "@/lib/cloudinary";
import type { EvidenceAttachment } from "@/types/wbs";

interface UploadingFileState {
  id: string;
  name: string;
  progress: number;
}

interface EvidenceUploaderProps {
  evidences: EvidenceAttachment[];
  onChange: (next: EvidenceAttachment[]) => void;
  maxFiles?: number;
}

export function EvidenceUploader({
  evidences,
  onChange,
  maxFiles = 5,
}: EvidenceUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState<UploadingFileState[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remaining = maxFiles - evidences.length - uploading.length;
    if (remaining <= 0) {
      setError(`Maksimal ${maxFiles} file bukti dapat dilampirkan per laporan.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    let currentEvidences = [...evidences];

    for (const file of selected) {
      const tempId = `${file.name}-${Date.now()}-${Math.random()}`;
      setUploading((prev) => [
        ...prev,
        { id: tempId, name: file.name, progress: 0 },
      ]);

      try {
        const uploaded = await uploadEvidenceToCloudinary(file, (percent) => {
          setUploading((prev) =>
            prev.map((item) =>
              item.id === tempId ? { ...item, progress: percent } : item
            )
          );
        });
        currentEvidences = [...currentEvidences, uploaded];
        onChange(currentEvidences);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal mengunggah file bukti.";
        setError(msg);
      } finally {
        setUploading((prev) => prev.filter((item) => item.id !== tempId));
      }
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleRemove = (publicId: string) => {
    onChange(evidences.filter((item) => item.publicId !== publicId));
  };

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50 px-6 py-7 text-center transition hover:border-slate-500 hover:bg-slate-100/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
      >
        <UploadCloud className="h-6 w-6 text-slate-500" />
        <p className="mt-2.5 text-sm font-medium text-slate-900">
          Klik untuk pilih file atau seret bukti ke sini
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Gambar, PDF, Dokumen Office, Audio, atau Video • Maks. 15 MB/file
          (maks. {maxFiles} file)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>

      {error && (
        <div className="border-x border-b border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {uploading.length > 0 && (
        <div className="divide-y divide-slate-200 border-x border-b border-slate-200 bg-white">
          {uploading.map((item) => (
            <div key={item.id} className="p-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="flex items-center gap-2 truncate">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-700" />
                  Mengunggah {item.name}...
                </span>
                <span className="font-mono">{item.progress}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-slate-100">
                <div
                  className="h-full bg-slate-800 transition-all duration-200"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {evidences.length > 0 && (
        <ul className="divide-y divide-slate-200 border-x border-b border-slate-200 bg-white">
          {evidences.map((item) => {
            const isImage = item.resourceType === "image";
            const isVideo = item.resourceType === "video";
            return (
              <li
                key={item.publicId}
                className="flex items-center justify-between gap-3 p-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {isImage ? (
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden border border-slate-200 bg-slate-100">
                      <Image
                        src={item.secureUrl}
                        alt={item.originalFilename}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-slate-200 bg-slate-100 text-slate-600">
                      {isVideo ? (
                        <Film className="h-5 w-5" />
                      ) : item.format === "pdf" ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <ImageIcon className="h-5 w-5" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <a
                      href={item.secureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-xs font-medium text-slate-900 hover:underline"
                    >
                      {item.originalFilename}
                    </a>
                    <p className="mt-0.5 text-[11px] uppercase text-slate-500">
                      {item.format} • {formatBytes(item.bytes)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(item.publicId)}
                  className="p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-700"
                  aria-label={`Hapus ${item.originalFilename}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
