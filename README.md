# Servox — Autonomous Voice AI Restaurant Backend

Backend API, LangChain agentic orchestration, PostgreSQL 16 database, Redis cache, and real-time operational alert engine for **Servox**.

## Architecture

- **Input Channels**:
  - **Voice Call** (`HeyKoala STT + TTS`): `POST /api/v1/calls/start`, `POST /api/v1/heykoala/web-call`, `POST /api/v1/heykoala/webhook?mode=call`, `POST /api/v1/heykoala/events`
  - **Web Voice Interface** (`HeyKoala STT`): `POST /api/v1/web-voice/session`, `POST /api/v1/heykoala/webhook?mode=web-voice`, `POST /api/v1/web-voice/input`, `POST /api/v1/voice/parse`
- **LangChain Agent Core**:
  - ReAct Agent (`src/agent/servoxAgent.js`) wrapped inside the persuasive **Call Room** (`src/agent/callRoomManager.js`) and **Conversational Memory Block** (`src/agent/conversationalMemory.js`) using OpenRouter → AWS Bedrock (`anthropic/claude-sonnet-5.5`) with 11 tools (`src/agent/tools.js`) and deterministic fallback (`src/orderParser.js`).
  - **Admin Customization & Photo Menu Import** (`src/services/customizationService.js`, `src/routes/customization.js`): Upload venue menus via JSON or menu card photo (`/api/v1/admin/customization/menu-upload`), manage venue profile & custom questions, dynamic promo offers, and the 50-item Virtual Waiter Playbook.
  - **Admin Audit Agentic RAG** (`src/agent/adminAuditAgent.js`, `src/services/auditRagService.js`): PostgreSQL `tsvector` + GIN FTS over `audit_documents` synced from operational alerts, orders, waiter tasks, voice call sessions, and menu inventory.
  - **DB Memory** (`src/agent/postgresMemory.js`, `src/agent/conversationalMemory.js`): `agent_sessions`, `agent_chat_messages`, and cross-session `guest_memory_blocks` in PostgreSQL 16 (17 tables total).
  - **Redis Cache** (`src/cache/redisCache.js`): Compact 4-pattern cache (`servox:menu:all` 30s, `servox:menu:frequent` 60s for top ordered dishes, `servox:agent:memory:{sessionId}` 15m, `servox:agent:state:{sessionId}` 15m). Volatile operational entities read directly from PostgreSQL.
- **Downstream Operations & Alerts**:
  - **Kitchen**: `/api/v1/kitchen/{stream,orders,orders/:orderId/status,menu/:itemId/86}`
  - **Waiter**: `/api/v1/waiter/{stream,tasks,call,tasks/:taskId/status,tables}`
  - **Alerts**: `/api/v1/alerts/{stream,,evaluate,:alertId/acknowledge,:alertId/resolve}` (auto-detects >5m kitchen delays, waiter SLA breaches, low-stock / 86 items, and ready orders)
  - **Bill / Admin, Customization & RAG**: `/api/v1/billing/tables/:tableNumber{,/settle}`, `/api/v1/admin/{overview,calls,cache,db-health,memory-blocks}`, `/api/v1/admin/customization/{profile,menu-upload,offers,playbook}`, `/api/v1/admin/rag/{sync,ingest,documents,query}`, `/api/v1/menu/frequent`, `/api/v1/menu/*`, `/api/v1/orders/*`, `/api/v1/tables`

## Quickstart

```bash
# Start PostgreSQL 16, Redis 7, and Servox API
docker compose up -d --build --wait

# Health & API Directory
curl http://localhost:3000/health
curl http://localhost:3000/api/v1

# Run smoke tests
npm test
```

See [ARCHITECTURE.md](ARCHITECTURE.md) and [PARAMETERS.md](PARAMETERS.md) for full schemas and configuration details.
