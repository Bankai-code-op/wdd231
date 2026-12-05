const savedBeatsKey = "spinzol-beats-saved";
const artworkClasses = new Set([
  "artwork-market",
  "artwork-copper",
  "artwork-voltage",
  "artwork-rain",
  "artwork-window",
  "artwork-lines"
]);

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;"
})[character]);

const isBeat = (beat) =>
  beat &&
  typeof beat.id === "string" &&
  /^[a-z0-9-]+$/.test(beat.id) &&
  typeof beat.title === "string" &&
  typeof beat.genre === "string" &&
  typeof beat.genreId === "string" &&
  typeof beat.mood === "string" &&
  typeof beat.moodId === "string" &&
  Number.isFinite(beat.tempo) &&
  typeof beat.key === "string" &&
  Number.isFinite(beat.price) &&
  typeof beat.description === "string" &&
  typeof beat.tags === "string";

async function fetchBeats() {
  const response = await fetch(new URL("../data/beats.json", import.meta.url));
  if (!response.ok) {
    throw new Error(`Beat data request failed with status ${response.status}.`);
  }

  const beats = await response.json();
  if (!Array.isArray(beats) || beats.length < 15 || !beats.every(isBeat)) {
    throw new Error("Beat data must contain at least 15 valid beat records.");
  }

  return beats;
}

function renderBeat(beat, savedIds) {
  const artwork = artworkClasses.has(beat.artwork) ? beat.artwork : "artwork-market";
  const safeId = escapeHTML(beat.id);
  const safeTitle = escapeHTML(beat.title);
  const saved = savedIds.includes(beat.id);
  const inquiry = new URLSearchParams({ beat: beat.title });

  return `
    <article class="beat-card" id="${safeId}" data-beat data-genre="${escapeHTML(beat.genreId)}" data-mood="${escapeHTML(beat.moodId)}" data-search="${escapeHTML(`${beat.title} ${beat.genre} ${beat.mood} ${beat.tags}`.toLowerCase())}">
      <div class="beat-art ${artwork}" aria-hidden="true">
        <span class="art-code">SB / ${String(beat.index).padStart(2, "0")}</span>
        <span class="beat-art-disc"></span>
        <span class="art-word">${safeTitle}</span>
      </div>
      <div class="beat-details">
        <div class="beat-title-row">
          <div><p class="eyebrow">${escapeHTML(beat.genre)} · ${escapeHTML(beat.mood)}</p><h3>${safeTitle}</h3></div>
          <button class="save-button" type="button" data-save="${safeId}" aria-pressed="${saved}" aria-label="${saved ? "Remove" : "Save"} ${safeTitle}">${saved ? "♥" : "♡"}</button>
        </div>
        <p class="beat-description">${escapeHTML(beat.description)}</p>
        <dl class="beat-specs">
          <div><dt>Tempo</dt><dd>${escapeHTML(beat.tempo)} BPM</dd></div>
          <div><dt>Key</dt><dd>${escapeHTML(beat.key)}</dd></div>
          <div><dt>From</dt><dd>$${escapeHTML(beat.price)}</dd></div>
        </dl>
        <div class="beat-card-actions">
          <button class="card-link details-button" type="button" data-details="${safeId}">Details <span aria-hidden="true">ⓘ</span></button>
          <a class="card-link" href="licensing.html?${inquiry.toString()}#inquiry">Ask about this beat <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </article>`;
}

function renderCatalog(beats, grid, savedIds) {
  grid.innerHTML = beats.map((beat, index) => renderBeat({ ...beat, index: index + 1 }, savedIds)).join("");
  grid.hidden = false;
  grid.setAttribute("aria-busy", "false");
}

function setupFilters(beats, grid) {
  const searchInput = document.querySelector("#beat-search");
  const genreFilter = document.querySelector("#genre-filter");
  const moodFilter = document.querySelector("#mood-filter");
  const filterStatus = document.querySelector("[data-filter-status]");
  const emptyState = document.querySelector("[data-empty-state]");

  if (!searchInput || !genreFilter || !moodFilter || !filterStatus || !emptyState) {
    return;
  }

  const filterBeats = () => {
    const query = searchInput.value.trim().toLowerCase();
    const genre = genreFilter.value;
    const mood = moodFilter.value;
    const matches = beats.filter((beat) =>
      `${beat.title} ${beat.genre} ${beat.mood} ${beat.tags}`.toLowerCase().includes(query) &&
      (genre === "all" || beat.genreId === genre) &&
      (mood === "all" || beat.moodId === mood)
    );
    const visibleIds = new Set(matches.map((beat) => beat.id));

    grid.querySelectorAll("[data-beat]").forEach((card) => {
      card.hidden = !visibleIds.has(card.id);
    });
    filterStatus.textContent = `Showing ${matches.length} of ${beats.length} beats.`;
    emptyState.hidden = matches.length > 0;
  };

  searchInput.addEventListener("input", filterBeats);
  genreFilter.addEventListener("change", filterBeats);
  moodFilter.addEventListener("change", filterBeats);
  filterBeats();
}

