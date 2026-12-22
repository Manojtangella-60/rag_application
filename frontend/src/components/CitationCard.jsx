import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, FileText } from "./Icons.jsx";

export function CitationCard({ document, page, excerpt }) {
  const [expanded, setExpanded] = useState(false);
  if (!document) return null;

  return (
    <div className="mt-3 max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
        className="flex w-full items-center gap-3 p-3 text-left hover:bg-slate-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
          <FileText size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-slate-700">{document.name}</span>
          <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
            <BookOpen size={12} /> Page {page}
          </span>
        </span>
        {expanded ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
      </button>
      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5">
          <p className="text-[11px] leading-5 text-slate-500">{excerpt || `Source text from page ${page}.`}</p>
        </div>
      )}
    </div>
  );
}
