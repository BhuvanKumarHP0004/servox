# Servox — System Architecture

> Extracted and modernized from `table_flow` (legacy Ollama + Faster-Whisper removed; replaced by **HeyKoala Voice API** and **OpenRouter → AWS Bedrock**, backed by **PostgreSQL 16**).

---

## 1. High-Level Flow

```mermaid
flowchart TD
    User(["User / Diner"])

    subgraph Channels ["1. Input Channels (HeyKoala)"]
        Call["Call Channel<br/>POST /api/v1/calls/start"]
        HKCall["HeyKoala Voice Call<br/>STT + TTS (Sarvam/Deepgram + Cartesia/Sarvam)"]
        WebVoice["Web Voice Interface<br/>POST /api/v1/web-voice/session"]
        HKWeb["HeyKoala STT<br/>POST /api/v1/web-voice/input"]
    end

    subgraph Core ["2. LangChain Agentic Core"]
        Agent["Servox LangChain Agent<br/>(createReactAgent + OpenRouter → AWS Bedrock + Tools)"]
        Memory[("DB Memory (PostgreSQL 16)<br/>agent_sessions · agent_chat_messages")]
        Cache[("Redis Cache (servox_redis)<br/>Menu · Tables · Waiter · Hot Memory")]
    end

    subgraph Outputs ["3. Downstream Operations"]
        Kitchen["Kitchen (KDS)<br/>/api/v1/kitchen/{stream,orders,menu/86}"]
        Waiter["Waiter Service<br/>/api/v1/waiter/{stream,tasks,call,tables}"]
        BillAdmin["Bill / Admin<br/>/api/v1/billing/* · /api/v1/admin/* · /api/v1/menu/*"]
    end

    User <--> Call
    Call <--> HKCall
    HKCall <--> Agent

    User <--> WebVoice
    WebVoice <--> HKWeb
    HKWeb <--> Agent

    Agent <--> Memory
    Agent <--> Cache

    Agent --> Kitchen
    Agent --> Waiter
    Agent --> BillAdmin
    Kitchen -->|Order READY -> SERVE_ORDER| Waiter
    Waiter -->|Order SERVED -> Table Billing| BillAdmin
```

---

## 2. What Was Extracted vs. Removed from `table_flow`

