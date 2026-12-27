export type Region =
  | "Asia"
  | "Europe"
  | "Americas"
  | "Middle East & North Africa";

export type Setting = "island" | "mountain" | "desert" | "forest" | "urban";

export interface AmanProperty {
  slug: string;
  name: string;
  location: string;
  region: Region;
  setting: Setting;
  tagline: string;
  bestSeason: string;
  suites: string[];
  highlights: string[];
}

export const AMAN_PROPERTIES: AmanProperty[] = [
  {
    slug: "aman-tokyo",
    name: "Aman Tokyo",
    location: "Otemachi, Tokyo",
    region: "Asia",
    setting: "urban",
    tagline: "Skyline stillness modeled on traditional Japanese shoji and engawa design.",
    bestSeason: "Spring & Autumn",
    suites: ["Deluxe Suite", "Premier Suite", "Aman Suite"],
    highlights: ["30m black-granite pool", "Onsen-style deep soaking tubs", "Imperial Palace Garden views"],
  },
  {
    slug: "aman-kyoto",
    name: "Aman Kyoto",
    location: "Takagamine, Kyoto",
    region: "Asia",
    setting: "forest",
    tagline: "A hidden moss-covered garden sanctuary tucked in a forested valley.",
    bestSeason: "Autumn & Spring",
    suites: ["Hotaru Pavilion", "Nara Pavilion", "Washigamine Pavilion"],
    highlights: ["Mineral-rich onsen pavilions", "Private forest trails", "Kerry Hill architecture"],
  },
  {
    slug: "amangiri",
    name: "Amangiri",
    location: "Canyon Point, Utah",
    region: "Americas",
    setting: "desert",
    tagline: "Monolithic concrete suites nestled into the dramatic Colorado Plateau.",
    bestSeason: "Spring & Autumn",
    suites: ["Desert View Suite", "Mesa Pool Suite", "Camp Sarika Pavilion"],
    highlights: ["Pool carved around a 165M-year-old rock escarpment", "Private desert hikes", "Stargazing"],
  },
  {
    slug: "amanpuri",
    name: "Amanpuri",
    location: "Phuket, Thailand",
    region: "Asia",
    setting: "island",
    tagline: "The original Aman—coconut-palm pavilions overlooking the Andaman Sea.",
    bestSeason: "November – April",
    suites: ["Garden Pavilion", "Partial Ocean Pavilion", "Ocean Pool Villa"],
    highlights: ["Private white-sand bay", "Holistic Wellness Centre", "Signature black-tiled pool"],
  },
  {
    slug: "aman-venice",
    name: "Aman Venice",
    location: "Grand Canal, Venice",
    region: "Europe",
    setting: "urban",
    tagline: "A 16th-century palazzo with Tiepolo frescoes and rare private gardens.",
    bestSeason: "April – June & September – October",
    suites: ["Palazzo Chamber", "Grand Canal Suite", "Alcova Tiepolo Suite"],
    highlights: ["Direct Grand Canal access", "Rococo ballrooms", "Private walled gardens"],
  },
  {
    slug: "amanzoe",
    name: "Amanzoe",
    location: "Porto Heli, Greece",
    region: "Europe",
    setting: "island",
    tagline: "A hilltop acropolis of marble pavilions framing 360° Aegean views.",
    bestSeason: "May – October",
    suites: ["Pool Pavilion", "Deluxe Pool Pavilion", "Aman Villa"],
    highlights: ["Private Beach Club", "Open-air marble amphitheatre", "Private plunge pools"],
  },
];