const eventList = document.querySelector("#event-list");
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector("#category-filter");
const savedFilter = document.querySelector("#saved-filter");
const dayTabs = document.querySelector("#day-tabs");
const resultsCount = document.querySelector("#results-count");
const activeDayLabel = document.querySelector("#active-day-label");
const summary = document.querySelector("#event-summary");
const savedCount = document.querySelector("#saved-count");
const statusMessage = document.querySelector("#status-message");

const categoryNames = {
  apertura: "Apertura",
  benessere: "Benessere",
  cerimonia: "Cerimonia",
  danza: "Danza",
  famiglie: "Famiglie",
  giochi: "Giochi",
  incontro: "Incontro",
  laboratorio: "Laboratorio",
  letture: "Letture",
  maratona: "Maratona",
  mostra: "Mostra",
  musica: "Musica",
  performance: "Performance",
  presentazione: "Presentazione",
  scienza: "Scienza",
  teatro: "Teatro",
  visita: "Visita"
};

const dayNames = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[character]);

const dateLabel = (isoDate, options = {}) => dayNames.format(new Date(`${isoDate}T12:00:00`), options);

function formatTime(event) {
  if (!event.ora_inizio) return "Orario non pubblicato";
  const start = event.ora_inizio;
  const end = event.ora_fine;
  let label = start;

  if (end) {
    label += ` — ${end === "24:00" ? "24:00 (mezzanotte)" : end}`;
  } else {
    label += " · termine non pubblicato";
    if (event.precisione_orario === "inizio") label = `Dalle ${label}`;
  }

  if (event.precisione_orario === "fascia_apertura") {
    return `Fascia di apertura indicativa · ${label}`;
  }
  if (event.precisione_orario === "fascia") {
    return `Fascia oraria · ${label}`;
  }
  return label;
}

function formatPlacePrecision(event) {
  if (event.precisione_luogo === "non_specificata") return "Luogo non specificato";
  if (event.precisione_luogo === "diffusa") return "In tutta la biblioteca";
  if (event.precisione_luogo === "area") return "Area indicata nel programma";
  if (event.precisione_luogo === "discordante") return "Luogo indicato con riserva";
  return "";
}

function getSaved() {
  const raw = localStorage.getItem("vale-saved-events");
  return new Set(raw ? JSON.parse(raw) : []);
}

let data;
let selectedDay = "";
let showingSaved = false;
let savedEvents = getSaved();

function categoryLabel(category) {
  return categoryNames[category] || category.replaceAll("_", " ");
}

function eventCard(event) {
  const isSaved = savedEvents.has(event.id);
  const placePrecision = formatPlacePrecision(event);
  const details = [];

  if (event.gruppo) details.push(`<p><strong>Parte di</strong>${escapeHTML(event.gruppo)}</p>`);
  if (event.note) details.push(`<p><strong>Nota</strong>${escapeHTML(event.note)}</p>`);
  if (event.contatto_prenotazione) details.push(`<p><strong>Prenotazioni</strong>${escapeHTML(event.contatto_prenotazione)}</p>`);
  if (event.contatti_informazioni) details.push(`<p><strong>Informazioni</strong>${escapeHTML(event.contatti_informazioni)}</p>`);
  if (event.fonti?.length) {
    details.push(`<div><strong>Fonti</strong><div class="event-sources">${event.fonti.map((source, index) => `
      <a href="${escapeHTML(source)}" target="_blank" rel="noreferrer">Fonte ${index + 1} ↗</a>
    `).join("")}</div></div>`);
  }
  details.push(`<p class="event-id">RIF. ${escapeHTML(event.id)}</p>`);

  return `
    <article class="event-card${isSaved ? " is-saved" : ""}" data-event-id="${escapeHTML(event.id)}">
      <div class="event-topline">
        <div>
          <p class="event-time">${escapeHTML(formatTime(event))}</p>
          <h4 class="event-title">${escapeHTML(event.titolo)}</h4>
        </div>
        <button class="favorite-button" type="button" data-favorite="${escapeHTML(event.id)}"
          aria-pressed="${isSaved}" aria-label="${isSaved ? "Rimuovi dai" : "Aggiungi ai"} miei eventi"
          title="${isSaved ? "Rimuovi dai" : "Aggiungi ai"} miei eventi">
          <img src="assets/sticker.png" alt="">
        </button>
      </div>
      <span class="event-category">${escapeHTML(categoryLabel(event.categoria))}</span>
      ${event.descrizione ? `<p class="event-description">${escapeHTML(event.descrizione)}</p>` : ""}
      <p class="event-location"><strong>↳</strong> ${escapeHTML(event.luogo || "Luogo non pubblicato")}</p>
      ${(event.prenotazione_obbligatoria || placePrecision) ? `<div class="event-flags">
        ${event.prenotazione_obbligatoria ? `<span class="event-flag event-flag--booking">Su prenotazione</span>` : ""}
        ${placePrecision ? `<span class="event-flag">${escapeHTML(placePrecision)}</span>` : ""}
      </div>` : ""}
      <details class="event-details">
        <summary>Note, contatti e fonti</summary>
        <div class="event-details-content">${details.join("")}</div>
      </details>
    </article>
  `;
}

