# Project Parameters

Workspace: `/home/bhuvankumarhp/forex/servox`  
Purpose: Structured record of all parameters, configurations, thresholds, constraints, rules, and specifications provided by the user.

---

## Parameters Table

| Category | Parameter | Value | Notes | Added |
| :--- | :--- | :--- | :--- | :--- |
| Tooling / Setup | Setup Command | `npx forgex-bedrock@latest` | Sets up Claude Code / OpenCode / Cline via OpenRouter's `ori` CLI | 2026-12-05 |
| Tooling / Setup | Supported Tools | Claude Code, OpenCode, Cline (via `ori`) | Invoked as `ori claude`, `ori opencode`, `ori cline` | 2026-12-05 |
| Runtime | Minimum Node.js Version | `>= 22.12` | Host verified at `v22.23.1` | 2026-12-05 |
| Tooling / Setup | Package Version Observed | `forgex-bedrock@0.3.1` | Configures `~/.ori/config.json` and installs `ori` into `~/.local/bin` | 2026-12-05 |
| Credentials | OpenRouter Team Key | _Configured in `.env` & `~/.ori/config.json`_ | Verified via `forgex-bedrock --yes` (`limit $50.00`, OpenRouter -> Amazon Bedrock) | 2026-12-05 |
| HeyKoala / API | Web Call Endpoint | `POST https://worker.heykoala.ai/webCall` | Returns `token`, `room_name`, `agent_name`, `participant_identity`, `participant_name` | 2026-12-05 |
| HeyKoala / Auth | API Key Header | `X-API-Key: <your-api-key>` | Server-side only; never expose in browser code | 2026-12-05 |
| HeyKoala / Audio | Noise Profile & Krisp Viva | `SERVOX_NOISE_PROFILE=loud_venue` (default: level `95`, `extreme`: `100`, `normal`: `75`) | `"krisp_viva"`, `activation_threshold`: `0.68`/`0.75`/`0.5`, `min_interruption_words: 2`, browser `noiseSuppression: false` in Call Mode | 2026-12-06 |
| Web Voice / Audio | Proximity Gate & Chatter Filter | `-38` dBFS (`150ms` pre-roll, `350ms` hangover) + `semanticNoiseFilter.ts` | Client RMS gate (`src/audio/proximityVoiceGate.ts`) + fail-open backend chatter guard + `GET /api/v1/health/audio-config` | 2026-12-06 |
| HeyKoala / Agent | `model_type` | `"standard"` | Fixed value in `webhook_url` response | 2026-12-05 |
| HeyKoala / STT | Option 1: Sarvam | `provider: "sarvam"`, `model: "saaras:v3"` | `language`: `"en-IN"` or `"unknown"` (multi-language detection) | 2026-12-05 |
| HeyKoala / STT | Option 2: Deepgram | `provider: "inference"`, `model: "deepgram/nova-3"` | `language`: `"en"` | 2026-12-05 |
| HeyKoala / LLM | Option 1: GPT-5.4 Mini | `provider: "inference"`, `model: "openai/gpt-5.4-mini"` | `temperature: 0.4` | 2026-12-05 |
| HeyKoala / LLM | Option 2: Gemini Flash Lite | `provider: "inference"`, `model: "gemini-3.1-flash-lite"` | `temperature: 0.4` | 2026-12-05 |
| HeyKoala / TTS | Option 1: Cartesia | `provider: "inference"`, `model: "cartesia/sonic-3"` | `voice: "95d51f79-c397-46f9-b49a-23763d3eaa2d"`, `language: "en"` | 2026-12-05 |
| HeyKoala / TTS | Option 2: Sarvam | `provider: "sarvam"`, `model: "bulbul:v3"` | `target_language_code: "en-IN"`, `speaker: "shubh"` | 2026-12-05 |
| HeyKoala / SDK | Client Package | `@heykoalaai/client` (`^0.2.0` installed) | Browser SDK (`HeyKoalaCall`), `npm install @heykoalaai/client` | 2026-12-05 |
| Env / Secrets | `.env` -> `HEYKOALA_API_KEY` | _Configured in `.env`_ | HeyKoala voice API key (`X-API-Key` header, server-side only; gitignored) | 2026-12-05 |
| Env / Secrets | `.env` -> `OPENROUTER_API_KEY` / `FORGEX_OPENROUTER_KEY` | _Configured in `.env`_ | AI model key (OpenRouter -> AWS Bedrock; gitignored) | 2026-12-05 |
| Docker | Runtime / Compose | Docker `29.10.1`, Compose `v5.7.1` | Host versions verified | 2026-12-05 |
| Docker | Base Image | `node:22-alpine` | Defined in `Dockerfile` (satisfies Node.js 22.12+ requirement) | 2026-12-05 |
| Docker | Service & Port | `app` (`servox-app`), `${PORT:-3000}:3000` | Defined in `compose.yaml`, loads `.env` via `env_file`, depends on healthy `db` & `redis` | 2026-12-05 |
| Database | PostgreSQL Service | `db` (`servox_db`), `postgres:16-alpine` | Port `${POSTGRES_PORT:-5432}:5432`, volume `pgdata`, init scripts `./db/init` | 2026-12-05 |
| Database | Default DB Credentials | user `servox`, db `servox`, pass `servox_local_pass` | Override via `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL` | 2026-12-05 |
| Database | Initialized Tables | 17 tables (`menu_items`, `regional_aliases`, `restaurant_tables`, `orders`, `order_items`, `voice_call_sessions`, `voice_call_events`, `agent_sessions`, `agent_chat_messages`, `waiter_tasks`, `operational_alerts`, `audit_documents`, `venue_profiles`, `venue_offers`, `sales_playbook_rules`, `guest_memory_blocks`, `menu_uploads`) | Seeded with 45 menu items, 175 regional aliases, 30 tables (`1..30`), 3 RAG policies, 6 venue offers, 50 playbook rules | 2026-12-06 |
| Cache | Redis Service | `redis` (`servox_redis`), `redis:7-alpine` | Port `6379`, no API key needed; caches 4 key patterns (`menuAll` 30s, `frequentItems` 60s, `agentMemory` 15m, `agentState` 15m) | 2026-12-05 |
| Alerts | SLA & Monitor | Kitchen `>5m`, Waiter `>180s`, Low Stock `<=5`, Poll `15s` | `ALERT_MONITOR_ENABLED`, `KITCHEN_DELAY_MINUTES`, `WAITER_DELAY_SECONDS`, `ALERT_POLL_INTERVAL_MS` | 2026-12-05 |
| Agent | Call Room & Order Agent | `createReactAgent` + `ChatOpenAI` (`anthropic/claude-sonnet-5.5`) wrapped by `callRoomManager` & `conversationalMemory` | 11 tools (incl. `get_upsell_opportunities`, `record_customer_signal`, `get_playbook_guidance`), cross-session memory block | 2026-12-06 |
| Agent / RAG | Admin Audit RAG Agent | PostgreSQL FTS (`tsvector` + GIN) + `createReactAgent` (5 tools) | `src/services/auditRagService.js` + `src/agent/adminAuditAgent.js`; endpoints `/api/v1/admin/rag/{sync,ingest,documents,query}` | 2026-12-05 |
| Customization | Venue & Menu Upload | JSON + Vision Photo Menu Import (`multer` + OpenRouter Vision) | `/api/v1/admin/customization/{profile,menu-upload,offers,playbook}` + `/api/v1/admin/memory-blocks` | 2026-12-06 |
| Flow | Channels & Outputs | Call (STT+TTS) & Web Voice (STT) → Call Room → Kitchen / Waiter / Bill & Admin | `/calls/start`, `/web-voice/*`, `/agent/memory/*`, `/kitchen/*`, `/waiter/*`, `/alerts/*`, `/billing/*`, `/admin/*` | 2026-12-06 |
| Extracted | Prebuilt Data & Parser | `data/menu.json` + `src/orderParser.js` | Extracted from `table_flow`; Ollama, Whisper, and `public/` frontend dashboards removed | 2026-12-05 |

