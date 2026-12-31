# Requies

![Tests](https://github.com/Nathani21/requies/actions/workflows/tests.yml/badge.svg)

A concept website for a fictional hotel group, with an AI concierge you talk to. The concierge can change the page while you speak: narrow down the hotels, focus on one, compare a few, or draft an inquiry.

*Requies* is Latin for "rest".

> **Fictional, for demonstration only.** Requies is not a real hotel group and nothing can be booked here. The project began as a prototype themed on real hotels, and some of that sample content is still in the code. It is being replaced with invented hotels.

## Status

Work in progress, not deployed.

- **Works now:** the page and its offline simulator, which sends the page the same kinds of event as the concierge
- **Written, but not yet tested with real API keys:** the live voice and avatar session

## How it works

| Folder | What it does |
|---|---|
| `web/` | Vite + TypeScript site. Joins a LiveKit room, shows the avatar and checks every event before the page reacts |
| `agent/agent.py` | LiveKit agent: OpenAI for language and speech, a Synthesia avatar for the face |
| `agent/events.py` | The hotel list and the rules for the events the agent may send |
| `agent/server.py` | Small token server, so the API keys never reach the browser |

The agent sends four kinds of event: `curate`, `focus`, `compare` and `stage_inquiry`. It has no tool for booking, pricing or payment.

## Known limits

- Every visitor joins the same LiveKit room
- The token server has no rate limit and accepts any room name

Both must be fixed before the project goes online.

## Run locally

You need Node 26 and Python 3.13. The commands are for PowerShell, and each block starts in the repo's root folder.

**Website and simulator (no API keys needed)**

```powershell
cd web
npm ci
npm run dev
```

**Live concierge (needs LiveKit, OpenAI and Synthesia keys)**

```powershell
Copy-Item .env.example agent/.env
cd agent
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Fill in `agent/.env`. Then, with the website still running, start each of these in its own terminal, from `agent/` with the virtual environment active:

```powershell
python server.py
```

```powershell
python agent.py dev
```

## Run the tests

Website (5 tests):

```powershell
cd web
npm test
```

Agent (7 tests), with the virtual environment active:

```powershell
python -m pytest
```

## License

[MIT](LICENSE)
