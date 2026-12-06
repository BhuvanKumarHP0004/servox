# Agent Activity Log

Workspace: `/home/bhuvankumarhp/forex/servox`  
Purpose: Persistent chronological log of every action, inspection, file change, command execution, and decision taken by the agent.

---

## 2026-12-05

### 12:33 (+05:30) — Session Start & Log File Initialization
- **User Request**: Create a personal agent log file and record everything the agent does in it.
- **Actions Taken**:
  1. Listed workspace contents (`ls -la`) — observed `.git`, `README.md` (0 bytes), and `Readme.md` (18 bytes).
  2. Read `Readme.md` — contains `Servox Initilized`.
  3. Checked repository state (`git status && git log -n 5`) — on branch `main`, clean working tree, latest commit `8156636` ("Initilized").
  4. Created `AGENT_LOG.md` at `/home/bhuvankumarhp/forex/servox/AGENT_LOG.md` to track all ongoing and future agent work.
- **Status**: Log file initialized and ready; all subsequent actions in this workspace will be appended here.

### 12:35 (+05:30) — Memory & Parameters Files Created
- **User Request**: Create memory and parameters files and continuously take notes in them for whatever the user tells the agent.
- **Actions Taken**:
  1. Created `MEMORY.md` at `/home/bhuvankumarhp/forex/servox/MEMORY.md` to store ongoing user notes, context, preferences, and requirements.
  2. Created `PARAMETERS.md` at `/home/bhuvankumarhp/forex/servox/PARAMETERS.md` to store structured parameters, thresholds, settings, and specs.
  3. Updated `AGENT_LOG.md` with this entry.
- **Status**: `MEMORY.md` and `PARAMETERS.md` initialized; ready to record user input continuously across turns.

### 12:36 (+05:30) — Ready for User Initializations
- **User Message**: User stated they will provide initializations to work on.
- **Actions Taken**:
  1. Recorded note in `MEMORY.md`.
  2. Logged status in `AGENT_LOG.md`.
- **Status**: Awaiting initialization details from the user.

### 12:37 (+05:30) — Recorded & Checked `forgex-bedrock` Initialization
- **User Input**: Setup instruction for Claude Code / OpenCode / Cline using `npx forgex-bedrock@latest` (Node.js 22.12+).
- **Actions Taken**:
  1. Checked Node.js version and package metadata (`node -v && npm view forgex-bedrock --json`) — Node.js is `v22.23.1`; latest package is `forgex-bedrock@0.3.1`.
  2. Read package README (`npm view forgex-bedrock readme`) — confirmed it installs `ori` CLI and requires an OpenRouter team key (`FORGEX_OPENROUTER_KEY`, `--key`, or interactive prompt) to verify against OpenRouter and write `~/.ori/config.json`.
  3. Checked local state (`which ori`, `ls -la ~/.ori/`, env vars `FORGEX_OPENROUTER_KEY` and `OPENROUTER_API_KEY`) — `ori` is not installed, `~/.ori/` does not exist, and neither env var is set.
  4. Updated `MEMORY.md` and `PARAMETERS.md` with the initialization details and host status.
- **Status**: Blocked on execution until user confirms whether to run `npx forgex-bedrock@latest` (and how to supply the OpenRouter team key) or sends more initializations.

### 12:41 (+05:30) — HeyKoala API Integration Initialization & Persistence
- **User Request**: Perform all initializations from the provided HeyKoala API Integration Guide PDF and save them.
- **Actions Taken**:
  1. Inspected `@heykoalaai/client` via `npm view @heykoalaai/client` — confirmed `@heykoalaai/client@0.2.0` (MIT, 0 dependencies, browser voice web call SDK) and reviewed its backend/frontend integration patterns.
  2. Initialized Node.js project in `/home/bhuvankumarhp/forex/servox` (`npm init -y`) and installed `@heykoalaai/client` (`npm install @heykoalaai/client`), adding `@heykoalaai/client@^0.2.0` to `package.json` (`0 vulnerabilities`).
  3. Created `.gitignore` excluding `node_modules/`, `.env`, and `.env.local`.
  4. Saved all HeyKoala API endpoints, webhook response schema, STT/LLM/TTS options, tool/parameter schemas, VAD defaults, call event webhook fields, and Client SDK API details into `PARAMETERS.md` and `MEMORY.md`.
  5. Logged all steps in `AGENT_LOG.md`.
- **Status**: Workspace Node project and `@heykoalaai/client` SDK initialized and all HeyKoala specs saved. Pending user-specific credentials/choices (`X-API-Key`, `webhook_url`, `system_prompt`, STT/LLM/TTS selection, and OpenRouter team key for `forgex-bedrock`).

