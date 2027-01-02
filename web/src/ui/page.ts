import { HOTELS, findHotel, type Hotel } from "../data/hotels";
import { escapeHtml } from "../lib/html";
import { COMPARE_ID, sectionId, type PageState } from "../lib/page-state";
import { ridgeSvg } from "./scenes";

const SECTIONS = [
  ["rooms", "Rooms"],
  ["dining", "Dining"],
  ["wellness", "Wellness"],
] as const;

/** "Requies Obudu" is just "Obudu" on a page that already says Requies. */
function shortName(hotel: Hotel): string {
  return hotel.name.replace(/^Requies /, "");
}

function ridgeLink(hotel: Hotel): string {
  return `
    <li class="layer at-${hotel.setting}" data-hotel="${escapeHtml(hotel.slug)}">
      ${ridgeSvg(hotel.setting, "left")}
      <a href="#${escapeHtml(hotel.slug)}">
        <span class="layer-name">${escapeHtml(shortName(hotel))}</span>
        <span class="layer-setting">${escapeHtml(hotel.setting)}</span>
      </a>
    </li>
  `;
}

function featureList(hotel: Hotel, section: (typeof SECTIONS)[number][0], title: string): string {
  const items = hotel[section]
    .map((item) => {
      const sleeps = "sleeps" in item ? ` <span class="sleeps">Sleeps ${item.sleeps}</span>` : "";
      return `
        <li>
          <h4>${escapeHtml(item.name)}${sleeps}</h4>
          <p>${escapeHtml(item.description)}</p>
        </li>
      `;
    })
    .join("");
  return `
    <div class="features" id="${escapeHtml(sectionId(hotel.slug, section))}">
      <h3>${title}</h3>
      <ul>${items}</ul>
    </div>
  `;
}

function hotelSection(hotel: Hotel): string {
  return `
    <section class="hotel at-${hotel.setting}" id="${escapeHtml(hotel.slug)}" data-hotel="${escapeHtml(hotel.slug)}">
      <div class="scene">
        <h2>${escapeHtml(shortName(hotel))}</h2>
        ${ridgeSvg(hotel.setting, "center")}
      </div>
      <div class="ground">
        <p class="tagline">${escapeHtml(hotel.tagline)}</p>
        <dl class="facts">
          <div><dt>Where</dt><dd>${escapeHtml(hotel.location)}</dd></div>
          <div><dt>Best season</dt><dd>${escapeHtml(hotel.bestSeason)}</dd></div>
        </dl>
        <div class="feature-columns">
          ${SECTIONS.map(([section, title]) => featureList(hotel, section, title)).join("")}
        </div>
      </div>
    </section>
  `;
}

function compareTable(hotels: Hotel[]): string {
  const row = (label: string, value: (hotel: Hotel) => string) => `
    <tr>
      <th scope="row">${label}</th>
      ${hotels.map((hotel) => `<td>${value(hotel)}</td>`).join("")}
    </tr>
  `;
  const names = (items: { name: string }[]) =>
    `<ul>${items.map((item) => `<li>${escapeHtml(item.name)}</li>`).join("")}</ul>`;

  return `
    <div class="compare-head">
      <h2>Side by side</h2>
      <button type="button" data-action="close-compare">Close comparison</button>
    </div>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Hotel comparison">
      <table>
        <thead>
          <tr>
            <td></td>
            ${hotels
              .map(
                (hotel) =>
                  `<th scope="col"><a href="#${escapeHtml(hotel.slug)}">${escapeHtml(shortName(hotel))}</a></th>`
              )
              .join("")}
          </tr>
        </thead>
        <tbody>
          ${row("Where", (hotel) => escapeHtml(hotel.location))}
          ${row("Best season", (hotel) => escapeHtml(hotel.bestSeason))}
          ${row("Rooms", (hotel) => names(hotel.rooms))}
          ${row("Dining", (hotel) => names(hotel.dining))}
          ${row("Wellness", (hotel) => names(hotel.wellness))}
        </tbody>
      </table>
    </div>
  `;
}

/** The parts of the page that never change. updatePage shows the concierge's changes on top. */
export function pageHtml(): string {
  return `
    <header class="hero" id="top">
      <div class="hero-sky">
        <h1>Requies</h1>
        <p class="lead">Six small hotels in places that go quiet at night.</p>
        <p class="disclaimer">
          The hotels are fictional. They are here to demonstrate a concierge you can talk to.
        </p>
      </div>
      <nav aria-label="Hotels">
        <ul class="layers">${HOTELS.map(ridgeLink).join("")}</ul>
      </nav>
    </header>

    <div class="filter-bar" id="filter-bar" hidden>
      <span id="filter-text"></span>
      <button type="button" data-action="show-all">Show all</button>
    </div>

    <main>
      <section class="compare" id="${COMPARE_ID}" aria-label="Comparison" hidden></section>
      ${HOTELS.map(hotelSection).join("")}
    </main>

    <footer>
      <p>Requies is not a real hotel group, and nothing can be booked here.</p>
      <p>
        <a href="#top">Back to sunset</a>
        <a href="https://github.com/Nathani21/concierge" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
      </p>
    </footer>
  `;
}

export function updatePage(state: PageState): void {
  for (const el of document.querySelectorAll<HTMLElement>("[data-hotel]")) {
    el.classList.toggle("is-dimmed", !state.visibleSlugs.includes(el.dataset.hotel ?? ""));
  }

  document.querySelector(".is-focused")?.classList.remove("is-focused");
  if (state.focus) {
    const id = sectionId(state.focus.slug, state.focus.section);
    document.getElementById(id)?.classList.add("is-focused");
  }

  const filterBar = document.getElementById("filter-bar")!;
  filterBar.hidden = state.visibleSlugs.length === HOTELS.length;
  document.getElementById("filter-text")!.textContent =
    `Showing ${state.visibleSlugs.length} of ${HOTELS.length} hotels`;

  const compare = document.getElementById(COMPARE_ID)!;
  const compared = state.compareSlugs
    .map(findHotel)
    .filter((hotel): hotel is Hotel => hotel !== undefined);
  compare.hidden = compared.length === 0;
  // Rebuild only for a new set of hotels, so the table keeps its scroll position and focus.
  const key = state.compareSlugs.join(" ");
  if (compare.dataset.key !== key) {
    compare.dataset.key = key;
    compare.innerHTML = compared.length > 0 ? compareTable(compared) : "";
  }
}

export function scrollToId(id: string): void {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
}
