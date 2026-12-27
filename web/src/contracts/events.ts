export type SectionName = "overview" | "pavilions" | "wellness" | "dining";

export type AmanUIEvent =
  | { type: "curate"; region?: string; setting?: string; slugs: string[] }
  | { type: "focus"; slug: string; section?: SectionName }
  | { type: "compare"; slugs: string[] }
  | {
      type: "stage_inquiry";
      slug: string;
      suiteType: string;
      checkIn?: string;
      nights?: number;
      guests: number;
      notes?: string;
    };

const VALID_SECTIONS = new Set<SectionName>([
  "overview",
  "pavilions",
  "wellness",
  "dining",
]);

export function parseAmanUIEvent(raw: unknown): AmanUIEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;

  if (e.type === "curate" && Array.isArray(e.slugs)) {
    return {
      type: "curate",
      region: typeof e.region === "string" ? e.region : undefined,
      setting: typeof e.setting === "string" ? e.setting : undefined,
      slugs: e.slugs.filter((s): s is string => typeof s === "string"),
    };
  }

  if (e.type === "focus" && typeof e.slug === "string") {
    const section =
      typeof e.section === "string" && VALID_SECTIONS.has(e.section as SectionName)
        ? (e.section as SectionName)
        : undefined;
    return { type: "focus", slug: e.slug, section };
  }

  if (e.type === "compare" && Array.isArray(e.slugs)) {
    return {
      type: "compare",
      slugs: e.slugs.filter((s): s is string => typeof s === "string").slice(0, 3),
    };
  }

  if (
    e.type === "stage_inquiry" &&
    typeof e.slug === "string" &&
    typeof e.suiteType === "string" &&
    typeof e.guests === "number" &&
    Number.isFinite(e.guests) &&
    e.guests >= 1
  ) {
    return {
      type: "stage_inquiry",
      slug: e.slug,
      suiteType: e.suiteType,
      checkIn: typeof e.checkIn === "string" ? e.checkIn : undefined,
      nights:
        typeof e.nights === "number" && Number.isFinite(e.nights) && e.nights >= 1
          ? e.nights
          : undefined,
      guests: Math.floor(e.guests),
      notes: typeof e.notes === "string" ? e.notes : undefined,
    };
  }

  return null;
}