---

## Detailed Parameter Notes
### `forgex-bedrock` Initialization (Completed 2026-12-05 14:46 +05:30)
- **Command**: `npx forgex-bedrock@latest --yes`
- **Target Clients**: Claude Code, OpenCode, Cline (and other `ori` tools).
- **Host Check**:
  - `node -v`: `v22.23.1` (meets `22.12+` requirement).
  - `ori`: `0.17.5` installed at `/home/bhuvankumarhp/.local/bin/ori`.
  - `~/.ori/config.json`: Written and verified against OpenRouter → Amazon Bedrock (`anthropic/claude-opus-5.5`, `anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`).
  - `.env`: `HEYKOALA_API_KEY`, `OPENROUTER_API_KEY`, and `FORGEX_OPENROUTER_KEY` are configured.

### HeyKoala API Integration Guide (2026-12-05 12:40 +05:30)

#### 1. Web Call API
- **Method & URL**: `POST https://worker.heykoala.ai/webCall`
- **Headers**:
  - `accept: */*`
  - `X-API-Key: <your-api-key>`
  - `Content-Type: application/json`
- **Request Body**:
  - `participant_name` (string): user name
  - `participant_identity` (string): unique identity for the user
  - `webhook_url` (string): called by the agent to fetch STT, LLM, TTS, prompt, tools, etc.
  - `metadata` (object): data sent to the agent; returned as-is when the webhook is called
  - `noise_cancellation`: `true` (use as shown)
  - `noise_cancellation_provider`: `"krisp_viva"` (use as shown)
  - `noise_cancellation_level`: `75` (use as shown)