function setupSavedBeats(grid, savedIds, savedCount, storageStatus) {
  const updateCount = () => {
    savedCount.textContent = String(savedIds.length);
  };

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-save]");
    if (!button) {
      return;
    }

    const beatId = button.dataset.save;
    const alreadySaved = savedIds.includes(beatId);
    const updatedIds = alreadySaved
      ? savedIds.filter((savedId) => savedId !== beatId)
      : [...savedIds, beatId];

    savedIds.splice(0, savedIds.length, ...updatedIds);
    button.setAttribute("aria-pressed", String(!alreadySaved));
    button.setAttribute("aria-label", `${alreadySaved ? "Save" : "Remove"} ${button.closest(".beat-card").querySelector("h3").textContent}`);
    button.textContent = alreadySaved ? "♡" : "♥";
    updateCount();

    try {
      localStorage.setItem(savedBeatsKey, JSON.stringify(savedIds));
    } catch (error) {
      console.error("Could not save beat favorites in browser storage.", error);
      storageStatus.hidden = false;
      storageStatus.textContent = " — favorites could not be saved in this browser";
    }
  });

  updateCount();
}

function setupDetailsDialog(grid, beats, dialog) {
  const closeButton = dialog.querySelector("[data-dialog-close]");
  let lastTrigger;

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-details]");
    if (!trigger) {
      return;
    }

    const beat = beats.find((item) => item.id === trigger.dataset.details);
    if (!beat) {
      return;
    }

    lastTrigger = trigger;
    dialog.querySelector("[data-dialog-title]").textContent = beat.title;
    dialog.querySelector("[data-dialog-genre]").textContent = `${beat.genre} · ${beat.mood}`;
    dialog.querySelector("[data-dialog-description]").textContent = beat.description;
    dialog.querySelector("[data-dialog-tempo]").textContent = `${beat.tempo} BPM`;
    dialog.querySelector("[data-dialog-key]").textContent = beat.key;
    dialog.querySelector("[data-dialog-price]").textContent = `$${beat.price}`;
    const inquiryLink = dialog.querySelector("[data-dialog-inquiry]");
    inquiryLink.href = `licensing.html?${new URLSearchParams({ beat: beat.title }).toString()}#inquiry`;
    dialog.showModal();
    closeButton.focus();
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener("close", () => lastTrigger?.focus());
}

function populateInquiryOptions(beats, select) {
  const selectedBeat = new URLSearchParams(window.location.search).get("beat");
  select.querySelectorAll("option:not(:first-child)").forEach((option) => option.remove());
  const options = beats.map((beat) =>
    `<option value="${escapeHTML(beat.title)}">${escapeHTML(beat.title)}</option>`
  ).join("");

  select.insertAdjacentHTML("beforeend", options);
  if (selectedBeat && beats.some((beat) => beat.title === selectedBeat)) {
    select.value = selectedBeat;
  }
}

function readSavedBeats() {
  const stored = JSON.parse(localStorage.getItem(savedBeatsKey) || "[]");
  return Array.isArray(stored) && stored.every((id) => typeof id === "string")
    ? stored
    : [];
}

export async function initializeCatalog() {
  const grid = document.querySelector("[data-beat-catalog]");
  const savedCount = document.querySelector("[data-saved-count]");
  const storageStatus = document.querySelector("[data-storage-status]");
  const dataStatus = document.querySelector("[data-data-status]");
  const retryButton = document.querySelector("[data-retry-data]");
  const beatSelect = document.querySelector("#beat");
  const dialog = document.querySelector("#beat-details");

  if (!grid && !beatSelect) {
    return;
  }

  const loadCatalog = async () => {
    grid?.setAttribute("aria-busy", "true");
    if (dataStatus) {
      dataStatus.textContent = "Loading beat catalog…";
      if (retryButton) {
        retryButton.hidden = true;
      }
    }

    try {
      const beats = await fetchBeats();
      if (grid && savedCount && storageStatus && dialog) {
        let savedIds = [];
        try {
          savedIds = readSavedBeats().filter((savedId) => beats.some((beat) => beat.id === savedId));
          storageStatus.hidden = true;
        } catch (error) {
          console.error("Could not read beat favorites from browser storage.", error);
          storageStatus.hidden = false;
          storageStatus.textContent = " — favorites could not be loaded in this browser";
        }

        renderCatalog(beats, grid, savedIds);
        setupFilters(beats, grid);
        setupSavedBeats(grid, savedIds, savedCount, storageStatus);
        setupDetailsDialog(grid, beats, dialog);
      }

      if (beatSelect) {
        populateInquiryOptions(beats, beatSelect);
      }

      if (dataStatus) {
        dataStatus.textContent = `${beats.length} beats loaded from the local catalog.`;
      }
      grid?.setAttribute("aria-busy", "false");
    } catch (error) {
      console.error("Could not load the beat catalog.", error);
      if (dataStatus) {
        dataStatus.textContent = "The beat data could not be loaded. Check the connection and try again.";
        if (retryButton) {
          retryButton.hidden = false;
        }
      }
      grid?.setAttribute("aria-busy", "false");
    }
  };

  retryButton?.addEventListener("click", loadCatalog);
  await loadCatalog();
}