### 12:45 (+05:30) — Created `.env` File for API Keys
- **User Request**: Create a `.env` file with fields for HeyKoala voice API key and AI model key (OpenRouter -> AWS Bedrock).
- **Actions Taken**:
  1. Created `/home/bhuvankumarhp/forex/servox/.env` containing empty fields `HEYKOALA_API_KEY`, `OPENROUTER_API_KEY`, and `FORGEX_OPENROUTER_KEY`.
  2. Updated `PARAMETERS.md` and `MEMORY.md` to document the `.env` variable names.
  3. Logged this action in `AGENT_LOG.md`.
- **Status**: `.env` created and gitignored; awaiting user to fill in key values locally.

### 12:47 (+05:30) — Clarified `FORGEX_OPENROUTER_KEY` Usage
- **User Question**: Asked what `FORGEX_OPENROUTER_KEY` is and what value to provide in `.env`.
- **Actions Taken**:
  1. Explained that `FORGEX_OPENROUTER_KEY` takes the **same OpenRouter team key** (`sk-or-v1-...`) as `OPENROUTER_API_KEY`, specifically for running `npx forgex-bedrock --yes` non-interactively to configure `~/.ori/config.json` for `ori` (`ori claude`, `ori opencode`, `ori cline`), and is optional if running `npx forgex-bedrock@latest` interactively or not using `forgex-bedrock`.
  2. Logged this interaction in `AGENT_LOG.md`.
- **Status**: Answered user question.

### 12:54 (+05:30) — Initialized Docker Compose
- **User Request**: Initialize a Docker Compose setup.
- **Actions Taken**:
  1. Verified host Docker (`29.10.1`) and Docker Compose (`v5.7.1`).
  2. Created `.dockerignore` excluding `node_modules`, `.git`, `.gitignore`, `.env`, `.env.*`, log/memory/parameter markdown files, and `*.pdf`.
  3. Created `Dockerfile` using `node:22-alpine`, `npm ci --omit=dev`, exposing port `3000`, and running `CMD ["node", "index.js"]`.
  4. Created `compose.yaml` defining the `app` (`servox-app`) service with `env_file: .env`, `NODE_ENV` (`development` default), `PORT` (`3000` default), port mapping `${PORT:-3000}:3000`, and `restart: unless-stopped`.
  5. Validated configuration with `docker compose config -q` (passed, exit code 0).
  6. Updated `PARAMETERS.md`, `MEMORY.md`, and `AGENT_LOG.md`.
- **Status**: Docker Compose initialized and validated; ready to add `index.js` (or additional services if requested) before running `docker compose up --build`.

### 13:09 (+05:30) — Extracted `table_flow`, Initialized PostgreSQL Database, Removed `table_flow`
- **User Request**: Inspect `table_flow`, save the architecture, initialize all databases leveraging the provided API facilities, remove Ollama and Whisper pieces, extract prebuilt important files, and remove `table_flow`.
- **Actions Taken**:
  1. Inspected `table_flow/` (`README.md`, `docker-compose.yml`, `db/init/01_schema.sql`, `backend/app/{main.py,menu.py,voice.py}`, `api/index.js`, `servox-architecture-flow.html`, `static/menu.json`, and HTML portals).
  2. Extracted prebuilt UI portals and static assets into `public/` (`index.html`, `customer.html`, `table/index.html`, `kitchen.html`, `admin.html`, `static/{menu.json,chime.mp3,js/lucide.js,js/tailwind.js}`), removing Whisper `/api/v1/voice/transcribe` and Ollama/Whisper references.
  3. Extracted candidate menu pruning and deterministic regex parser into `src/orderParser.js` (tested with `node -e` on `"two masala dosas and one kaapi less sugar"` → `candidates: 2`, `2x Masala Dosa`, `1x Filter Coffee (less sugar)`).
  4. Created `db/init/01_schema.sql` and generated `db/init/02_seed_menu.sql` (7 tables supporting restaurant orders/menu/tables + HeyKoala `voice_call_sessions` and `voice_call_events`).
  5. Updated `compose.yaml` with `db` (`postgres:16-alpine`, `servox_db`), `pgdata` volume, `servox_net` network, healthcheck, and `DATABASE_URL` wiring.
  6. Ran `docker compose config -q && docker compose up -d db --wait` — `servox_db` started and became healthy; verified via `psql` (`7` tables, `45` `menu_items`, `175` `regional_aliases`, `30` `restaurant_tables`).
  7. Documented full architecture in `ARCHITECTURE.md`, updated `PARAMETERS.md` and `MEMORY.md`, and deleted `table_flow/` (`rm -rf table_flow`).
