import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { CheckCircle2, Cpu, FileText, LockKeyhole, Sparkles } from "../components/Icons.jsx";
import { PageHeading, Surface } from "../components/Primitives.jsx";
import { getWorkspaceStatus } from "../api/client.js";

function StatusCard({ icon: Icon, title, value, description }) {
  return (
    <Surface className="p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon size={17} /></span>
        <div><h2 className="text-sm font-semibold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{value}</p></div>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">{description}</p>
    </Surface>
  );
}

export default function SettingsPage() {
  const { setWorkspaceError } = useOutletContext();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let active = true;
    getWorkspaceStatus()
      .then((workspaceStatus) => {
        if (active) setStatus(workspaceStatus);
      })
      .catch((error) => {
        if (active) setWorkspaceError(error.message);
      });
    return () => {
      active = false;
    };
  }, [setWorkspaceError]);

  return (
    <>
      <PageHeading eyebrow="Workspace" title="Settings" description="Service status and data handling for this workspace." />
      <div className="mx-auto grid max-w-[980px] gap-5 sm:grid-cols-2">
        <StatusCard
          icon={Cpu}
          title="Chat provider"
          value={status ? `${status.chat_provider} · ${status.chat_model}` : "Loading backend configuration…"}
          description={status?.chat_available
            ? "A Groq API key is configured. Chat requests will use this provider."
            : "Chat is unavailable until GROQ_API_KEY is set in backend/.env and the backend is restarted."}
        />
        <StatusCard
          icon={FileText}
          title="Document search"
          value={status?.document_search ?? "Loading backend configuration…"}
          description="The backend searches extracted text from your uploaded PDFs and includes source page references."
        />
        <StatusCard
          icon={Sparkles}
          title="Your workspace data"
          value="Stored by your backend"
          description="Uploaded PDF files, extracted text, and conversation history are persisted by the backend. The frontend does not contain seeded documents or chats."
        />
        <StatusCard
          icon={LockKeyhole}
          title="External processing"
          value={status?.chat_available ? "Groq configured" : "Groq not configured"}
          description="When you ask a question, relevant excerpts from the selected PDF, recent messages in that chat, and your question are sent to Groq. The Groq API key stays on the backend."
        />
      </div>
      {status?.chat_available && (
        <div className="mx-auto mt-5 flex max-w-[980px] items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <p>Groq is configured. Keep your API key private and only set it in the backend environment.</p>
        </div>
      )}
    </>
  );
}