### Extracted (Backend Data, Logic & Database)
- **Catalog Data (`data/`)**:
  - [menu.json](file:///home/bhuvankumarhp/forex/servox/data/menu.json) — 45-dish culinary catalog with regional aliases (South Indian, North Indian, Breads, Rice, Beverages, Fast Food, Indo-Chinese).
- **Deterministic Order Parser & Candidate Pruning (`src/orderParser.js`)**:
  - [orderParser.js](file:///home/bhuvankumarhp/forex/servox/src/orderParser.js)
  - `selectCandidateMenu(transcript, allItems)` — Exact alias/name word-boundary matching, chicken/murgh protein guard, and token overlap filtering (~85% token reduction for LLM prompts).
  - `parseTranscript(text, tableNum, menuItems)` — Pure JS regex fallback supporting number words, 20+ restaurant modifiers (`extra sambar`, `less sugar`, `extra crispy`, etc.), and stock checks.
- **PostgreSQL 16 Database Schema & Seed (`db/init/`)**:
  - [01_schema.sql](file:///home/bhuvankumarhp/forex/servox/db/init/01_schema.sql) & [02_seed_menu.sql](file:///home/bhuvankumarhp/forex/servox/db/init/02_seed_menu.sql) — Core restaurant tables plus HeyKoala API integration tables.

### Removed
- **Frontend Dashboards (`public/`)**: Removed `index.html`, `customer.html`, `table/index.html`, `kitchen.html`, `admin.html`, `static/chime.mp3`, `static/js/tailwind.js`, and `static/js/lucide.js` per user instruction (not working on frontend dashboard).
- **Ollama** (`ollama/ollama:latest` container, `qwen2.5:1.5b`, `OLLAMA_URL`, `OLLAMA_MODEL`, `/api/chat` integration) — replaced by OpenRouter → AWS Bedrock & HeyKoala LLM configs.
- **Whisper / Faster-Whisper** (`faster-whisper`, `WhisperModel`, `model_cache/huggingface/`, `/api/v1/voice/transcribe` WAV upload, sample `.wav` files) — replaced by HeyKoala Voice API (`@heykoalaai/client` + Sarvam/Deepgram STT + Cartesia/Sarvam TTS + Krisp Viva + Silero VAD).
- **Hackathon Media / Duplicates** (`demo.mp4`, `promo.mp4`, `tableflow_final.mp4`, `deck.html`, `pitch-deck.pdf`, duplicate Vercel `api/` copies, unused `n8n/local-files/`).

---

## 3. PostgreSQL 16 Database Schema (`servox_db`)

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `menu_items` | 45-dish catalog, volatile inventory & demand counters | `id`, `name`, `category`, `price_inr`, `stock_qty`, `is_available`, `low_stock_threshold`, `prep_time_minutes`, `order_count`, `last_ordered_at`, `updated_at` |
| `regional_aliases` | Colloquial / regional dish phrases (`kaapi`, `masala dose`, `murgh makhani`) | `id`, `menu_item_id` (FK), `alias_phrase` |
| `restaurant_tables` | 30-table floor occupancy (`VACANT`, `SEATED`, `ORDER_PLACED`, `SERVED`) | `table_number` (PK 1..30), `status`, `active_call_room`, `occupied_since`, `last_activity_at`, `has_active_alert` |
| `orders` | Table orders & KOT lifecycle (`DRAFT`..`SETTLED`) + SLA watch | `id`, `table_number`, `status`, `total_inr`, `confirmed_at`, `preparing_at`, `ready_at`, `served_at`, `sla_minutes`, `delay_alerted` |
| `order_items` | Line items & preparation modifiers | `id`, `order_id` (FK), `menu_item_id` (FK), `quantity`, `unit_price_inr`, `modifiers` |
| `voice_call_sessions` | HeyKoala `/webCall` room sessions, metadata & chosen STT/LLM/TTS config | `id`, `room_name` (UNIQUE), `agent_name`, `table_number`, `participant_identity`, `participant_name`, `stt_provider`, `llm_model`, `tts_provider`, `metadata` (JSONB), `status`, `started_at`, `ended_at` |
| `voice_call_events` | HeyKoala `call_event_webhook` audit stream (`room_started`, `room_finished`, `participant_joined`, `participant_left`) | `id`, `room_name`, `event_type`, `participant_identity`, `payload` (JSONB), `received_at` |
| `agent_sessions` | LangChain session metadata & essential cached state (`draft_items`, `last_order_id`, `table_number`) | `session_id` (PK), `table_number`, `call_room_name`, `summary`, `state` (JSONB), `created_at`, `updated_at` |
| `agent_chat_messages` | Persistent LangChain `BaseMessage` history (`human`, `ai`, `system`, `tool`) | `id`, `session_id` (FK), `message_type`, `message_data` (JSONB), `created_at` |
| `waiter_tasks` | Waiter service queue (`SERVE_ORDER`, `ASSISTANCE`, `WATER_REFILL`, `BILL_REQUEST`) | `id`, `table_number`, `task_type`, `order_id` (FK), `priority`, `sla_seconds`, `escalated`, `acknowledged_at`, `completed_at`, `status` |
| `operational_alerts` | Active/acknowledged/resolved operational alerts across Kitchen, Waiter, Menu & Billing | `id`, `alert_type`, `target_role`, `severity`, `status`, `dedupe_key`, `table_number`, `order_id`, `menu_item_id`, `waiter_task_id`, `title`, `message` |
| `audit_documents` | Agentic RAG corpus with PostgreSQL `tsvector` + GIN FTS (`SYSTEM_POLICY`, `ALERT_AUDIT`, `ORDER_AUDIT`, `WAITER_AUDIT`, `VOICE_CALL_AUDIT`, `INVENTORY_AUDIT`, `ADMIN_AUDIT_NOTE`) | `id`, `doc_type`, `source_table`, `source_id`, `table_number`, `title`, `content`, `metadata`, `search_vector` |

---

## 4. Key Design Patterns & LangChain Agentic Layer
- **Two User Input Channels**:
  - **Call (HeyKoala STT + TTS)**: `POST /api/v1/calls/start` / `POST /api/v1/heykoala/web-call` + `POST /api/v1/heykoala/webhook?mode=call` + `POST /api/v1/heykoala/events`.
  - **Web Voice Interface (HeyKoala STT)**: `POST /api/v1/web-voice/session` + `POST /api/v1/heykoala/webhook?mode=web-voice` + `POST /api/v1/web-voice/input` / `POST /api/v1/voice/parse`.
- **LangChain ReAct Order Agent (`src/agent/servoxAgent.js`)**: Uses `@langchain/langgraph/prebuilt` (`createReactAgent`) + `ChatOpenAI` configured for OpenRouter → AWS Bedrock (`https://openrouter.ai/api/v1`) with 8 tools (`search_menu`, `get_frequent_items`, `get_table_context`, `save_draft_items`, `confirm_order`, `check_order_status`, `call_waiter`, `get_table_bill`), falling back seamlessly to `src/orderParser.js` + fallback service intent detection when `OPENROUTER_API_KEY` is absent or unreachable.
- **Admin Audit Agentic RAG (`src/agent/adminAuditAgent.js`, `src/services/auditRagService.js`)**: Syncs volatile alerts, orders, waiter tasks, HeyKoala voice calls, and menu inventory + SLA policies into `audit_documents` (`tsvector` GIN index + `ILIKE` fallback) and runs a LangChain ReAct Audit Agent with 5 tools (`rag_search_audits`, `query_live_audit_metrics`, `query_voice_call_audits`, `query_frequent_items`, `record_audit_finding`) + persistent DB session memory (`admin-audit:{sessionId}`).
- **DB Memory (`src/agent/postgresMemory.js`)**: `CachedPostgresChatMessageHistory` persists conversation turns in `agent_chat_messages` and essential session state (`draft_items`, `last_order_id`, `last_waiter_task_id`, `channel_mode`) in `agent_sessions.state`.
- **Volatile DB State & Minimal Redis Cache (`src/cache/redisCache.js`, `servox_redis :6379`)**: No API key required (local Docker network). Redis stores only 4 key patterns (`servox:menu:all` 30s TTL, `servox:menu:frequent` 60s TTL for top ordered dishes with instant invalidation on confirm/stock updates, `servox:agent:memory:{sessionId}` 15m TTL, `servox:agent:state:{sessionId}` 15m TTL); volatile operational entities (tables, waiter tasks, alerts, call rooms, `order_count`, stock) write directly to PostgreSQL.
- **Activated Operational Alerts Engine (`src/services/alertService.js`, `src/services/alertMonitor.js`)**:
  - Background monitor (`poll=15000ms`) + immediate event triggers covering: `KITCHEN_DELAY` (> 5 min SLA, auto-escalating a Waiter task), `WAITER_ALERT` / `BILL_REQUEST_ALERT` / `ORDER_READY_ALERT`, `WAITER_SLA_BREACH` (180s pending SLA, auto-escalating to `URGENT`), `MENU_OUT_OF_STOCK` (86), and `MENU_LOW_STOCK`.
  - Endpoints: `GET /api/v1/alerts/stream` (SSE), `GET /api/v1/alerts`, `POST /api/v1/alerts/evaluate`, `PATCH /api/v1/alerts/:alertId/acknowledge`, `PATCH /api/v1/alerts/:alertId/resolve`.
- **Three Operational Outputs**:
  - **Kitchen**: `GET /api/v1/kitchen/stream` (SSE), `GET /api/v1/kitchen/orders`, `PATCH /api/v1/kitchen/orders/:orderId/status` (marking `READY` auto-dispatches a Waiter `SERVE_ORDER` task + `ORDER_READY_ALERT`), `PATCH /api/v1/kitchen/menu/:itemId/86`.
  - **Waiter**: `GET /api/v1/waiter/stream` (SSE), `GET /api/v1/waiter/tasks`, `POST /api/v1/waiter/tasks`, `POST /api/v1/waiter/call`, `PATCH /api/v1/waiter/tasks/:taskId/status`, `GET /api/v1/waiter/tables`.
  - **Bill / Admin & RAG**: `GET /api/v1/billing/tables/:tableNumber` (5% GST), `POST /api/v1/billing/tables/:tableNumber/settle`, `GET /api/v1/admin/overview`, `GET /api/v1/admin/calls`, `GET /api/v1/admin/cache`, `GET /api/v1/admin/db-health`, `/api/v1/admin/rag/{sync,ingest,documents,query}`, `/api/v1/menu/frequent`, plus `/api/v1/menu/*`, `/api/v1/orders/*`, `/api/v1/tables`.