- **Status**: `servox_db` initialized and running healthy; `table_flow/` removed; architecture and prebuilt assets saved cleanly in `servox/`.

### 13:17 (+05:30) — Removed Frontend Dashboards (`public/`)
- **User Request**: Remove the frontend dashboard since the user is not working on it.
- **Actions Taken**:
  1. Preserved the 45-dish catalog by moving `public/static/menu.json` to `data/menu.json`.
  2. Updated `DEFAULT_MENU_PATH` in `src/orderParser.js` to load `data/menu.json` and verified with a Node smoke test (`menu: 45`, `candidates: 2`, `2x Masala Dosa`, `1x Filter Coffee (less sugar)`).
  3. Removed `public/` (`index.html`, `customer.html`, `table/index.html`, `kitchen.html`, `admin.html`, `static/chime.mp3`, `static/js/lucide.js`, `static/js/tailwind.js`).
  4. Updated `ARCHITECTURE.md`, `PARAMETERS.md`, `MEMORY.md`, and `AGENT_LOG.md`.
- **Status**: Workspace stripped down to backend/data/voice/database layers cleanly.

### 13:32 (+05:30) — Formatted API Endpoints & Initialized LangChain Agentic Architecture (DB Memory + Redis Cache)
- **User Request**: Correctly format all API endpoints and initialize a LangChain agentic architecture with DB memory and cache for essential details.
- **Actions Taken**:
  1. Installed npm dependencies (`express`, `pg`, `ioredis`, `dotenv`, `zod`, `langchain`, `@langchain/core`, `@langchain/openai`, `@langchain/langgraph`) with 0 vulnerabilities.
  2. Created `db/init/03_agent_memory.sql` (`agent_sessions`, `agent_chat_messages`) and applied it to `servox_db` (now 9 tables).
  3. Added `redis:7-alpine` (`servox_redis`, port `6379`, `redisdata` volume) to `compose.yaml` and started it (`docker compose up -d redis --wait`, healthy).
  4. Implemented modular backend under `src/` and `index.js`:
     - `src/config/env.js`, `src/db/pool.js`, `src/cache/redisCache.js`
     - `src/services/{menuService,orderService,heykoalaService}.js`
     - `src/agent/{postgresMemory,tools,servoxAgent}.js`
     - `src/routes/{health,heykoala,menu,orders,agent}.js`, `src/app.js`, `index.js`
  5. Verified end-to-end against live `servox_db` and `servox_redis`: `/health` (`postgresql: healthy`, `cache: redis-healthy`), `/api/v1/menu` (45 items), `/api/v1/heykoala/webhook` (`standard`, 4 tools), `/api/v1/heykoala/events`, `/api/v1/agent/chat` + `/api/v1/agent/memory/:sessionId`, `/api/v1/orders/confirm` → `/api/v1/orders/table/4/bill` (5% GST) → `/api/v1/orders/table/4/settle`, then cleaned up test data.
- **Status**: Full backend API, LangChain agentic architecture, PostgreSQL DB memory, and Redis cache initialized and verified.

### 13:43 (+05:30) — Implemented Hand-Drawn Architecture Flow & Full API Suite
- **User Request**: Understand the uploaded architecture diagram and build all components and API endpoints.
- **Actions Taken**:
  1. Created `db/init/04_waiter_tasks.sql` (`waiter_tasks`) and applied it to `servox_db` (now 10 PostgreSQL tables).
  2. Added `src/services/waiterService.js` (Waiter SSE stream, Redis-cached pending tasks, Kitchen `READY` -> `SERVE_ORDER` auto-dispatch, `SERVE_ORDER` completion -> order/table `SERVED` sync) and `src/services/adminService.js` (`getAdminOverview`, `listCallSessions`).
  3. Updated `src/services/orderService.js`, `src/services/heykoalaService.js`, `src/agent/tools.js` (7 tools including `call_waiter` and `get_table_bill`), and `src/agent/servoxAgent.js` (`channelMode` support + fallback waiter/bill intent handling).
  4. Added `src/routes/waiter.js`, `src/routes/kitchen.js`, `src/routes/billingAdmin.js`, updated `src/routes/heykoala.js`, `src/routes/agent.js` (`/calls/start`, `/web-voice/session`, `/web-voice/input`), and wired all routes in `src/app.js`.
  5. Ran a 13-step end-to-end verification across `/health`, `/api/v1`, Call & Web-Voice webhooks, Web Voice -> Agent order & waiter dispatch, Kitchen `READY` -> Waiter `SERVE_ORDER` -> Waiter `COMPLETED`, Billing 5% GST, Admin overview, and table settlement (all passed), then cleaned up test records.
