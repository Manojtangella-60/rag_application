import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowDown,
  Check,
  ChevronDown,
  FileText,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  UserRound,
} from "../components/Icons.jsx";
import { CitationCard } from "../components/CitationCard.jsx";
import { Button, PageHeading, Surface } from "../components/Primitives.jsx";
import { sendChatMessage } from "../api/client.js";

const quickPrompts = [
  "Summarize this document",
  "Find the key takeaways",
  "What does this document say about…?",
];

function MessageBubble({ message, document }) {
  const isUser = message.role === "user";
  const timestamp = message.createdAt
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(message.createdAt))
    : "";
  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isUser ? "bg-sky-100 text-sky-700" : "bg-brand-700 text-white"}`}>
        {isUser ? <UserRound size={15} /> : <Sparkles size={15} />}
      </span>
      <div className={`max-w-[min(82%,620px)] ${isUser ? "text-right" : ""}`}>
        <p className={`mb-1.5 text-[10px] font-semibold ${isUser ? "text-slate-400" : "text-brand-700"}`}>{isUser ? "You" : "DocuMind AI"} {timestamp && <span className="font-normal text-slate-400">· {timestamp}</span>}</p>
        <div className={`rounded-2xl px-4 py-3 text-left text-[13px] leading-6 ${isUser ? "rounded-tr-sm bg-brand-700 text-white" : "rounded-tl-sm border border-slate-200 bg-white text-slate-700 shadow-sm"}`}>
          {message.content}
        </div>
        {!isUser && message.source && document && <CitationCard document={document} page={message.source.page} excerpt={message.source.excerpt} />}
        {!isUser && message.source && <p className="mt-2 text-[10px] text-slate-400">Grounded in your uploaded document</p>}
      </div>
    </div>
  );
}

export default function ChatPage() {
  const navigate = useNavigate();
  const {
    documents,
    conversations,
    setConversations,
    activeConversationId,
    setActiveConversationId,
    setWorkspaceError,
  } = useOutletContext();
  const [question, setQuestion] = useState("");
  const [selectedDocumentId, setSelectedDocumentId] = useState(
    documents.find((document) => document.status === "ready")?.id ?? "",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );
  const readyDocuments = useMemo(
    () => documents.filter((document) => document.status === "ready"),
    [documents],
  );

  useEffect(() => {
    if (!selectedDocumentId || !readyDocuments.some((document) => document.id === selectedDocumentId)) {
      setSelectedDocumentId(readyDocuments[0]?.id ?? "");
    }
  }, [readyDocuments, selectedDocumentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, loading]);

  function startConversation() {
    setActiveConversationId(null);
    setError("");
  }

  async function sendMessage(value = question) {
    const content = value.trim();
    if (!content || loading) return;
    if (!readyDocuments.length) {
      setError("Upload a PDF and wait for indexing before asking a question.");
      return;
    }

    const targetDocument = readyDocuments.find((document) => document.id === selectedDocumentId);
    if (!targetDocument) {
      setError("Choose a ready document before asking a question.");
      return;
    }

    setQuestion("");
    setError("");
    setWorkspaceError("");
    setLoading(true);

    try {
      const { conversation } = await sendChatMessage({
        question: content,
        documentId: targetDocument.id,
        conversationId: activeConversationId,
      });
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ]);
      setActiveConversationId(conversation.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Your AI workspace"
        title="Ask your documents"
        description="Explore your PDFs with a little help from AI."
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={startConversation}><Plus size={15} /> New chat</Button>
            <Button onClick={() => navigate("/history")}>History <ArrowDown size={14} /></Button>
          </div>
        }
      />

      <Surface className="mx-auto flex min-h-[570px] max-w-[980px] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><MessageCircle size={18} /></span>
            <div className="min-w-0"><p className="truncate text-xs font-semibold text-slate-800">{activeConversation?.title ?? "New conversation"}</p><p className="mt-0.5 text-[10px] text-slate-400">Answers use the selected document and Groq</p></div>
          </div>
          <label className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-500">
            <FileText size={14} className="shrink-0 text-brand-700" />
            <select value={selectedDocumentId} onChange={(event) => setSelectedDocumentId(event.target.value)} className="max-w-[190px] min-w-0 bg-transparent text-xs text-slate-700 outline-none" aria-label="Choose a document for this chat">
              {readyDocuments.length ? readyDocuments.map((document) => <option key={document.id} value={document.id}>{document.name}</option>) : <option value="">No ready documents</option>}
            </select>
            <ChevronDown size={13} className="shrink-0 text-slate-400" />
          </label>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto bg-slate-50/50 px-4 py-6 sm:px-7">
          {activeConversation?.messages.length ? (
            activeConversation.messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                document={documents.find((item) => item.id === message.source?.documentId) ?? (message.source?.filename ? { name: message.source.filename } : null)}
              />
            ))
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Sparkles size={24} /></span>
              <h2 className="mt-5 text-lg font-semibold tracking-tight text-slate-900">What would you like to know?</h2>
              <p className="mt-2 max-w-sm text-xs leading-5 text-slate-500">Ask a question about an uploaded PDF. Answers are generated from its extracted text.</p>
              <div className="mt-6 grid w-full max-w-[610px] gap-2 sm:grid-cols-3">
                {quickPrompts.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => sendMessage(prompt)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-[11px] font-medium text-slate-600 shadow-sm transition hover:border-brand-200 hover:text-brand-700">
                    <span className="mb-2 block text-brand-600"><Sparkles size={14} /></span>{prompt}
                  </button>
                ))}
              </div>
            </div>
          )}
          {loading && (
            <div className="flex gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-white"><Sparkles size={15} /></span>
              <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <span className="flex items-center gap-2 text-xs text-slate-500"><span className="flex gap-1"><i className="typing-dot" /><i className="typing-dot animation-delay-150" /><i className="typing-dot animation-delay-300" /></span> Searching the document and generating an answer…</span>
              </div>
            </div>
          )}
          {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">{error}</div>}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-100 bg-white p-3 sm:p-5">
          <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-100/70">
            <label htmlFor="chat-question" className="sr-only">Ask a question</label>
            <textarea
              id="chat-question"
              rows={1}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask a question about your documents..."
              className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2.5 text-xs leading-5 text-slate-700 outline-none placeholder:text-slate-400"
            />
            <button type="submit" disabled={!question.trim() || loading} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400" aria-label="Send message">
              <Send size={16} />
            </button>
          </form>
          <p className="mt-2 text-center text-[10px] text-slate-400"><Check size={11} className="mr-1 inline" /> Relevant excerpts, recent chat messages, and your question are sent to Groq.</p>
        </div>
      </Surface>
    </>
  );
}
