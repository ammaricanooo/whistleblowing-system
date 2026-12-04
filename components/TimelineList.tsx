import { CheckCircle2, MessageSquare, Shield } from "lucide-react";
import type { TimelineEntry } from "@/types/wbs";

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function TimelineList({ entries }: { entries: TimelineEntry[] }) {
  const ordered = [...(entries || [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  if (ordered.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        Belum ada riwayat pembaruan pada laporan ini.
      </p>
    );
  }

  return (
    <ol className="divide-y divide-slate-200 border border-slate-200 bg-white">
      {ordered.map((entry) => {
        const isOfficer = entry.type === "officer_reply";
        const isReporter = entry.type === "reporter_reply";
        return (
          <li key={entry.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isOfficer ? (
                  <Shield className="h-4 w-4 text-slate-700" />
                ) : isReporter ? (
                  <MessageSquare className="h-4 w-4 text-slate-700" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-slate-700" />
                )}
                <span className="text-sm font-semibold text-slate-900">
                  {entry.title}
                </span>
              </div>
              <span className="text-xs text-slate-500">
                {formatDateTime(entry.createdAt)}
              </span>
            </div>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {entry.message}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Oleh: {entry.actorLabel}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