- **Status**: Complete architecture from the diagram is implemented, verified against live PostgreSQL + Redis, and documented.

### 13:52 (+05:30) — Updated Architecture Diagram & Launched Full Docker Compose Stack
- **Actions Taken**:
  1. Updated the Mermaid flowchart in `ARCHITECTURE.md` to match the full flow (`User` → `Call (HeyKoala STT + TTS)` & `Web Voice Interface (HeyKoala STT)` → `LangChain Agent` ↔ `DB Memory` & `Redis Cache` → `Kitchen` / `Waiter` / `Bill & Admin`).
  2. Built and started the full Docker Compose stack (`docker compose up -d --build --wait`) — `servox_db` (`5432`, healthy), `servox_redis` (`6379`, healthy), and `servox-app` (`3000`, up).
  3. Verified live endpoints on `http://localhost:3000`: `GET /health` returned `{"status":"ok","service":"servox-api","dependencies":{"postgresql":"healthy","cache":"redis-healthy"}}` and `GET /api/v1` returned the full endpoint directory.
- **Status**: Full Servox containerized stack is running and healthy on port `3000`.

### 14:37 (+05:30) — Volatile DB Fields & Activated Operational Alerts Engine
- **User Request**: Keep volatile operational fields in DB (menu availability, stock, SLA timers, table state) and activate waiter alerts, >5 min kitchen delay alerts, and all required operational alerts.
- **Actions Taken**:
  1. Created `db/init/05_volatile_and_alerts.sql` and applied it to `servox_db` (`11` tables total, including `operational_alerts` and volatile columns on `menu_items`, `restaurant_tables`, `orders`, `waiter_tasks`).
  2. Implemented `src/services/alertService.js`, `src/services/alertMonitor.js`, and `src/routes/alerts.js` (`/api/v1/alerts/*`), and wired them into `index.js`, `src/app.js`, `src/config/env.js`, `src/cache/redisCache.js`, `src/services/{menuService,orderService,waiterService,adminService}.js`, and `src/routes/menu.js`.
  3. Fixed SQL parameter casting (`$1::varchar`) in `orderService.js` and `waiterService.js` and `float8` casting for `EXTRACT(EPOCH ...)` in `alertService.js`.
  4. Verified all alert lifecycles in live tests: Kitchen delay (>5m) + auto Waiter escalation, Waiter SLA breach (>3m), Menu 86 (`MENU_OUT_OF_STOCK`) & low-stock (`MENU_LOW_STOCK`) + auto-resolution, Order `READY` auto-resolving `KITCHEN_DELAY` + raising `ORDER_READY_ALERT`, and Waiter task completion auto-resolving waiter alerts.
  5. Rebuilt and restarted `servox-app` (`docker compose up -d --build app --wait`), verified logs (`Operational Alert Monitor active (poll=15000ms, kitchenSLA=5m, waiterSLA=180s)`), `GET /health`, and `GET /api/v1/alerts`.
  6. Updated `ARCHITECTURE.md`, `PARAMETERS.md`, `MEMORY.md`, and `AGENT_LOG.md`.
- **Status**: Volatile DB tracking and all real-time operational alerts are active and verified in Docker Compose.

### 14:48 (+05:30) — Audited Logs & Memory and Completed Remaining Gaps
- **User Request**: Read logs and memory, and complete anything that was still incomplete.
- **Gaps Found & Completed**:
  1. **Completed `forgex-bedrock` & `ori` Setup**: Verified `.env` keys (`HEYKOALA_API_KEY`, `OPENROUTER_API_KEY`, `FORGEX_OPENROUTER_KEY`) were populated; ran `npx -y forgex-bedrock@latest --yes` which installed `ori 0.17.5` into `~/.local/bin/ori`, verified OpenRouter → Amazon Bedrock (`$50.00` limit, allowed models `anthropic/claude-{opus,sonnet,haiku}-5.5`), and wrote `~/.ori/config.json`.
  2. **Fixed Default `OPENROUTER_MODEL` for Bedrock Guardrail**: Updated `src/config/env.js` default model from `anthropic/claude-sonnet-4.5` to `anthropic/claude-sonnet-5.5`, rebuilt `servox-app`, and verified live `POST /api/v1/agent/chat` succeeded with `"engine": "langchain-openrouter"` and `"memory_turns": 2`.
  3. **Completed `heykoalaService.js` Volatile & Alert Sync**: Updated `createWebCall` and `recordCallEvent` to sync `restaurant_tables` (`occupied_since`, `last_activity_at`, clearing `active_call_room` on `room_finished`) and emit `VOICE_CALL_ALERT` on call error events.
  4. **Added Repeatable Test Suite & `README.md`**: Created `tests/smoke.test.js`, wired `"test": "node --test tests/smoke.test.js"` in `package.json` (`5/5` passed via `npm test`), populated `README.md`, and updated `PARAMETERS.md`.
