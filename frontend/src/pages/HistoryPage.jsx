import { useOutletContext, useNavigate } from "react-router-dom";
import { MessageSquareText, Search, Trash2 } from "../components/Icons.jsx";
import { EmptyState, PageHeading, Surface, formatDate } from "../components/Primitives.jsx";

export default function HistoryPage() {
  const navigate = useNavigate();
  const {
    conversations,
    removeConversation,
    setActiveConversationId,
    globalSearch,
    workspaceLoading,
  } = useOutletContext();
  const filtered = conversations.filter((conversation) =>
    `${conversation.title} ${conversation.messages.map((message) => message.content).join(" ")}`
      .toLowerCase()
      .includes(globalSearch.toLowerCase()),
  );

  function openConversation(id) {
    setActiveConversationId(id);
    navigate("/chat");
  }

  return (
    <>
      <PageHeading eyebrow="Your workspace" title="Chat History" description="Pick up where you left off or tidy up old conversations." />
      <Surface className="mx-auto max-w-[960px] p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div><h2 className="text-sm font-semibold text-slate-900">Previous conversations</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} conversations</p></div>
          <span className="hidden items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-400 sm:inline-flex"><Search size={14} /> Use the search above</span>
        </div>
        {workspaceLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading conversations…</p> : filtered.length ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((conversation) => (
              <article key={conversation.id} className="group flex items-center gap-3 py-4 first:pt-1">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><MessageSquareText size={18} /></span>
                <button type="button" onClick={() => openConversation(conversation.id)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-brand-700">{conversation.title}</span>
                  <span className="mt-1.5 block truncate text-[11px] text-slate-400">{conversation.messages.at(-1)?.content ?? "No messages yet"}</span>
                </button>
                <span className="hidden whitespace-nowrap text-[11px] text-slate-400 sm:block">{formatDate(conversation.updatedAt)}</span>
                <button
                  type="button"
                  aria-label={`Delete ${conversation.title}`}
                  onClick={() => removeConversation(conversation.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={conversations.length ? "No conversations found" : "No conversations yet"} description={conversations.length ? "Try a different search term." : "Start a chat with one of your documents to see it here."} icon={MessageSquareText} />
        )}
      </Surface>
    </>
  );
}
