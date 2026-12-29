from __future__ import annotations

import os
import uuid
from aiohttp import web
from dotenv import load_dotenv
from livekit import api

load_dotenv()

DEFAULT_ROOM = os.getenv("LIVEKIT_ROOM_NAME", "aman-concierge-demo")


def _require_livekit_credentials() -> tuple[str, str, str]:
    url = os.getenv("LIVEKIT_URL", "").strip()
    api_key = os.getenv("LIVEKIT_API_KEY", "").strip()
    api_secret = os.getenv("LIVEKIT_API_SECRET", "").strip()
    if not url or not api_key or not api_secret:
        raise RuntimeError(
            "LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET must all be set."
        )
    return url, api_key, api_secret


async def health_handler(_request: web.Request) -> web.Response:
    return web.json_response({"status": "ok", "service": "aman-concierge-token-server"})


async def token_handler(request: web.Request) -> web.Response:
    try:
        url, api_key, api_secret = _require_livekit_credentials()
    except RuntimeError as exc:
        return web.json_response({"error": str(exc)}, status=500)

    try:
        body = await request.json() if request.can_read_body else {}
    except Exception:
        return web.json_response({"error": "Invalid JSON body"}, status=400)

    if not isinstance(body, dict):
        return web.json_response({"error": "Expected JSON object"}, status=400)

    room_name = str(body.get("room") or DEFAULT_ROOM).strip()[:128] or DEFAULT_ROOM
    raw_identity = str(body.get("identity") or "").strip()
    identity = raw_identity[:128] if raw_identity else f"guest-{uuid.uuid4().hex[:8]}"

    grant = api.VideoGrants(
        room_join=True,
        room=room_name,
        can_publish=True,
        can_subscribe=True,
        can_publish_data=True,
    )
    token = (
        api.AccessToken(api_key, api_secret)
        .with_identity(identity)
        .with_name(identity)
        .with_grants(grant)
        .to_jwt()
    )

    return web.json_response(
        {
            "url": url,
            "room": room_name,
            "token": token,
        }
    )


def create_app() -> web.Application:
    app = web.Application()
    app.router.add_get("/health", health_handler)
    app.router.add_post("/token", token_handler)
    return app


if __name__ == "__main__":
    host = os.getenv("TOKEN_SERVER_HOST", "127.0.0.1")
    port = int(os.getenv("TOKEN_SERVER_PORT", "8080"))
    web.run_app(create_app(), host=host, port=port)