- **Status**: All previously pending initializations, integrations, tests, and documentation are complete and verified live.

### 14:49 (+05:30) — Answered Model / LLM Inquiry
- **User Question**: Asked which LLM is being used.
- **Actions Taken**:
  1. Reported the assistant model (Gemini 4 Hydrogen) as well as the configured Servox backend LLMs (`anthropic/claude-sonnet-5.5` via OpenRouter -> Amazon Bedrock for the LangChain agent, and `openai/gpt-5.4-mini` / `gemini-3.1-flash-lite` presets for HeyKoala).
  2. Logged this response in `AGENT_LOG.md`.
- **Status**: Answered user question.

### 14:56 (+05:30) — Verified Live Servox LLM (OpenRouter → Amazon Bedrock) & Expanded Test Suite
- **User Requests**: Confirm Servox LLM is working (`14:51`), and complete the remaining test coverage (`14:55`).
- **Actions Taken**:
  1. Ran a 2-turn live verification against `POST http://localhost:3000/api/v1/agent/chat` (`anthropic/claude-sonnet-5.5` via OpenRouter → Amazon Bedrock):
     - Turn 1 (`5314 ms`): Resolved `Butter Chicken` (`₹340`) and `kaapi` → `Filter Coffee` (`₹40`), `"engine": "langchain-openrouter"`, `"memory_turns": 2`.
     - Turn 2 (`10950 ms`): Added `2x Filter Coffee (less sugar)` using LangChain tools and persisted DB/Redis memory (`"memory_turns": 4`, `"last_engine": "langchain-openrouter"`). Cleaned test session afterward.
  2. Expanded `tests/smoke.test.js` to 6 integration tests covering: menu pruning/parser, `/health` (PostgreSQL + Redis), `/api/v1` & 45 menu items, HeyKoala Call/Web-Voice webhooks & `VOICE_CALL_ALERT` events, Web Voice → LangChain Agent + DB memory + Redis cache, and Kitchen (>5m) / Waiter SLA / Menu 86 & Low-Stock alert triggers + auto-resolution + 5% GST billing & table settlement.
  3. Executed `npm test` — **6/6 tests passed** (`fail: 0`).
- **Status**: Servox LangChain LLM (OpenRouter → Amazon Bedrock), DB memory, Redis cache, all operational alerts, and full smoke suite verified passing.

### 14:58 (+05:30) — Displayed Menu DB & Confirmed DB Connections
- **User Request**: Display the menu database and confirm database connections.
- **Actions Taken**:
  1. Queried `menu_items` joined with `regional_aliases` in `servox_db` (all 45 items + 175 aliases).
  2. Checked `pg_stat_activity` (`servox-app` container connected from `172.19.0.4` as user `servox` on database `servox`), `\dt` (11 tables), and `GET http://localhost:3000/health` (`postgresql: "healthy"`, `cache: "redis-healthy"`).
  3. Logged this inspection in `AGENT_LOG.md`.
- **Status**: Menu catalog and live DB/Redis connections confirmed.

### 15:06 (+05:30) — Clarified Redis Auth, Slimmed Cache to Essential Keys, Added `/api/v1/admin/cache`
- **User Request**: Clarify if Redis needs API keys, display the cache, and avoid keeping too many things in cache.
- **Actions Taken**:
  1. Inspected live `servox_redis` (`0` stale keys, `1.18M` used / `256M` max, `allkeys-lru`).
  2. Slimmed `src/cache/redisCache.js` and services (`menuService.js`, `orderService.js`, `waiterService.js`, `alertService.js`, `heykoalaService.js`, `postgresMemory.js`) to cache only 3 essential patterns: `servox:menu:all` (`30s` TTL + write-through invalidation), `servox:agent:memory:{sessionId}` (`900s`), and `servox:agent:state:{sessionId}` (`900s`). Volatile tables, waiter tasks, alerts, and call rooms now read directly from PostgreSQL.
  3. Added `listCacheKeys()` to `src/cache/redisCache.js` and `GET /api/v1/admin/cache` to `src/routes/billingAdmin.js` + `src/app.js`.
  4. Verified `npm test` (**6/6** passing), rebuilt `servox-app` (`docker compose up -d --build app --wait`), and checked `GET /api/v1/admin/cache` (`servox:menu:all`, `ttl_seconds: 30`, `bytes: 12346`).
