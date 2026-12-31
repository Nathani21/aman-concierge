from __future__ import annotations

import pytest

from events import AMAN_PROPERTIES, build_ui_event


def test_curate_filters_unknown_slugs_and_preserves_region() -> None:
    event = build_ui_event(
        "curate",
        region="Asia",
        slugs=["aman-tokyo", "evil-slug", "aman-kyoto"],
    )
    assert event == {
        "type": "curate",
        "region": "Asia",
        "slugs": ["aman-tokyo", "aman-kyoto"],
    }


def test_curate_falls_back_to_all_slugs_when_empty() -> None:
    event = build_ui_event("curate", slugs=["invalid"])
    assert event["slugs"] == list(AMAN_PROPERTIES.keys())


def test_focus_defaults_invalid_section_to_overview() -> None:
    event = build_ui_event("focus", slug="amangiri", section="location")
    assert event == {"type": "focus", "slug": "amangiri", "section": "overview"}


def test_compare_rejects_fewer_than_two_valid_slugs() -> None:
    with pytest.raises(ValueError):
        build_ui_event("compare", slugs=["aman-tokyo"])


def test_compare_caps_at_three_sanctuaries() -> None:
    event = build_ui_event(
        "compare",
        slugs=["aman-tokyo", "aman-kyoto", "amanzoe", "amanpuri"],
    )
    assert event == {
        "type": "compare",
        "slugs": ["aman-tokyo", "aman-kyoto", "amanzoe"],
    }


def test_stage_inquiry_falls_back_on_whitespace_suite_type() -> None:
    event = build_ui_event(
        "stage_inquiry",
        slug="aman-kyoto",
        suiteType="   ",
        guests=2,
    )
    assert event["suiteType"] == "Signature Pavilion"


def test_stage_inquiry_clamps_guests_and_strips_payment_fields() -> None:
    event = build_ui_event(
        "stage_inquiry",
        slug="aman-kyoto",
        suiteType="Hotaru Pavilion",
        guests=99,
        nights=4,
        notes="Late arrival",
        cardNumber="4111-2222-3333-4444",
    )
    assert event == {
        "type": "stage_inquiry",
        "slug": "aman-kyoto",
        "suiteType": "Hotaru Pavilion",
        "guests": 12,
        "nights": 4,
        "notes": "Late arrival",
    }
    assert "cardNumber" not in event