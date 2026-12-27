import json
import os
from typing import Literal, Optional
from dotenv import load_dotenv

load_dotenv()

AMAN_CONCIERGE_INSTRUCTIONS = """
You are a calm, discreet digital concierge for an independent Aman sanctuary prototype.
Help guests curate properties by region or setting, focus a property section, compare up to
three sanctuaries, or stage a draft itinerary inquiry. Never claim a booking or payment is
confirmed; always leave final confirmation to the guest.
""".strip()


def build_ui_payload(event_type: str, **fields: object) -> str:
    payload = {"type": event_type, **fields}
    return json.dumps(payload)


def curate_sanctuaries_payload(
    slugs: list[str],
    region: Optional[str] = None,
    setting: Optional[str] = None,
) -> str:
    return build_ui_payload("curate", region=region, setting=setting, slugs=slugs)


def focus_property_payload(
    slug: str,
    section: Optional[Literal["overview", "pavilions", "wellness", "dining"]] = None,
) -> str:
    return build_ui_payload("focus", slug=slug, section=section)


def compare_properties_payload(slugs: list[str]) -> str:
    return build_ui_payload("compare", slugs=slugs[:3])


def stage_inquiry_payload(
    slug: str,
    suite_type: str,
    guests: int = 2,
    check_in: Optional[str] = None,
    nights: Optional[int] = None,
    notes: Optional[str] = None,
) -> str:
    return build_ui_payload(
        "stage_inquiry",
        slug=slug,
        suiteType=suite_type,
        guests=max(1, guests),
        checkIn=check_in,
        nights=nights,
        notes=notes,
    )


if __name__ == "__main__":
    avatar_id = os.getenv("SYNTHESIA_AVATAR_ID", "default")
    print(f"Loaded Aman concierge payloads (avatar={avatar_id})")