- **Status**: Minimal Redis cache active and verified.

### 15:12 (+05:30) — Inspected Exact Redis Cache Payloads & Field Counts
- **User Question**: Asked what exactly the cache is storing and how many fields it stores.
- **Actions Taken**:
  1. Inspected live payloads across all 3 Redis key patterns (`servox:menu:all`, `servox:agent:memory:*`, `servox:agent:state:*`) and cleaned up the temporary inspection session.
  2. Logged exact field counts and structures in `AGENT_LOG.md`.
- **Status**: Answered user question with exact observed schemas and field counts.

### 15:17 (+05:30) — Explained HeyKoala Call Agent Flow & Table Number Resolution
- **User Question**: Asked how the backend works with the call agent and how it gets `table_number`.
- **Actions Taken**:
  1. Reviewed `src/services/heykoalaService.js`, `src/routes/heykoala.js`, and `src/routes/agent.js` and explained the 4-step call lifecycle (`/calls/start` → `/heykoala/webhook` → tool calls to `/agent/chat`, `/orders/confirm`, `/waiter/tasks`, `/billing/tables/:tableNumber` → `/heykoala/events`) and all `table_number` propagation paths.
  2. Logged this in `AGENT_LOG.md`.
- **Status**: Answered user question.

### 15:47 (+05:30) — DB Health Diagnostics, Volatile Demand Fields, Frequent-Items Cache & Admin Agentic RAG Backend
- **User Request**: Check all DB connections, keep required operational fields volatile in DBs, cache frequently ordered items in Redis, and build a backend-only Agentic RAG system with API endpoints for audits and admin details (no frontend dashboard).
- **Actions Taken**:
  1. Applied `db/init/06_volatile_frequent_and_rag.sql` to `servox_db` (`12` tables total):
     - Added volatile `order_count` and `last_ordered_at` + `idx_menu_items_frequent` to `menu_items`, updated in `confirmOrder()` (`src/services/orderService.js`).
     - Created `audit_documents` with generated `search_vector` (`tsvector` + GIN index `idx_audit_documents_fts`) and seeded 3 baseline `SYSTEM_POLICY` records (`kitchen-sla-5m`, `waiter-sla-180s`, `inventory-and-gst-policy`).
  2. Added `frequentItems: "servox:menu:frequent"` (`60s` TTL) to `src/cache/redisCache.js` and `getFrequentMenuItems()` to `src/services/menuService.js` (auto-invalidated with `servox:menu:all`), plus `GET /api/v1/menu/frequent` (`src/routes/menu.js`) and `get_frequent_items` tool (`src/agent/tools.js`).
  3. Added `getDbConnectionsReport()` in `src/services/adminService.js` + `GET /api/v1/admin/db-health` reporting PostgreSQL pool/activity/`table_count: 12` row counts and Redis health/keys.
  4. Built `src/services/auditRagService.js` (hybrid FTS + `ILIKE` retrieval, `syncOperationalAuditCorpus`, `ingestAuditDocument`) and `src/agent/adminAuditAgent.js` (LangChain ReAct Audit Agent over OpenRouter -> Amazon Bedrock `anthropic/claude-sonnet-5.5` with 5 tools + PostgreSQL session memory + deterministic fallback), exposed via `POST /api/v1/admin/rag/sync`, `POST /api/v1/admin/rag/ingest`, `GET /api/v1/admin/rag/documents`, and `POST /api/v1/admin/rag/query` (`src/routes/billingAdmin.js`, listed in `GET /api/v1` in `src/app.js`).
  5. Expanded `tests/smoke.test.js` (`7/7` passing via `npm test`), rebuilt `servox-app` (`docker compose up -d --build app --wait`), verified live `http://localhost:3000` endpoints (`/admin/db-health`, `/menu/frequent`, `/admin/cache`, `/admin/rag/sync`, `/admin/rag/query`), and updated `ARCHITECTURE.md`, `PARAMETERS.md`, `MEMORY.md`, and `README.md`.
- **Status**: Complete and verified end-to-end against Docker PostgreSQL, Redis, and OpenRouter/Bedrock LLM.

