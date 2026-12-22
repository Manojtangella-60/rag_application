# AI Document Assistant

A document question-answering application with a React frontend and FastAPI backend. The frontend uses the backend as its source of truth; uploaded PDFs, extracted text, and chat history are persisted by the backend.

## Project structure

```text
ai-document-assistant/
|-- backend/
|   |-- app/
|   |   |-- api/v1/             # Versioned API router and endpoint modules
|   |   |-- core/               # Settings, errors, and shared configuration
|   |   |-- db/                 # SQLAlchemy engine, session, and table initialization
|   |   |-- models/             # User, document/chunk, and chat tables
|   |   |-- schemas/            # Pydantic request and response types
|   |   |-- services/           # API use cases, local retrieval, and LangChain chat
|   |   |-- rag/                # Reserved for future vector/embedding integrations
|   |   |-- document_processing/# PDF parsing and LangChain text splitting
|   |   `-- main.py             # FastAPI application entry point
|   |-- tests/                  # Backend, database, upload, chat, and RAG tests
|   |-- .env.example            # Backend environment-variable template
|   |-- .gitignore              # Backend-specific generated and secret files
|   |-- requirements.txt        # Stage-specific runtime dependencies
|   `-- requirements-dev.txt    # Backend test dependencies
|-- frontend/
|   |-- public/                 # Static assets
|   |-- src/
|   |   |-- components/         # Reusable UI building blocks
|   |   |-- api/                # Frontend API client
|   |   |-- layouts/            # Shared app shell, sidebar, and header
|   |   |-- pages/              # Dashboard, documents, chat, history, and settings
|   |-- .env.example            # Frontend environment-variable template
|   |-- .gitignore              # Frontend-specific generated and secret files
|   |-- package.json            # Frontend scripts and dependencies
|   |-- postcss.config.js       # Tailwind CSS processing
|   |-- tailwind.config.js      # Tailwind CSS content/theme configuration
|   `-- vite.config.js           # Vite development-server configuration
`-- README.md                   # Setup, architecture, and API contract
```

The backend accepts text-based PDFs, stores the original files and extracted page text, and answers document questions through a LangChain RAG pipeline backed by Groq. LangChain's recursive text splitter creates page-aware chunks; a local keyword retriever selects relevant chunks, and a LangChain prompt/model chain generates grounded answers. This uses no vector database or embeddings API key, so retrieval is keyword-based rather than semantic. The default database is SQLite at `backend/data/documind.db`; set `DATABASE_URL` to use PostgreSQL instead. Scanned PDFs that need OCR are not supported. There is no authentication or per-user data isolation, so do not expose this service publicly as-is.

## Requirements

- Node.js and npm
- Python 3.11 or newer
- SQLite is used by default; PostgreSQL is optional through `DATABASE_URL`.
- A Groq API key is required for chat. Document upload and listing work without it.
- No embeddings API key is needed for the current local keyword retrieval.

## Setup

### Backend

From the project root:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Add your Groq key to GROQ_API_KEY in .env to enable chat.
python -m pytest
uvicorn app.main:app --reload
```

The backend creates its tables at startup. When using PostgreSQL, set `DATABASE_URL` to a connection string with the `postgresql+psycopg://` driver prefix. Uploaded PDFs are stored under `backend/uploads`; extracted text and chat history are stored in the database. Set `GROQ_API_KEY` and, optionally, `GROQ_CHAT_MODEL` in `backend/.env`. Never expose the Groq key in frontend code.

If PostgreSQL is temporarily unavailable during local development, set `DATABASE_URL` only in the backend process to `sqlite:///./data/documind-local.db`; this overrides `.env` for that run without changing it.

The API will be available at `http://localhost:8000`; FastAPI's interactive API documentation will be at `http://localhost:8000/docs`. Verify health at `http://localhost:8000/api/v1/health`. Chat returns a clear service error until `GROQ_API_KEY` is set.

### Frontend