function buildDayTabs(events) {
  const days = [...new Set(events.map((event) => event.data))].sort();
  dayTabs.innerHTML = [
    `<button class="day-tab" type="button" data-day="" aria-pressed="${selectedDay === ""}">TUTTI</button>`,
    ...days.map((day) => `
      <button class="day-tab" type="button" data-day="${escapeHTML(day)}" aria-pressed="${selectedDay === day}">
        ${escapeHTML(dayNames.format(new Date(`${day}T12:00:00`)).replace(",", "").toUpperCase())}
      </button>
    `)
  ].join("");
}

function fillCategories(events) {
  const categories = [...new Set(events.map((event) => event.categoria))].sort((a, b) => categoryLabel(a).localeCompare(categoryLabel(b), "it"));
  categoryFilter.innerHTML = `<option value="">Tutte le tipologie</option>${categories.map((category) => `
    <option value="${escapeHTML(category)}">${escapeHTML(categoryLabel(category))}</option>
  `).join("")}`;
}

function renderVisitInfo(metadata) {
  const sources = Object.entries(metadata.fonti).slice(0, 4);
  document.querySelector("#venue-address").textContent = metadata.indirizzo;
  document.querySelector("#map-link").href = `https://maps.google.com/?q=${encodeURIComponent(metadata.indirizzo)}`;
  document.querySelector("#visit-info").innerHTML = `
    <p><strong>ACCESSO</strong><br>${escapeHTML(metadata.accesso)}</p>
    <p><strong>AMBITO DEL PROGRAMMA</strong><br>${escapeHTML(metadata.ambito)}</p>
    <p><strong>AGGIORNATO</strong><br>${escapeHTML(metadata.aggiornato)} · ${escapeHTML(metadata.timezone)}</p>
    <p><strong>NOTE SUL PROGRAMMA</strong></p>
    <ul>${metadata.note.map((note) => `<li>${escapeHTML(note)}</li>`).join("")}</ul>
    <p><strong>FONTI PRINCIPALI</strong></p>
    <div class="source-list">${sources.map(([label, url]) => `
      <a href="${escapeHTML(url)}" target="_blank" rel="noreferrer">${escapeHTML(label.replaceAll("_", " "))} ↗</a>
    `).join("")}</div>
  `;
}

function observeCards() {
  const cards = eventList.querySelectorAll(".event-card");
  if (!("IntersectionObserver" in window)) {
    cards.forEach((card) => card.classList.add("is-inview"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle("is-inview", entry.isIntersecting));
  }, { rootMargin: "-12% 0px -12% 0px", threshold: 0.01 });
  cards.forEach((card) => observer.observe(card));
}

