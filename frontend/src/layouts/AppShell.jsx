import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Command,
  FileText,
  LayoutDashboard,
  Menu,
  MessageCircle,
  MessageSquareText,
  Search,
  Settings,
  Sparkles,
  X,
} from "../components/Icons.jsx";
import {
  deleteConversation as deleteConversationRequest,
  deleteDocument as deleteDocumentRequest,
  listConversations,
  listDocuments,
  uploadDocument,
} from "../api/client.js";

const navigation = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, end: true },
  { label: "My Documents", to: "/documents", icon: FileText },
  { label: "AI Chat", to: "/chat", icon: MessageCircle },
];

const workspaceLinks = [
  { label: "Chat History", to: "/history", icon: MessageSquareText },
  { label: "Settings", to: "/settings", icon: Settings },
];

const pageTitles = {
  "/": "Dashboard",
  "/documents": "My Documents",
  "/chat": "AI Chat",
  "/history": "Chat History",
  "/settings": "Settings",
};

function Sidebar({ mobileOpen, onClose }) {
  const links = (items) =>
    items.map(({ label, to, icon: Icon, end }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onClose}
        className={({ isActive }) =>
          `nav-link ${isActive ? "nav-link-active" : "nav-link-idle"}`
        }
      >
        <Icon size={18} strokeWidth={1.8} />
        <span>{label}</span>
        {label === "AI Chat" && <span className="ml-auto rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">AI</span>}
      </NavLink>
    ));

  return (
    <>
      {mobileOpen && <button className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-5">
          <NavLink to="/" onClick={onClose} className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm shadow-brand-700/20">
              <Command size={19} strokeWidth={2.2} />
            </span>
            <span>
              <span className="block text-[15px] font-bold tracking-tight text-slate-900">DocuMind <span className="text-brand-700">AI</span></span>
              <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-slate-400">DOCUMENT WORKSPACE</span>
            </span>
          </NavLink>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-6">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Workspace</p>
          <nav className="space-y-1">{links(navigation)}</nav>
          <p className="mb-2 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Manage</p>
          <nav className="space-y-1">{links(workspaceLinks)}</nav>

          <div className="mt-9 rounded-xl border border-brand-100 bg-brand-50/70 p-3.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm">
              <Sparkles size={16} />
            </span>
            <p className="mt-3 text-xs font-semibold text-slate-800">Your AI workspace</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">Bring your PDFs together and find answers faster.</p>
            <NavLink to="/documents" onClick={onClose} className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-800">
              Explore documents <span aria-hidden="true">→</span>
            </NavLink>
          </div>
        </div>

        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">AI</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-slate-800">Local workspace</span>
              <span className="block truncate text-[11px] text-slate-400">Connected to backend</span>
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}

function Header({ onMenuClick, search, onSearchChange }) {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] ?? "DocuMind AI";
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <div className="hidden items-center gap-2 text-[11px] text-slate-400 sm:flex">
            <span>Workspace</span><span>/</span><span className="text-slate-600">{title}</span>
          </div>
          <p className="truncate text-sm font-semibold text-slate-800 sm:mt-1">{title}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-3">
        <div className={`absolute left-4 right-4 top-[84px] z-40 sm:static sm:block sm:w-auto ${searchOpen ? "block" : "hidden"}`}>
          <label className="relative block sm:w-[230px] lg:w-[280px]">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search documents..."
              aria-label="Search documents and conversations"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-300 focus:bg-white focus:ring-4 focus:ring-brand-100/70"
            />
          </label>
        </div>
        <button type="button" onClick={() => setSearchOpen((open) => !open)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:hidden" aria-label="Toggle search">
          <Search size={18} />
        </button>
        <NavLink to="/settings" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Workspace settings">
          <Settings size={18} />
        </NavLink>
      </div>
    </header>
  );
}

export default function AppShell() {
  const [documents, setDocuments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [globalSearch, setGlobalSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState("");

  const refreshWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    try {
      const [savedDocuments, savedConversations] = await Promise.all([
        listDocuments(),
        listConversations(),
      ]);
      setDocuments(savedDocuments);
      setConversations(savedConversations);
      setWorkspaceError("");
    } catch (error) {
      setWorkspaceError(error.message);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  const uploadDocuments = useCallback(async (files) => {
    for (const file of files) {
      const savedDocument = await uploadDocument(file);
      setDocuments((current) => [savedDocument, ...current]);
    }
  }, []);

  const removeDocument = useCallback(async (documentId) => {
    try {
      await deleteDocumentRequest(documentId);
      setDocuments((current) => current.filter((document) => document.id !== documentId));
    } catch (error) {
      setWorkspaceError(error.message);
    }
  }, []);

  const removeConversation = useCallback(async (conversationId) => {
    try {
      await deleteConversationRequest(conversationId);
      setConversations((current) => current.filter((item) => item.id !== conversationId));
      setActiveConversationId((current) => current === conversationId ? null : current);
    } catch (error) {
      setWorkspaceError(error.message);
    }
  }, []);

  const outletContext = useMemo(
    () => ({
      documents,
      conversations,
      setConversations,
      activeConversationId,
      setActiveConversationId,
      globalSearch,
      setGlobalSearch,
      workspaceLoading,
      workspaceError,
      setWorkspaceError,
      uploadDocuments,
      removeDocument,
      removeConversation,
    }),
    [
      documents,
      conversations,
      activeConversationId,
      globalSearch,
      workspaceLoading,
      workspaceError,
      uploadDocuments,
      removeDocument,
      removeConversation,
    ],
  );

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="min-h-screen lg:pl-[248px]">
        <Header onMenuClick={() => setMobileOpen(true)} search={globalSearch} onSearchChange={setGlobalSearch} />
        <main className="mx-auto max-w-[1480px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9">
          {workspaceError && (
            <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <span>{workspaceError}</span>
              <button type="button" onClick={() => setWorkspaceError("")} className="font-semibold">Dismiss</button>
            </div>
          )}
          <Outlet context={outletContext} />
        </main>
        <footer className="px-4 pb-6 text-center text-[10px] text-slate-400 sm:px-7 lg:px-9">
          DocuMind AI · Connected to your backend workspace
        </footer>
      </div>
    </div>
  );
}
