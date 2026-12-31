from __future__ import annotations

import json
import logging
import os
from typing import Any

from dotenv import load_dotenv
from livekit import agents, rtc
from livekit.agents import Agent, AgentServer, AgentSession, RunContext, function_tool
from livekit.plugins import openai, synthesia

from events import AMAN_PROPERTIES, UI_TOPIC, build_ui_event

load_dotenv()

logger = logging.getLogger("aman-concierge-agent")


async def publish_ui_event(room: rtc.Room, event: dict[str, Any]) -> None:
    encoded = json.dumps(event, separators=(",", ":")).encode("utf-8")
    await room.local_participant.publish_data(
        encoded,
        reliable=True,
        topic=UI_TOPIC,
    )


def _parse_avatar_ids() -> list[str]:
    raw = os.getenv("SYNTHESIA_AVATAR_IDS", "")
    ids = [part.strip() for part in raw.split(",") if part.strip()]
    if not ids:
        fallback = os.getenv("SYNTHESIA_AVATAR_ID", "").strip()
        if fallback:
            ids = [fallback]
    if not ids:
        raise RuntimeError(
            "Set SYNTHESIA_AVATAR_IDS (comma-separated, 1-5 IDs) or SYNTHESIA_AVATAR_ID."
        )
    if len(ids) > 5:
        raise ValueError("Synthesia AvatarConfig accepts at most 5 avatar IDs.")
    return ids


class AmanConciergeAgent(Agent):
    """Read-only luxury sanctuary concierge; never executes bookings or payments."""

    def __init__(self, room: rtc.Room) -> None:
        catalog_summary = "\n".join(
            f"- {slug}: {meta['name']} ({meta['region']}, {meta['setting']}) — {meta['tagline']}"
            for slug, meta in AMAN_PROPERTIES.items()
        )
        super().__init__(
            instructions=(
                "You are an independent concept prototype concierge for Aman sanctuaries. "
                "Speak with calm, unhurried editorial poise. Never claim official affiliation "
                "with Aman Resorts, and never promise confirmed reservations, pricing, or "
                "payment processing. Use your tools to curate, focus, compare, or stage an "
                "inquiry draft for human review.\n\n"
                f"Available sanctuaries:\n{catalog_summary}"
            )
        )
        self._room = room

    @function_tool
    async def curate_sanctuaries(
        self,
        context: RunContext,
        slugs: list[str],
        region: str | None = None,
    ) -> str:
        """Filter the gallery to a curated subset of Aman sanctuary slugs."""
        event = build_ui_event("curate", slugs=slugs, region=region)
        await publish_ui_event(self._room, event)
        names = [AMAN_PROPERTIES[s]["name"] for s in event["slugs"]]
        return f"Updated gallery to show: {', '.join(names)}."

    @function_tool
    async def focus_sanctuary(
        self,
        context: RunContext,
        slug: str,
        section: str = "overview",
    ) -> str:
        """Highlight a specific sanctuary and section in the UI."""
        event = build_ui_event("focus", slug=slug, section=section)
        await publish_ui_event(self._room, event)
        return f"Focused {AMAN_PROPERTIES[slug]['name']} ({event['section']})."

    @function_tool
    async def compare_sanctuaries(
        self,
        context: RunContext,
        slugs: list[str],
    ) -> str:
        """Open a side-by-side comparison strip for two or more sanctuaries."""
        event = build_ui_event("compare", slugs=slugs)
        await publish_ui_event(self._room, event)
        names = [AMAN_PROPERTIES[s]["name"] for s in event["slugs"]]
        return f"Comparing: {', '.join(names)}."

    @function_tool
    async def stage_inquiry_draft(
        self,
        context: RunContext,
        slug: str,
        suite_type: str,
        guests: int = 2,
        nights: int | None = None,
        check_in: str | None = None,
        notes: str | None = None,
    ) -> str:
        """Stage a non-binding inquiry draft for human approval; does not book or charge."""
        event = build_ui_event(
            "stage_inquiry",
            slug=slug,
            suiteType=suite_type,
            guests=guests,
            nights=nights,
            checkIn=check_in,
            notes=notes,
        )
        await publish_ui_event(self._room, event)
        return (
            f"Staged inquiry draft for {AMAN_PROPERTIES[slug]['name']} "
            f"({event['suiteType']}, {event['guests']} guests). Awaiting guest review."
        )


server = AgentServer()


@server.rtc_session()
async def entrypoint(ctx: agents.JobContext) -> None:
    await ctx.connect()

    session = AgentSession(
        llm=openai.LLM(model=os.getenv("OPENAI_LLM_MODEL", "gpt-4o-mini")),
        stt=openai.STT(model=os.getenv("OPENAI_STT_MODEL", "gpt-4o-mini-transcribe")),
        tts=openai.TTS(model=os.getenv("OPENAI_TTS_MODEL", "gpt-4o-mini-tts"), voice="alloy"),
    )

    avatar_ids = _parse_avatar_ids()
    avatar = synthesia.AvatarSession(
        avatar_config=synthesia.AvatarConfig(avatar_ids=avatar_ids),
        api_key=os.getenv("SYNTHESIA_API_KEY"),
        avatar_participant_identity=os.getenv(
            "SYNTHESIA_PARTICIPANT_IDENTITY", "aman-synthesia-avatar"
        ),
        avatar_participant_name=os.getenv(
            "SYNTHESIA_PARTICIPANT_NAME", "Aman Concierge"
        ),
    )

    # Start Synthesia before AgentSession.start() so audio routes cleanly to the avatar.
    await avatar.start(session, room=ctx.room)
    await session.start(room=ctx.room, agent=AmanConciergeAgent(ctx.room))
    await session.generate_reply(
        instructions=(
            "Welcome the guest warmly to this independent concept prototype of the "
            "Aman Sanctuary Concierge, and ask what setting or region they are drawn to."
        )
    )


if __name__ == "__main__":
    agents.cli.run_app(server)