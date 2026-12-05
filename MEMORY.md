# Agent Memory

Workspace: `/home/bhuvankumarhp/forex/servox`  
Purpose: Persistent memory of everything the user shares — goals, context, requirements, preferences, facts, and ongoing notes.

---

## Notes & Context
- **2026-12-05 12:33 (+05:30)**: User requested a personal agent activity log (`AGENT_LOG.md`) to record everything the agent does.
- **2026-12-05 12:35 (+05:30)**: User requested `MEMORY.md` and `PARAMETERS.md` files to continuously take notes on whatever the user tells the agent.
- **Repository Baseline**: Workspace initialized on branch `main` with `README.md` (empty) and `Readme.md` (`Servox Initilized`).
- **2026-12-05 12:36 (+05:30)**: User indicated they are about to provide initializations to work on.
- **2026-12-05 12:36 (+05:30)**: User provided initialization:
  - Setup command for Claude Code / OpenCode / Cline: `npx forgex-bedrock@latest` (requires Node.js 22.12 or newer; macOS, Linux, or Windows).
  - Inspected `forgex-bedrock@0.3.1` via npm: it installs OpenRouter's `ori` CLI into `~/.local/bin` and writes `~/.ori/config.json` after validating an OpenRouter team key (`FORGEX_OPENROUTER_KEY` / `--key` / interactive prompt).
  - Verified host has Node.js `v22.23.1`; `ori` is not yet installed and no OpenRouter key env var is set.
- **2026-12-05 12:40 (+05:30)**: User provided the **HeyKoala API Integration Guide** (6-page PDF) and asked to do all the initializations told there and save them.
  - Key architecture: Backend calls `POST https://worker.heykoala.ai/webCall` with `X-API-Key` + `webhook_url` + `krisp_viva` noise cancellation (`level: 75`) to get a room `token`; HeyKoala agent calls `webhook_url` for prompt, STT/LLM/TTS, tools, MCP URL, VAD config, and call event webhooks; browser frontend uses `@heykoalaai/client` (`HeyKoalaCall`) with the short-lived token.
  - Available options documented in guide:
    - STT: Sarvam (`saaras:v3`, `en-IN` / `unknown`) or Deepgram (`deepgram/nova-3`, `en`).
    - LLM: GPT-5.4 Mini (`openai/gpt-5.4-mini`, temp `0.4`) or Gemini Flash Lite (`gemini-3.1-flash-lite`, temp `0.4`).
    - TTS: Cartesia (`cartesia/sonic-3`) or Sarvam (`bulbul:v3`, `en-IN`, `shubh`).
  - Workspace initialized with `package.json`, `@heykoalaai/client@^0.2.0` installed, `.gitignore` added, and full schemas/defaults saved in `PARAMETERS.md`.
  - Pending user inputs to wire live calls: HeyKoala API key (`X-API-Key`), backend `webhook_url` / `call_event_webhook` URLs, `system_prompt`, chosen STT/LLM/TTS options, and any tools / `mcp_servers` URL.
- **2026-12-05 12:45 (+05:30)**: Created `.env` (already excluded by `.gitignore`) with fields for:
  - HeyKoala voice API key: `HEYKOALA_API_KEY`
  - AI model key (OpenRouter -> AWS Bedrock): `OPENROUTER_API_KEY` and `FORGEX_OPENROUTER_KEY` (for non-interactive `forgex-bedrock` setup).
- **2026-12-05 12:54 (+05:30)**: Initialized Docker & Docker Compose setup (`compose.yaml`, `Dockerfile`, `.dockerignore`).
  - Host Docker `29.10.1` and Docker Compose `v5.7.1` verified; `docker compose config -q` passed.
  - Service `app` (`servox-app`) uses `node:22-alpine`, installs production npm dependencies (`npm ci --omit=dev`), loads `.env` via `env_file`, maps `${PORT:-3000}:3000`, and runs `node index.js` (awaiting `index.js` / application entrypoint and any additional services such as DB/Redis if needed).