From the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Use the sidebar to move between the dashboard, documents, AI chat, chat history, and settings. Upload text-based PDFs up to 25 MB. Documents and conversations load from the backend and remain available after restarting the app.

For a non-default backend URL, set `BACKEND_API_URL` in the frontend environment; Vite proxies `/api` requests to it during development.

## Public deployment (Vercel + Render)

Deployment configuration is included in `frontend/vercel.json` and `render.yaml`. Deploy the backend to Render from the repository root using the blueprint. The blueprint configures a persistent disk for the SQLite database and uploaded PDFs; its paid `starter` instance and disk are required for persistence. Set `CORS_ORIGINS` in the Render service to a JSON list containing your Vercel origin, for example `["https://your-app.vercel.app"]`. Set `GROQ_API_KEY` in Render to enable chat.

Deploy the Vercel project with `frontend` as its root directory. Set `VITE_API_BASE_URL` in Vercel to the Render service origin (for example `https://your-api.onrender.com`, without a trailing slash), then redeploy the frontend. The Vercel rewrite serves the React app for client-side routes.

**Public access warning:** this app has no authentication or per-user data isolation. Anyone who can reach the deployed app can view and delete shared documents and chat history, and uploaded files may contain sensitive information. Only deploy non-sensitive demo data unless authentication and access controls have been added. Do not put `GROQ_API_KEY` in Vercel or frontend variables.

## Environment variables and secrets

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env` before configuring local services. Do not commit `.env` files. The Groq key belongs only in the backend environment; never expose it as a frontend variable or bundle it into browser code. For production, configure `VITE_API_BASE_URL` to the backend origin and set backend CORS to the frontend origin.

## Frontend/backend communication

The browser makes requests to the versioned FastAPI API under `/api/v1`. During local development, Vite proxies `/api` requests to `http://localhost:8000`, avoiding a separate browser CORS setup. Production deployments should configure the frontend's API base URL to the deployed backend origin and restrict backend CORS to the deployed frontend origin.

PDF files are uploaded as `multipart/form-data`; ordinary requests and responses use JSON. The backend owns file storage, PDF text extraction, local text retrieval, persistence, and Groq chat calls. Relevant excerpts, recent messages from the chat, and the user's question are sent to Groq.

## Implemented API contract (v1)

Implemented endpoints:

| Method | Path | Purpose | Request | Response |
|---|---|---|---|---|
| `GET` | `/api/v1/health` | Check whether the API is responding | None | `{"status":"ok"}` |
| `POST` | `/api/v1/documents` | Upload and index a text-based PDF | `multipart/form-data`, field `file` | Document record with `id`, `name`, `pages`, and `status` |
| `GET` | `/api/v1/documents` | List stored documents | None | Array of document records |
| `DELETE` | `/api/v1/documents/{document_id}` | Remove a document and its indexed content | None | `204 No Content` |
| `POST` | `/api/v1/chat` | Ask a question about a selected document | `{"question":"...","document_id":"<uuid>","conversation_id":"<uuid-or-null>"}` | Conversation with persisted messages and source excerpt |
| `GET` | `/api/v1/chat-sessions` | List saved conversations and messages | None | Array of conversation records |
| `DELETE` | `/api/v1/chat-sessions/{conversation_id}` | Delete a conversation | None | `204 No Content` |
| `GET` | `/api/v1/workspace-status` | Read non-secret provider configuration | None | Provider/model name and chat availability |

Request validation and application errors use an `{ "error": { "code": "...", "message": "...", ... } }` response envelope. This local workspace currently has no authentication or multi-user ownership; add those before exposing it beyond a trusted development environment.

## Next step

**Current stage: PDF upload, persisted workspace data, frontend/backend API integration, and LangChain-orchestrated Groq RAG are implemented.** Configure `GROQ_API_KEY` to enable generated answers; PostgreSQL can be selected with `DATABASE_URL`, otherwise local SQLite is used. Retrieval currently uses local keyword matching, not vector embeddings.