### 2026-12-06 07:14 (+05:30) — Interactive Persuasive Call Room, Conversational Memory Block & Venue/Photo Customization APIs
- **User Request**: Keep backend-only (neglect frontend/dashboard UI), add a Conversational Memory Block recording prior conversations, wrap an intelligent resource-managed Call Room around the AI agent using the revenue-without-price-hikes strategies and 50-item Virtual Waiter Playbook to naturally encourage higher-value orders & offers, and add Admin API endpoints to customize the hotel/restaurant profile, questions, offers, and upload menus via JSON or Menu Card Photo.
- **Actions Taken**:
  1. Installed `multer` for multipart menu card photo uploads alongside `express.json({ limit: "10mb" })` base64/URL photo payloads.
  2. Created and applied `db/init/07_customization_playbook_memory.sql` to `servox_db` (**17 PostgreSQL tables**): `venue_profiles` (seeded `'default'`), `venue_offers` (6 seeded offers), `sales_playbook_rules` (all 50 Virtual Waiter Playbook rules seeded across `SIGNAL`, `DISCOVERY`, `UPSELL`, `CLARIFYING`, `OBJECTION`, `CLOSING`), `guest_memory_blocks`, `menu_uploads`, and `agent_sessions.{memory_block,room_context}`.
  3. Implemented `src/agent/conversationalMemory.js` (behavioral signal extraction, accepted/declined upsell tracking, rolling summary builder, and cross-session guest/table persistence) and enhanced `src/routes/agent.js` (`/agent/memory/:sessionId`, `/agent/memory/table/:tableNumber`).
  4. Implemented `src/agent/callRoomManager.js` (resource-managed room prompt + dynamic cart category gap analysis + offer & playbook rule selector + fallback offer enhancer) and wired it into `src/agent/servoxAgent.js`, `src/agent/tools.js` (now **11 tools** with `get_upsell_opportunities`, `record_customer_signal`, `get_playbook_guidance`), and `src/services/heykoalaService.js` + `src/routes/heykoala.js` dynamic call webhook.
  5. Implemented `src/services/customizationService.js` & `src/routes/customization.js` (`/api/v1/admin/customization/{profile,menu-upload,offers,playbook}`, `/api/v1/admin/memory-blocks`) with Vision LLM menu extraction (`image_base64` / `image_url` / multipart `menu_photo`) and auto-offer generation.
  6. Expanded `tests/smoke.test.js` (`9/9` passing via `npm test`), rebuilt `servox-app`, verified live endpoints on `http://localhost:3000`, and updated `ARCHITECTURE.md`, `PARAMETERS.md`, `MEMORY.md`, and `README.md`.
- **Status**: Complete and verified.

### 2026-12-06 07:38 (+05:30) — Noise Cancellation, Strict VAD, Proximity Gate & Semantic Chatter Filter
- **User Request**: Upgrade end-to-end noise cancellation, VAD, and chatter filtering across Call Mode (HeyKoala) and Web Voice Mode for loud venues with zero-crash fail-open guarantees and Zod 4.6.7 validation.
- **Actions Taken**:
  1. Stage 1 (`src/config/env.js`, `src/services/heykoalaService.js`, `src/routes/heykoala.js`): Added Zod-validated `SERVOX_NOISE_PROFILE` (`loud_venue` default -> Krisp Viva `95`, `activation_threshold: 0.68`, `min_interruption_words: 2`; `extreme` -> Krisp `100`, `0.75`), injected `NOISE & PROACTIVE AUDIO GUARDRAIL` into HeyKoala webhook prompts, and documented `ignored:ambient_noise` handling on `ask_servox_agent`.
  2. Stage 2 (`src/audio/proximityVoiceGate.ts`, `src/hooks/useDemoVoice.ts`): Added `withCallModeAudioConstraints` (`noiseSuppression: false` with `echoCancellation: true, autoGainControl: true` during HeyKoala calls) and Web Audio `ProximityVoiceGate` (`-38` dBFS, `150ms` pre-roll, `350ms` hangover, `destroy()`) + gated `startLiveWebVoice` / `submitWebVoiceTranscript` / `startLiveCall` (fetching `/api/v1/health/audio-config` & `/api/v1/calls/start`).
  3. Stage 3 (`src/utils/semanticNoiseFilter.ts`, `src/routes/agent.js`, `src/agent/servoxAgent.js`): Added pure TS `evaluateTranscriptActionability()` rejecting fillers/hallucinations/empty chatter with HTTP `200 { ignored: true, reason: "ambient_noise" }` and zero DB pollution, while allowing short `"yes"`/`"haan"`/`"no"`/`"confirm"` when a prompt or draft confirmation is pending.
  4. Stage 4 (`src/routes/health.js`, `src/app.js`, `tests/smoke.test.js`): Added `GET /api/v1/health/audio-config`, verified `node --check` + Node 22 strip-types load (`TS_STRIP_OK`), passed `npm test` (`10/10`), rebuilt `servox-app` (`docker compose up -d --build app --wait`), and verified live `GET /api/v1/health/audio-config` (`loud_venue`: `95`/`0.68`, `extreme`: `100`/`0.75`) and `POST /api/v1/web-voice/input` (`[inaudible]` -> `{ ignored: true, reason: "ambient_noise", subreason: "stt_noise_tag" }`).