- **2026-12-05 13:09 (+05:30)**: Inspected `table_flow/`, saved architecture, extracted prebuilt assets (removing Ollama and Whisper), initialized PostgreSQL 16 database, and deleted `table_flow/`.
  - **Architecture Saved**: `ARCHITECTURE.md` documents the combined Servox architecture (portals + `@heykoalaai/client` + OpenRouter/Bedrock + PostgreSQL 16 + SSE KDS).
  - **Removed**: Ollama (`qwen2.5:1.5b`), Faster-Whisper (`model_cache`, `/api/v1/voice/transcribe`), test `.wav` files, pitch/demo `.mp4`/`.pdf` artifacts, and duplicate Vercel `api/` copies.
  - **Extracted**:
    - `public/` (`index.html`, `customer.html`, `table/index.html`, `kitchen.html`, `admin.html`, `static/menu.json`, `static/chime.mp3`, `static/js/lucide.js`, `static/js/tailwind.js`).
    - `src/orderParser.js` (`loadDefaultMenu`, `selectCandidateMenu`, `parseTranscript`).
  - **Database Initialized (`servox_db` running on port 5432)**:
    - `db/init/01_schema.sql` & `db/init/02_seed_menu.sql`: 7 tables (`menu_items`, `regional_aliases`, `restaurant_tables`, `orders`, `order_items`, `voice_call_sessions`, `voice_call_events`) seeded with 45 menu items, 175 regional aliases, and 30 tables.
  - **Cleanup**: Removed `table_flow/` directory completely.
- **2026-12-05 13:17 (+05:30)**: User stated they are not working on the frontend dashboard and requested removing it.
  - Moved `public/static/menu.json` → `data/menu.json` and updated `src/orderParser.js` accordingly.
  - Removed `public/` (`index.html`, `customer.html`, `table/index.html`, `kitchen.html`, `admin.html`, `static/chime.mp3`, `static/js/`).
  - Updated `ARCHITECTURE.md` and `PARAMETERS.md`.
- **2026-12-05 13:32 (+05:30)**: Formatted all REST/SSE API v1 endpoints and initialized the LangChain agentic architecture with PostgreSQL DB memory and Redis cache.
  - **Formatted APIs (`index.js`, `src/app.js`, `src/routes/*.js`)**: Express 5 + Zod validation under `/health`, `/api/v1`, `/api/v1/heykoala/*`, `/api/v1/menu/*`, `/api/v1/orders/*`, `/api/v1/tables`, `/api/v1/kitchen/stream`, `/api/v1/voice/parse`, and `/api/v1/agent/*`.
  - **LangChain Agent (`src/agent/`)**: `createReactAgent` (`@langchain/langgraph/prebuilt`) + `ChatOpenAI` (OpenRouter → AWS Bedrock) + 5 tools (`search_menu`, `get_table_context`, `save_draft_items`, `confirm_order`, `check_order_status`), with automatic fallback to `src/orderParser.js`.
  - **DB Memory & Redis Cache**: Added `db/init/03_agent_memory.sql` (`agent_sessions`, `agent_chat_messages`) applied to `servox_db` (9 tables total), and initialized `servox_redis` (`redis:7-alpine`, port `6379`) in `compose.yaml` + `src/cache/redisCache.js`.
- **2026-12-05 13:43 (+05:30)**: Implemented the user's hand-drawn architecture diagram end-to-end:
  - **Channels**: `User` → `Call` (`HeyKoala STT + TTS` via `/api/v1/calls/start`, `/api/v1/heykoala/web-call`, `/api/v1/heykoala/webhook?mode=call`) and `Web Voice Interface` (`HeyKoala STT` via `/api/v1/web-voice/session`, `/api/v1/heykoala/webhook?mode=web-voice`, `/api/v1/web-voice/input`).
  - **Core**: `Agent` (`src/agent/servoxAgent.js` + 7 LangChain tools) ↔ `Memory` (PostgreSQL `agent_sessions`, `agent_chat_messages`) & `Cache` (Redis `servox_redis`).
  - **Outputs**:
    - `Kitchen`: `/api/v1/kitchen/{stream,orders,orders/:orderId/status,menu/:itemId/86}` (marking `READY` auto-dispatches Waiter `SERVE_ORDER` task).
    - `Waiter`: `db/init/04_waiter_tasks.sql` (`waiter_tasks`, 10th PostgreSQL table) + `/api/v1/waiter/{stream,tasks,call,tasks/:taskId/status,tables}`.
    - `Bill / Admin`: `/api/v1/billing/tables/:tableNumber{,/settle}`, `/api/v1/admin/{overview,calls}`, plus `/api/v1/{menu,orders,tables}`.