- **Response**: `{ token, room_name, agent_name, participant_identity, participant_name }`

#### 2. Webhook Response (`webhook_url`)
```json
{
  "system_prompt": "agent prompt",
  "model_type": "standard",
  "first_message": "",
  "uninterruptible_greeting": false,
  "stt_config": {},
  "llm_config": {},
  "tts_config": {},
  "tools": [],
  "mcp_servers": "",
  "vad_config": {},
  "call_event_webhook": {}
}
```
- `model_type`: `"standard"` (fixed)
- `first_message`, `uninterruptible_greeting`, `tools`, `mcp_servers`, `call_event_webhook`: optional

#### 3. STT Config Options
- **Option 1 (Sarvam)**:
  ```json
  { "provider": "sarvam", "config": { "model": "saaras:v3", "language": "en-IN" } }
  ```
  (`language`: `"en-IN"` or `"unknown"` to detect more than one language)
- **Option 2 (Deepgram)**:
  ```json
  { "provider": "inference", "config": { "model": "deepgram/nova-3", "language": "en" } }
  ```

#### 4. LLM Config Options
- **Option 1 (GPT-5.4 Mini)**:
  ```json
  { "provider": "inference", "config": { "model": "openai/gpt-5.4-mini", "temperature": 0.4 } }
  ```
- **Option 2 (Gemini Flash Lite)**:
  ```json
  { "provider": "inference", "config": { "model": "gemini-3.1-flash-lite", "temperature": 0.4 } }
  ```

#### 5. TTS Config Options
- **Option 1 (Cartesia)**:
  ```json
  { "provider": "inference", "config": { "model": "cartesia/sonic-3", "voice": "95d51f79-c397-46f9-b49a-23763d3eaa2d", "language": "en" } }
  ```
- **Option 2 (Sarvam)**:
  ```json
  { "provider": "sarvam", "config": { "model": "bulbul:v3", "target_language_code": "en-IN", "speaker": "shubh" } }
  ```

#### 6. Tools Schema
- **Tool Fields**:
  - `name` (required: yes) — function name LLM sees
  - `description` (required: yes) — tells LLM when to call the tool
  - `method` (required: yes) — `GET`, `POST`, `PUT`, `PATCH`, `DELETE`
  - `url` (required: yes) — may contain `{placeholders}` filled from matching parameter names
  - `headers` (required: no) — static headers sent on every request
  - `parameters` (required: no) — list of arguments LLM fills in
- **Parameter Fields**:
  - `name`: argument name
  - `type`: `string`, `number`, `integer`, `boolean`, `array`, `object`
  - `description`: tells LLM what to fill in
  - `required`: `true` / `false` (default `false`)
  - `enum`: optional list of allowed values
  - `location`: `query`, `body`, `header`, or `path` (default `body`)

#### 7. VAD Config (Default)
```json
{
  "min_silence_duration": 0.55,
  "activation_threshold": 0.5,
  "min_speech_duration": 0.05,
  "prefix_padding_duration": 0.5,
  "min_endpointing_delay": 0.3,
  "max_endpointing_delay": 1.5,
  "min_interruption_duration": 0.5,
  "min_interruption_words": 0,
  "resume_false_interruption": true,
  "false_interruption_timeout": 0.9
}
```
- Notes from guide:
  - Raise `activation_threshold` to `0.6–0.7` if the agent's own voice echoes back and triggers VAD.
  - Keep `min_interruption_words` at `0` (higher adds STT delay and ignores one-word interrupts like `"stop"`).

#### 8. Call Events (`call_event_webhook`)
```json
{
  "webhook_url": "https://example.com",
  "call_events": ["room_started", "room_finished", "participant_joined", "participant_left"]
}
```
- `webhook_url` must be a `POST` endpoint.

#### 9. Client SDK (`@heykoalaai/client`)
- Installed in workspace via `package.json` (`@heykoalaai/client@^0.2.0`).
- Entry class: `HeyKoalaCall` (`import { HeyKoalaCall } from '@heykoalaai/client'`).
- Events: `status` (`connecting` → `listening` / `thinking` / `speaking` → `ended`), `transcript` (`{ id, speaker, text, final }`), `muted`, `error` (`{ code, message }`), `ended`.
- Methods: `start({ token })` / `start({ getToken })`, `toggleMute()`, `setMuted(bool)`, `end()`.

