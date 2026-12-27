# aman-concierge

> **Independent Concept Prototype:** Not affiliated with, endorsed by, or connected to Aman Group. Built as an open-source technical demonstration of a real-time interactive AI concierge interface.

## Architecture
- `web/` — Minimal Vite + TypeScript + Vitest frontend driven by typed LiveKit data-channel events.
- `agent/` — Python token server (`server.py`) and LiveKit + Synthesia interactive avatar worker (`agent.py`).

## Security Model
- All LiveKit tokens, Synthesia credentials, and LLM keys remain server-side.
- The avatar is restricted to **read, filter, compare, and stage-inquiry** actions; no autonomous booking or payment confirmation is exposed.
"@ | Set-Content -Path README.md -Encoding utf8