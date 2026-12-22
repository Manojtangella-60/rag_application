import { useRef, useState } from "react";
import { FileText, Upload } from "./Icons.jsx";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

export function UploadDropzone({ onFiles, compact = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function acceptFiles(fileList) {
    const files = Array.from(fileList ?? []);
    if (!files.length || uploading) return;
    const invalid = files.find((file) => file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"));
    if (invalid) {
      setError(`${invalid.name} is not a PDF. Choose a PDF file to continue.`);
      return;
    }
    const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      setError(`${tooLarge.name} is larger than the 25 MB limit.`);
      return;
    }
    setError("");
    setUploading(true);
    try {
      await onFiles(files);
      if (inputRef.current) inputRef.current.value = "";
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        acceptFiles(event.dataTransfer.files);
      }}
      className={`rounded-2xl border-2 border-dashed px-5 text-center transition ${dragging ? "border-brand-400 bg-brand-50/70" : "border-slate-200 bg-slate-50/60 hover:border-slate-300"} ${compact ? "py-7" : "py-10"}`}
    >
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80">
        <Upload size={19} />
      </span>
      <p className="mt-4 text-sm font-semibold text-slate-800">
        {uploading ? "Uploading and indexing your PDF…" : <>Drop your PDF{compact ? "" : "s"} here, or{" "}
        <button type="button" disabled={uploading} onClick={() => inputRef.current?.click()} className="text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800 disabled:opacity-50">
          browse files
        </button>
        </>}
      </p>
      <p className="mt-1.5 text-xs text-slate-400">
        <FileText className="mr-1 inline-block align-[-2px]" size={13} />
        PDF only · up to 25 MB per file
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        disabled={uploading}
        className="sr-only"
        onChange={(event) => acceptFiles(event.target.files)}
      />
      {error && <p role="alert" className="mt-3 text-xs font-medium text-rose-600">{error}</p>}
      {!compact && (
        <p className="mt-5 text-[11px] text-slate-400">
          PDFs are stored and indexed by your backend.
        </p>
      )}
    </div>
  );
}
