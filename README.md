# ⚖️ Jurisprudence — Legal Intelligence Platform

An AI-powered legal research and litigation platform with multi-agent reasoning, vector-based RAG retrieval, and courtroom simulation.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Jurisprudence                            │
├─────────────┬──────────────────┬──────────────────┬────────────┤
│  FastAPI    │    Celery        │    FAISS         │  React     │
│  REST API   │    Workers       │    Vector DB     │  Frontend  │
├─────────────┴──────────────────┴──────────────────┴────────────┤
│  PostgreSQL (data)  │  Redis (queue/cache)                      │
└─────────────────────────────────────────────────────────────────┘
```

## Features

| Feature | Description |
|---|---|
| 🔐 Auth + Multi-Tenant | JWT, bcrypt, tenant isolation |
| 📄 Document Ingestion | PDF/TXT → chunk → embed → FAISS |
| 🔍 RAG Retrieval | Sentence Transformers + FAISS cosine search |
| 🤖 Multi-Agent IRAC | Retrieval → Argument → Counter → Verify → Cite |
| 💬 Research Copilot | RAG-augmented conversational legal assistant |
| ⚖️ Litigation Simulation | Plaintiff + Defendant + Evidence + Judge agents |
| 📊 Dashboard | Real-time stats and activity |

---

## Quick Start

### Prerequisites
- Docker & Docker Compose
- OpenAI API Key

### 1. Clone & configure

```bash
git clone <repo>
cd jurisprudence
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```
OPENAI_API_KEY=sk-your-key-here
JWT_SECRET=your-secret-here
```

### 2. Start with Docker Compose

```bash
docker-compose up --build
```

Services:
- **Frontend**: http://localhost:3000
- **API**: http://localhost:8000
- **API Docs**: http://localhost:8000/api/docs

---

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Copy and configure env
cp .env.example .env

# Start API
uvicorn app.main:app --reload --port 8000

# Start Celery worker (separate terminal)
celery -A app.celery_app.celery_app worker --loglevel=info
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Register + create tenant |
| POST | `/api/v1/auth/login` | Login |
| GET | `/api/v1/auth/me` | Current user |
| POST | `/api/v1/documents/upload` | Upload document |
| GET | `/api/v1/documents/list` | List documents |
| POST | `/api/v1/analysis/run` | Run IRAC analysis |
| GET | `/api/v1/analysis/{id}` | Get analysis result |
| POST | `/api/v1/copilot/chat` | Send chat message |
| GET | `/api/v1/copilot/conversations` | List conversations |
| POST | `/api/v1/litigation/simulate` | Start simulation |
| GET | `/api/v1/litigation/result/{id}` | Get result |
| GET | `/api/v1/dashboard/stats` | Dashboard stats |

---

## Multi-Agent Pipeline

```
User Query
    │
    ▼
RetrievalAgent ──── FAISS vector search
    │
    ▼
ArgumentAgent ───── IRAC reasoning (LLM)
    │
    ▼
CounterAgent ──────  Opposing arguments (LLM)
    │
    ▼
VerificationAgent ── Logic validation (LLM)
    │
    ▼
CitationAgent ───── Citation formatting (LLM)
    │
    ▼
Final JSON Output
```

## Anti-Hallucination

- All agents operate **strictly** on retrieved legal context
- If no context is found → returns `"insufficient legal authority"`
- No case law is ever invented
- VerificationAgent cross-checks logic consistency

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | JWT signing secret |
| `OPENAI_API_KEY` | OpenAI API key |
| `FAISS_INDEX_PATH` | Path to FAISS index files |

---

## Tech Stack

**Backend**: Python 3.11, FastAPI, Celery, Redis, PostgreSQL, SQLAlchemy, FAISS, Sentence Transformers, OpenAI

**Frontend**: React 18, Vite, Tailwind CSS, Zustand, Framer Motion, React Router

**Infra**: Docker, Nginx, Railway-compatible
