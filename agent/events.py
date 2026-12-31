from __future__ import annotations

from typing import Any

UI_TOPIC = "aman.ui"

AMAN_PROPERTIES: dict[str, dict[str, Any]] = {
    "aman-tokyo": {
        "name": "Aman Tokyo",
        "region": "Asia",
        "setting": "Urban Sanctuary",
        "location": "Otemachi, Tokyo, Japan",
        "best_season": "March–May, October–November",
        "suites": ["Deluxe Room", "Aman Suite", "Corner Suite"],
        "tagline": "Sky-high ryokan minimalism overlooking Imperial Palace gardens.",
    },
    "aman-kyoto": {
        "name": "Aman Kyoto",
        "region": "Asia",
        "setting": "Forest Sanctuary",
        "location": "Kyoto, Japan",
        "best_season": "April, November",
        "suites": ["Hotaru Pavilion", "Mori Pavilion", "Sumire Pavilion"],
        "tagline": "Secluded pavilions in a moss garden beneath Mount Hidari Daimonji.",
    },
    "amangiri": {
        "name": "Amangiri",
        "region": "Americas",
        "setting": "Desert Sanctuary",
        "location": "Canyon Point, Utah, USA",
        "best_season": "April–May, September–October",
        "suites": ["Mesa Suite", "Desert Pool Suite", "Girija Pavilion"],
        "tagline": "Sculpted concrete and sandstone framed by slot canyons and mesas.",
    },
    "amanpuri": {
        "name": "Amanpuri",
        "region": "Asia",
        "setting": "Coastal Sanctuary",
        "location": "Phuket, Thailand",
        "best_season": "December–March",
        "suites": ["Pavilion", "Ocean Pavilion", "Villa Residence"],
        "tagline": "The original Aman pavilion sanctuary set amid coconut palms.",
    },
    "aman-venice": {
        "name": "Aman Venice",
        "region": "Europe",
        "setting": "Palazzo Sanctuary",
        "location": "Grand Canal, Venice, Italy",
        "best_season": "May–June, September–October",
        "suites": ["Palazzo Bedroom", "Grand Canal Suite", "Alcove Tiepolo Suite"],
        "tagline": "Sixteenth-century Rococo frescoes and private canal gardens.",
    },
    "amanzoe": {
        "name": "Amanzoe",
        "region": "Europe",
        "setting": "Hilltop Sanctuary",
        "location": "Porto Heli, Peloponnese, Greece",
        "best_season": "May–June, September–October",
        "suites": ["Pavilion", "Pool Pavilion", "Deluxe Pool Villa"],
        "tagline": "Classical colonnades overlooking olive groves and the Aegean Sea.",
    },
}

ALLOWED_SLUGS = tuple(AMAN_PROPERTIES.keys())
ALLOWED_SECTIONS = ("overview", "pavilions", "dining", "wellness")


def build_ui_event(event_type: str, **payload: Any) -> dict[str, Any]:
    """Build a schema-aligned aman.ui event payload."""
    if event_type == "curate":
        raw_slugs = payload.get("slugs") or []
        slugs = [s for s in raw_slugs if isinstance(s, str) and s in AMAN_PROPERTIES]
        if not slugs:
            slugs = list(ALLOWED_SLUGS)
        event: dict[str, Any] = {"type": "curate", "slugs": slugs}
        region = payload.get("region")
        if isinstance(region, str) and region.strip():
            event["region"] = region.strip()
        return event

    if event_type == "focus":
        slug = payload.get("slug")
        if not isinstance(slug, str) or slug not in AMAN_PROPERTIES:
            raise ValueError(f"Unknown sanctuary slug: {slug!r}")
        section = payload.get("section")
        resolved_section = (
            section if isinstance(section, str) and section in ALLOWED_SECTIONS else "overview"
        )
        return {"type": "focus", "slug": slug, "section": resolved_section}

    if event_type == "compare":
        raw_slugs = payload.get("slugs") or []
        slugs = [s for s in raw_slugs if isinstance(s, str) and s in AMAN_PROPERTIES]
        if len(slugs) < 2:
            raise ValueError("Compare requires at least two valid sanctuary slugs.")
        return {"type": "compare", "slugs": slugs[:3]}

    if event_type == "stage_inquiry":
        slug = payload.get("slug")
        if not isinstance(slug, str) or slug not in AMAN_PROPERTIES:
            raise ValueError(f"Unknown sanctuary slug: {slug!r}")
        raw_suite = payload.get("suiteType")
        stripped_suite = str(raw_suite).strip() if raw_suite is not None else ""
        suite_type = stripped_suite or "Signature Pavilion"
        guests = max(1, min(12, int(payload.get("guests", 2))))
        event = {
            "type": "stage_inquiry",
            "slug": slug,
            "suiteType": suite_type,
            "guests": guests,
        }
        nights = payload.get("nights")
        if isinstance(nights, int) and nights > 0:
            event["nights"] = min(60, nights)
        check_in = payload.get("checkIn")
        if isinstance(check_in, str) and check_in.strip():
            event["checkIn"] = check_in.strip()
        notes = payload.get("notes")
        if isinstance(notes, str) and notes.strip():
            event["notes"] = notes.strip()[:400]
        return event

    raise ValueError(f"Unsupported event type: {event_type!r}")