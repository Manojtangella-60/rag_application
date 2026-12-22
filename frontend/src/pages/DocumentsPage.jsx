import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FileText, Filter, LayoutDashboard, Search, Upload } from "../components/Icons.jsx";
import { DocumentCard } from "../components/DocumentCard.jsx";
import { EmptyState, PageHeading, Surface } from "../components/Primitives.jsx";
import { UploadDropzone } from "../components/UploadDropzone.jsx";

const filters = [
  { label: "All files", value: "all" },
  { label: "Ready", value: "ready" },
];

export default function DocumentsPage() {
  const { documents, globalSearch, uploadDocuments, removeDocument, workspaceLoading } = useOutletContext();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const searchTerm = `${globalSearch} ${query}`.trim().toLowerCase();
  const filteredDocuments = useMemo(() => documents.filter((document) => {
    const matchesText = document.name.toLowerCase().includes(searchTerm) || (document.category ?? "").toLowerCase().includes(searchTerm);
    return matchesText && (statusFilter === "all" || document.status === statusFilter);
  }), [documents, searchTerm, statusFilter]);

  async function addFiles(files) {
    await uploadDocuments(files);
  }

  return (
    <>
      <PageHeading
        eyebrow="Your library"
        title="My Documents"
        description="Upload and organize the PDFs in your workspace."
        action={<span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500"><FileText size={15} /> {documents.length} documents</span>}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
        <Surface className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-slate-900">All documents</h2><p className="mt-1 text-xs text-slate-500">Manage your files and indexing status.</p></div>
            <span className="text-xs text-slate-400">{filteredDocuments.length} shown</span>
          </div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative min-w-0 flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by file name or category" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none placeholder:text-slate-400 focus:border-brand-300 focus:ring-4 focus:ring-brand-100/70" />
            </label>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" aria-label="Filter by indexing status">
              {filters.map((filter) => (
                <button key={filter.value} type="button" onClick={() => setStatusFilter(filter.value)} className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${statusFilter === filter.value ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>{filter.label}</button>
              ))}
            </div>
          </div>
          {workspaceLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading documents…</p> : filteredDocuments.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredDocuments.map((document) => (
                <DocumentCard key={document.id} document={document} onDelete={removeDocument} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={documents.length ? "No matching documents" : "Your library is ready"}
              description={documents.length ? "Try another search or status filter." : "Upload a PDF to add it to your workspace."}
              icon={LayoutDashboard}
              action={documents.length ? undefined : <UploadDropzone compact onFiles={addFiles} />}
            />
          )}
        </Surface>
        <div className="space-y-5">
          <Surface className="p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Upload size={17} /></span>
              <div><h2 className="text-sm font-semibold text-slate-900">Add new files</h2><p className="mt-1 text-xs text-slate-500">PDF documents up to 25 MB</p></div>
            </div>
            <UploadDropzone onFiles={addFiles} />
          </Surface>
          <Surface className="p-5">
            <div className="flex gap-3">
              <span className="mt-0.5 text-slate-400"><Filter size={16} /></span>
              <div><h3 className="text-xs font-semibold text-slate-800">About indexing</h3><p className="mt-1.5 text-xs leading-5 text-slate-500">The backend extracts searchable text from each PDF and stores it with the document.</p></div>
            </div>
          </Surface>
        </div>
      </div>
    </>
  );
}
