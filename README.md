# aman-concierge

> **Independent Concept Prototype:** Not affiliated with, endorsed by, or connected to Aman Group. Built as an open-source technical demonstration of a real-time interactive AI concierge interface.

## Architecture
- `web/` — Minimal Vite + TypeScript + Vitest frontend with a **local event simulator** (`main.ts`) validating typed `AmanUIEvent` payloads. Live LiveKit WebRTC integration is not yet wired.
- `agent/` — Python token server (`server.py`) and payload helper stubs (`agent.py`). LiveKit room orchestration and Synthesia avatar streaming are not yet implemented.

## Security Model
- LiveKit API secrets, Synthesia credentials, and LLM keys remain server-side; the `/token` endpoint mints short-lived LiveKit access tokens for clients.
- The avatar is restricted to **read, filter, compare, and stage-inquiry** actions; no autonomous booking or payment confirmation is exposed.