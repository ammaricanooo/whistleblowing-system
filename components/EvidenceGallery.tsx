"use client";

import Image from "next/image";
import { ExternalLink, FileText, Film } from "lucide-react";
import { formatBytes } from "@/lib/cloudinary";
import type { EvidenceAttachment } from "@/types/wbs";

export function EvidenceGallery({
  evidences,
}: {
  evidences: EvidenceAttachment[];
}) {
  if (!evidences || evidences.length === 0) {
    return (
      <p className="border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
        Tidak ada lampiran bukti digital pada laporan ini.
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
      {evidences.map((item) => {
        const isImage = item.resourceType === "image";
        const isVideo = item.resourceType === "video";
        return (
          <a
            key={item.publicId}
            href={item.secureUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 p-2.5 transition hover:bg-slate-50"
          >
            {isImage ? (
              <div className="relative h-12 w-12 shrink-0 overflow-hidden border border-slate-200 bg-slate-100">
                <Image
                  src={item.secureUrl}
                  alt={item.originalFilename}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-slate-200 bg-slate-100 text-slate-600">
                {isVideo ? (
                  <Film className="h-5 w-5" />
                ) : (
                  <FileText className="h-5 w-5" />
                )}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-slate-900 group-hover:underline">
                {item.originalFilename}
              </p>
              <p className="mt-0.5 text-[11px] uppercase text-slate-500">
                {item.format} • {formatBytes(item.bytes)}
              </p>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-700" />
          </a>
        );
      })}
    </div>
  );
}
