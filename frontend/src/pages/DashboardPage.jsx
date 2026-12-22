import { Link } from "react-router-dom";
import { useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  FileText,
  MessageSquareText,
  Plus,
  Sparkles,
  Zap,
} from "../components/Icons.jsx";
import { DocumentCard } from "../components/DocumentCard.jsx";
import { UploadDropzone } from "../components/UploadDropzone.jsx";
import { PageHeading, SectionTitle, Surface, formatDate } from "../components/Primitives.jsx";

function MetricCard({ label, value, note, icon: Icon, iconStyle }) {
  return (
    <Surface className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-[30px] font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconStyle}`}>
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">{note}</p>
    </Surface>
  );
}

export default function DashboardPage() {
  const {
    documents,
    conversations,
    setActiveConversationId,
    globalSearch,
    uploadDocuments,
    removeDocument,
    workspaceLoading,
  } = useOutletContext();
  const visibleDocuments = documents
    .filter((document) => document.name.toLowerCase().includes(globalSearch.toLowerCase()))
    .slice(0, 3);
  const visibleConversations = conversations.slice(0, 3);

  async function addFiles(files) {
    await uploadDocuments(files);
  }

  return (
    <>
      <PageHeading
        eyebrow={new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date())}
        title="Your document workspace"
        description="Here’s what’s happening in your document workspace."
        action={<Link to="/documents" className="button-primary"><Plus size={16} /> Add document</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total documents" value={documents.length} note="Uploaded to your workspace" icon={FileText} iconStyle="bg-violet-50 text-violet-600" />
        <MetricCard label="Questions asked" value={conversations.reduce((total, conversation) => total + conversation.messages.filter((message) => message.role === "user").length, 0)} note="Saved in your chat history" icon={MessageSquareText} iconStyle="bg-sky-50 text-sky-600" />
        <MetricCard label="Ready to search" value={documents.filter((document) => document.status === "ready").length} note="Documents indexed" icon={Zap} iconStyle="bg-amber-50 text-amber-600" />
        <MetricCard label="Conversations" value={conversations.length} note="Your recent AI chats" icon={Sparkles} iconStyle="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
        <div className="space-y-7">
          <Surface className="p-5 sm:p-6">
            <SectionTitle title="Recent documents" link="View all" to="/documents" />
            <div className="space-y-3">
              {workspaceLoading ? <p className="py-6 text-center text-sm text-slate-500">Loading documents…</p> : visibleDocuments.length ? visibleDocuments.map((document) => (
                <DocumentCard key={document.id} document={document} compact onDelete={removeDocument} />
              )) : <p className="py-6 text-center text-sm text-slate-500">No documents yet. Upload a PDF to get started.</p>}
            </div>
          </Surface>
          <Surface className="p-5 sm:p-6">
            <SectionTitle title="Recent conversations" link="View history" to="/history" />
            <div className="divide-y divide-slate-100">
              {visibleConversations.length ? visibleConversations.map((conversation) => (
                <Link to="/chat" key={conversation.id} onClick={() => setActiveConversationId(conversation.id)} className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-0 hover:bg-slate-50/70">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><MessageSquareText size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-700">{conversation.title}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">Updated {formatDate(conversation.updatedAt)}</span>
                  </span>
                  <ArrowUpRight size={15} className="text-slate-300" />
                </Link>
              )) : <p className="py-6 text-center text-sm text-slate-500">No conversations yet.</p>}
            </div>
          </Surface>
        </div>

        <div className="space-y-6">
          <Surface className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div><h2 className="text-sm font-semibold text-slate-900">Upload a document</h2><p className="mt-1 text-xs text-slate-500">Add a PDF to your workspace</p></div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><FileText size={18} /></span>
            </div>
            <UploadDropzone compact onFiles={addFiles} />
          </Surface>
          <Surface className="relative overflow-hidden border-brand-100 bg-gradient-to-br from-brand-50/80 to-white p-5 sm:p-6">
            <span className="absolute -right-4 -top-5 h-24 w-24 rounded-full bg-brand-100/50 blur-2xl" />
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm"><Sparkles size={19} /></span>
            <h2 className="relative mt-4 text-sm font-semibold text-slate-900">Ready to explore?</h2>
            <p className="relative mt-1.5 text-xs leading-5 text-slate-500">Ask questions about an uploaded PDF and keep its key details close.</p>
            <Link to="/chat" className="relative mt-4 inline-flex items-center gap-2 text-xs font-semibold text-brand-700 hover:text-brand-800">Start a conversation <ArrowRight size={14} /></Link>
          </Surface>
          <div className="flex items-center gap-2 px-1 text-[11px] text-slate-400"><Zap size={13} className="text-amber-500" /> Your documents and chats are stored by the backend.</div>
        </div>
      </div>
    </>
  );
}