function getVisibleEvents() {
  const query = searchInput.value.trim().toLocaleLowerCase("it");
  return data.eventi.filter((event) => {
    const matchesDay = !selectedDay || event.data === selectedDay;
    const matchesCategory = !categoryFilter.value || event.categoria === categoryFilter.value;
    const matchesSaved = !showingSaved || savedEvents.has(event.id);
    const searchable = [
      event.titolo, event.descrizione, event.luogo, event.categoria,
      event.note, event.contatti_informazioni, event.gruppo
    ].filter(Boolean).join(" ").toLocaleLowerCase("it");
    return matchesDay && matchesCategory && matchesSaved && (!query || searchable.includes(query));
  }).sort((a, b) => a.data.localeCompare(b.data) || (a.ora_inizio || "").localeCompare(b.ora_inizio || "") || a.titolo.localeCompare(b.titolo, "it"));
}

function renderEvents() {
  const events = getVisibleEvents();
  const grouped = new Map();
  events.forEach((event) => {
    if (!grouped.has(event.data)) grouped.set(event.data, []);
    grouped.get(event.data).push(event);
  });

  eventList.innerHTML = events.length ? [...grouped.entries()].map(([day, dayEvents]) => `
    <section class="day-section" aria-label="${escapeHTML(dateLabel(day))}">
      <div class="day-heading">
        <h3>${escapeHTML(dateLabel(day))}</h3>
        <span>${dayEvents.length} ${dayEvents.length === 1 ? "APPUNTAMENTO" : "APPUNTAMENTI"}</span>
      </div>
      <div class="event-grid">${dayEvents.map(eventCard).join("")}</div>
    </section>
  `).join("") : `<p class="empty-state">Nessun evento corrisponde alla ricerca. Prova a cambiare filtro o aggiungi uno sticker ai tuoi appuntamenti.</p>`;

  const selectedLabel = selectedDay ? dateLabel(selectedDay).toLocaleUpperCase("it") : "TUTTI I GIORNI";
  resultsCount.textContent = `${events.length} ${events.length === 1 ? "EVENTO" : "EVENTI"}${showingSaved ? " SALVATI" : ""}`;
  activeDayLabel.textContent = selectedLabel;
  savedCount.textContent = savedEvents.size;
  eventList.setAttribute("aria-busy", "false");
  observeCards();
}

function renderAll() {
  buildDayTabs(data.eventi);
  renderEvents();
}

dayTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-day]");
  if (!button) return;
  selectedDay = button.dataset.day;
  renderAll();
});

eventList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-favorite]");
  if (!button) return;
  const id = button.dataset.favorite;
  if (savedEvents.has(id)) {
    savedEvents.delete(id);
    statusMessage.textContent = "Evento rimosso dai tuoi eventi.";
  } else {
    savedEvents.add(id);
    statusMessage.textContent = "Evento aggiunto ai tuoi eventi.";
  }
  localStorage.setItem("vale-saved-events", JSON.stringify([...savedEvents]));
  renderEvents();
});

searchInput.addEventListener("input", renderEvents);
categoryFilter.addEventListener("change", renderEvents);
savedFilter.addEventListener("click", () => {
  showingSaved = !showingSaved;
  savedFilter.setAttribute("aria-pressed", String(showingSaved));
  renderEvents();
});

fetch("./vale_eventi_2026_y2k.json")
  .then((response) => {
    if (!response.ok) throw new Error(`Caricamento programma non riuscito (${response.status}).`);
    return response.json();
  })
  .then((eventData) => {
    if (!Array.isArray(eventData.eventi)) throw new Error("Il programma non contiene un elenco di eventi valido.");
    data = eventData;
    fillCategories(data.eventi);
    renderVisitInfo(data);
    summary.innerHTML = `<span>${data.eventi.length} APPUNTAMENTI</span><span>11—13 DICEMBRE 2026</span><span>INGRESSO GRATUITO</span>`;
    document.querySelector("#intro-stats div:nth-child(2) strong").textContent = String(data.eventi.length).padStart(2, "0");
    renderAll();
  })
  .catch((error) => {
    eventList.setAttribute("aria-busy", "false");
    eventList.innerHTML = `<p class="empty-state">${escapeHTML(error.message)} Ricarica la pagina o verifica che sia aperta tramite un server web.</p>`;
    resultsCount.textContent = "PROGRAMMA NON DISPONIBILE";
    summary.textContent = "Impossibile caricare il programma";
    statusMessage.textContent = error.message;
  });
