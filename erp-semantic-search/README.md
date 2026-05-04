# ERP Semantic Search

A **production-ready semantic search microservice** for ERPNext — built entirely in Node.js + React, with zero Python modifications.

Search your ERP data in plain English: *"overdue invoices from Acme Corp"*, *"customers in Europe"*, *"pending orders over $50k"*.

---

## Architecture

```
React (Vite)  →  Express API  →  ERPNext REST (read-only)
                     │
              MongoDB + Redis
                     │
            FAISS vector store
                     │
            BullMQ async workers
```

## Quick Start (Mock Mode — no ERPNext needed)

```bash
# 1. Clone and enter the project
cd erp-semantic-search

# 2. Copy env (mock mode is ON by default)
cp .env.example .env

# 3. Start everything with Docker
docker compose up --build

# 4. Open the dashboard
open http://localhost:5173

# 5. View queue dashboard
open http://localhost:4000/admin/queues
```

## Development (without Docker)

### Prerequisites
- Node.js 20+
- MongoDB 7.0 running locally
- Redis 7.x running locally

### Run Both Apps Together

```bash
cd erp-semantic-search
npm run dev
```

This starts:
- frontend on `http://localhost:5173`
- backend on `http://localhost:4000`

### Backend

```bash
cd backend
npm install
cp ../.env.example .env   # edit as needed
npm run dev               # starts on :4000 with hot-reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev               # starts on :5173, proxies /api to :4000
```

---

## Environment Variables

See [`.env.example`](.env.example) for full documentation.

| Variable | Default | Description |
|---|---|---|
| `ERPNEXT_MOCK_MODE` | `true` | Use built-in mock data instead of live ERP |
| `EMBEDDING_PROVIDER` | `local` | `local` (free MiniLM) or `openai` (ada-002) |
| `VECTOR_STORE` | `faiss` | `faiss` (local) or `pinecone` (managed) |
| `OPENAI_API_KEY` | — | Required only if `EMBEDDING_PROVIDER=openai` |

---

## API Reference

### `GET /api/search`

Natural language search across ERP records.

**Query parameters:**

| Param | Required | Description |
|---|---|---|
| `q` | ✅ | Natural language query |
| `type` | ❌ | `invoice` \| `customer` \| `order` |
| `page` | ❌ | Page number (default: 1) |
| `pageSize` | ❌ | Results per page (default: 10, max: 50) |
| `sort` | ❌ | `relevance` \| `date` \| `amount` |

**Example:**
```bash
curl "http://localhost:4000/api/search?q=overdue+invoices+from+Acme&type=invoice" \
  -H "Authorization: token demo_key:demo_secret"
```

**Response:**
```json
{
  "results": [
    {
      "erpId": "INV-2024-00001",
      "type": "invoice",
      "title": "INV-2024-00001 — Acme Corp (Overdue)",
      "score": 0.0147,
      "semanticScore": 0.82,
      "keywordScore": 4.3,
      "metadata": {
        "customerName": "Acme Corp",
        "grandTotal": 45000,
        "outstandingAmount": 45000,
        "status": "Overdue",
        "dueDate": "2024-02-15"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 10,
  "durationMs": 42,
  "cached": false
}
```

### `GET /api/sync/status`

Returns sync state, document counts, and queue metrics.

### `POST /api/sync/trigger`

Triggers a manual sync (requires `System Manager` role).

### `GET /api/health`

Liveness/readiness probe.

---

## Sample Queries

| Query | What it finds |
|---|---|
| `overdue invoices from Acme Corp` | Invoices past due date for Acme |
| `customers in Europe with large orders` | European customers with high-value orders |
| `pending orders over 50000` | Sales orders above $50k not yet delivered |
| `partly paid invoices this quarter` | Invoices with partial payments |
| `TechStart outstanding balance` | All receivables for TechStart Inc |

---

## Folder Structure

```
erp-semantic-search/
├── docker-compose.yml
├── .env.example
├── backend/
│   └── src/
│       ├── config/          # env, mongo, redis
│       ├── models/          # Mongoose schemas
│       ├── services/
│       │   ├── erp/         # ERP client, normalizer, sync
│       │   ├── embedding/   # OpenAI / local MiniLM
│       │   ├── vector/      # FAISS / Pinecone + hybrid search
│       │   ├── cache/       # Redis cache
│       │   └── search/      # Search orchestrator
│       ├── workers/         # BullMQ sync + embedding workers
│       ├── controllers/     # Route handlers
│       ├── routes/          # Express routers
│       └── middleware/      # auth, rbac, rateLimit, errorHandler
└── frontend/
    └── src/
        ├── api/             # Axios client
        ├── components/      # SearchBar, ResultCard, FilterPanel, SyncStatus
        ├── hooks/           # useSearch, useSyncStatus
        ├── pages/           # Dashboard
        ├── store/           # Zustand search store
        └── types/           # Shared TS types
```

---

## Connecting to a Live ERPNext Instance

1. In ERPNext: go to **Settings → API Access → Generate API Key/Secret**
2. Update `.env`:
   ```env
   ERPNEXT_MOCK_MODE=false
   ERPNEXT_URL=https://your-erpnext.example.com
   ERPNEXT_API_KEY=your_key
   ERPNEXT_API_SECRET=your_secret
   ```
3. Restart: `docker compose restart backend`

The system will automatically sync all Invoices, Customers, and Sales Orders on startup.

---

## Switching to OpenAI Embeddings

```env
EMBEDDING_PROVIDER=openai
OPENAI_API_KEY=sk-...
EMBEDDING_DIMENSION=1536
```

> **Note**: If switching from local (384-dim) to OpenAI (1536-dim), clear the FAISS index:
> `docker compose exec backend rm -f /app/data/index.faiss`
> Then restart and re-sync.

---

## Tech Stack

| Component | Technology |
|---|---|
| API Server | Node.js 20 + Express 4 + TypeScript 5 |
| Database | MongoDB 7 (Mongoose) |
| Cache / Queues | Redis 7 + BullMQ |
| Embeddings | OpenAI ada-002 / local MiniLM via @xenova/transformers |
| Vector Search | FAISS (local) / Pinecone (cloud) |
| Hybrid Search | Cosine similarity + MongoDB $text via RRF |
| Frontend | React 18 + Vite 5 + TypeScript + Tailwind CSS 3 |
| State | Zustand |
| Animations | Framer Motion |
| Containers | Docker + Docker Compose |