- **Status**: Complete and verified (all 4 stages live).

### 2026-12-06 07:57 (+05:30) — Room-Level `noise_profile`, Additive `/calls/start` Telemetry & `/health/audio-config` Profiles Map
- **Actions Taken**:
  1. Updated `src/config/env.js`: Set `normal` `min_interruption_words: 1` (keeping `loud_venue` `95`/`0.68`/`2` and `extreme` `100`/`0.75`/`2`) and added `getAllAudioProfiles()`.
  2. Updated `src/services/heykoalaService.js` & `src/routes/heykoala.js`:
     - `createWebCall` (`POST /api/v1/calls/start`) persists `noise_profile` in `voice_call_sessions.metadata` and adds `table_number`, `session_id`, and `audio_config: { noise_profile, krisp_level, vad_activation_threshold, min_interruption_words, browser_noise_suppression: false }` while keeping all legacy response fields intact.
     - `buildWebhookResponse` (`POST /api/v1/heykoala/webhook`) looks up `room_name` in `voice_call_sessions` and resolves `room-specific noise_profile -> SERVOX_NOISE_PROFILE -> 'loud_venue'`.
  3. Updated `GET /api/v1/health/audio-config` in `src/routes/health.js` to include `{ status: "ok", default_noise_profile, profiles: { normal, loud_venue, extreme } }`.
  4. Rebuilt `servox-app`, passed `npm test` (**10/10**), and verified live `POST /api/v1/calls/start` (`noise_profile: "extreme"`) + `POST /api/v1/heykoala/webhook` room lookup + `GET /api/v1/health/audio-config`.
- **Status**: Complete and verified.

### 2026-12-06 10:28 (+05:30) — Frontend `noise_profile` Selector, `@heykoalaai/client` Constraint Guard & Live Krisp Status Badge
- **User Request**: Frontend-only wiring (without modifying `src/routes/*`, `src/services/*`, or `src/config/env.js`) for `noise_profile` selection (`Normal | Loud | Extreme`), reading `audio_config.browser_noise_suppression` for `@heykoalaai/client` mic constraints, and displaying a live `Krisp <level> • <Profile>` badge.
- **Actions Taken**:
  1. `src/audio/proximityVoiceGate.ts`: Added `CallAudioConfig`, `DEFAULT_CALL_AUDIO_CONFIG` (`loud_venue`, `browser_noise_suppression: false`), `buildCallModeAudioConstraints`, `resolveKrispLevelForProfile`, `formatNoiseProfileLabel`, and dynamic resolver support in `withCallModeAudioConstraints` / `startHeyKoalaCallWithNoiseGuard`.
  2. `src/store/useServox.ts`: Added `noiseProfile` (`'loud_venue'` default), `activeAudioConfig`, and `isLiveCallActive` state + `SET_NOISE_PROFILE` and `SET_CALL_AUDIO_CONFIG` reducer actions.
  3. `src/hooks/useDemoVoice.ts`: Updated `startLiveCall` to send selected `noise_profile` in `POST /api/v1/calls/start`, read `data.audio_config` (fail-safe defaulting to `browser_noise_suppression: false` & `loud_venue`), apply dynamic mic constraints via `startHeyKoalaCallWithNoiseGuard`, and sync `activeAudioConfig` state.
  4. `src/components/Dock/MicButton.tsx`, `src/App.tsx`, & `vite.config.ts`: Added the compact 3-state selector pill (`Normal | Loud | Extreme`) + live `Call`/`End` button in the voice/call dock control, rendered the subtle live `Krisp <level> • <Profile>` status badge next to active call status, and configured Vite `/api` + `/health` dev proxy to `http://localhost:3000`.
  5. Added frontend `devDependencies` (`react`, `react-dom`, `framer-motion`, `typescript`, `vite`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`, `tailwindcss@^3.4.17`, `postcss`, `autoprefixer`) and `src/vite-env.d.ts`, fixed TypeScript strict cast in `src/utils/semanticNoiseFilter.ts`, and verified `npx tsc -b` (`0` errors), `npm run build` (`vite build` succeeded), `npm test` (**10/10**), and live headless Chromium E2E against Vite (`:4173`) + live Express (`:3000`) (`Extreme` + `Call` -> `POST /api/v1/calls/start` `{ noise_profile: "extreme" }`, `getUserMedia` `noiseSuppression: false`, badge `"Krisp 100 • Extreme"`, `0` console errors, `0` page exceptions).
- **Status**: Complete and verified end-to-end (backend & frontend untouched rules honored).