- **2026-12-05 14:37 (+05:30)**: Added volatile DB tracking columns and activated the full Operational Alerts Engine:
  - Added `db/init/05_volatile_and_alerts.sql` (applied to `servox_db`, now **11 tables**) with `operational_alerts` plus volatile columns on `menu_items` (`low_stock_threshold`, `prep_time_minutes`, `updated_at`), `restaurant_tables` (`occupied_since`, `last_activity_at`, `has_active_alert`), `orders` (`confirmed_at`, `preparing_at`, `ready_at`, `served_at`, `sla_minutes`, `delay_alerted`), and `waiter_tasks` (`acknowledged_at`, `completed_at`, `sla_seconds`, `escalated`).
  - Shortened volatile Redis TTLs (15–30s) with immediate write-through invalidation on every DB mutation.
  - Activated `src/services/alertService.js` + `src/services/alertMonitor.js` (`poll=15000ms`, `kitchenSLA=5m`, `waiterSLA=180s`) and `/api/v1/alerts/{stream,,evaluate,:alertId/acknowledge,:alertId/resolve}` covering `KITCHEN_DELAY`, `WAITER_ALERT`, `WAITER_SLA_BREACH`, `MENU_OUT_OF_STOCK`, `MENU_LOW_STOCK`, `ORDER_READY_ALERT`, and `BILL_REQUEST_ALERT`.
- **2026-12-05 14:48 (+05:30)**: Audited `AGENT_LOG.md`, `MEMORY.md`, and `PARAMETERS.md` and completed remaining items:
  - Ran `npx -y forgex-bedrock@latest --yes` using `.env`'s `FORGEX_OPENROUTER_KEY`: installed `ori 0.17.5` to `~/.local/bin/ori`, verified OpenRouter → Amazon Bedrock access (`anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`), and wrote `~/.ori/config.json`.
  - Updated `OPENROUTER_MODEL` default in `src/config/env.js` to `anthropic/claude-sonnet-5.5` (matching the Bedrock guardrail) and verified live `POST /api/v1/agent/chat` returned `engine: "langchain-openrouter"`.
  - Added volatile table occupancy & error alert handling to `src/services/heykoalaService.js` (`occupied_since`, `last_activity_at`, `active_call_room` cleanup on `room_finished`, `VOICE_CALL_ALERT` on errors).
  - Created `tests/smoke.test.js` (`npm test`, 5/5 passing) and populated `README.md`.
- **2026-12-05 14:56 (+05:30)**: Verified live Servox LangChain LLM (`anthropic/claude-sonnet-5.5` via OpenRouter → Amazon Bedrock) across a 2-turn tool-calling conversation (`engine: "langchain-openrouter"`, `memory_turns: 4`) and expanded [tests/smoke.test.js](file:///home/bhuvankumarhp/forex/servox/tests/smoke.test.js) (`npm test` passing **6/6**).
- **2026-12-05 15:06 (+05:30)**: Clarified Redis requires no external API keys (local Docker `servox_redis:6379`), slimmed Redis cache down to 3 essential patterns (`servox:menu:all` 30s, `servox:agent:memory:{sessionId}` 15m, `servox:agent:state:{sessionId}` 15m) so volatile tables/tasks/alerts read directly from PostgreSQL, and added `GET /api/v1/admin/cache` for live cache inspection.
- **2026-12-05 15:47 (+05:30)**: Added DB health diagnostics, volatile demand counters (`order_count`, `last_ordered_at`), frequent-items Redis caching (`servox:menu:frequent`), and backend-only Agentic RAG (`audit_documents` 12th PostgreSQL table with `tsvector` GIN FTS + `src/services/auditRagService.js` + `src/agent/adminAuditAgent.js`):
  - `GET /api/v1/admin/db-health` checks PostgreSQL connection, latency, `pg_stat_activity`, pool stats, exact row counts across all 12 tables, Redis connectivity/keys, and documents volatile DB vs Redis cache policies.
  - `GET /api/v1/menu/frequent` serves top frequently ordered items from `servox:menu:frequent` (60s TTL, invalidated automatically on order confirm and menu mutations) alongside `get_frequent_items` LangChain tool.
  - `/api/v1/admin/rag/{sync,ingest,documents,query}` exposes full-text RAG corpus synchronization, custom audit ingestion, and the `anthropic/claude-sonnet-5.5` LangChain ReAct Audit Agent.
