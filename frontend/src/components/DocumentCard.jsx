import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, FileText, MoreHorizontal, Trash2 } from "./Icons.jsx";
import { formatFileSize } from "./Primitives.jsx";

const colorStyles = {
  violet: "bg-violet-50 text-violet-600",
  orange: "bg-orange-50 text-orange-600",
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
};

export function StatusBadge({ status }) {
  const statusStyles = {
    ready: "bg-emerald-50 text-emerald-700",
    processing: "bg-amber-50 text-amber-700",
    failed: "bg-rose-50 text-rose-700",
  };
  const label = {
    ready: "Ready",
    processing: "Indexing",
    failed: "Needs attention",
  }[status] ?? status;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyles[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status === "ready" ? <CheckCircle2 size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {label}
    </span>
  );
}

export function DocumentCard({ document, onDelete, compact = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <article className={`group relative rounded-xl border border-slate-200/80 bg-white transition hover:border-slate-300 hover:shadow-card ${compact ? "p-3.5" : "p-4"}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colorStyles[document.color] ?? colorStyles.violet}`}>
          <FileText size={19} strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link to="/documents" className="block truncate text-[13px] font-semibold text-slate-800 hover:text-brand-700" title={document.name}>
                {document.name}
              </Link>
              <p className="mt-1 text-xs text-slate-400">{formatFileSize(document.size)} <span className="px-1">·</span> {document.pages ?? "—"} pages</p>
            </div>
            <div className="relative">
              <button
                type="button"
                aria-label={`Actions for ${document.name}`}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-md p-1 text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-slate-700 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <MoreHorizontal size={17} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-8 z-20 w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(document.id);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={14} /> Remove document
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">{document.category ?? "Document"}</span>
            <StatusBadge status={document.status} />
          </div>
        </div>
      </div>
    </article>
  );
}
