import { plantSvg, splashMarkup } from "./plant.js";
import { relativeTime, stateOf, vitalityFromThirst } from "./thirst.js";

const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const form = document.getElementById("add-form");
const photoInput = document.getElementById("photo");
const preview = document.getElementById("preview");
const nicknameInput = document.getElementById("nickname");
const addButton = document.getElementById("add-button");
const addError = document.getElementById("add-error");
const detail = document.getElementById("detail");
const toast = document.getElementById("toast");
const summary = document.getElementById("summary");

/** Plants are held in memory and re-rendered on a tick so droop advances live. */
let plants = [];
let toastTimer;

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2600);
}

// ---------- Adding a plant ----------

photoInput.addEventListener("change", () => {
  const file = photoInput.files?.[0];
  if (!file) return;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  document.querySelector(".photo-prompt").hidden = true;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = photoInput.files?.[0];
  if (!file) return;

  addError.hidden = true;
  addButton.disabled = true;
  addButton.innerHTML = '<span class="identifying">Identifying</span>';

  const body = new FormData();
  body.append("photo", file);
  if (nicknameInput.value.trim()) body.append("nickname", nicknameInput.value.trim());

  try {
    const { plant } = await api("/api/plants", { method: "POST", body });
    plants.unshift(plant);
    form.reset();
    preview.hidden = true;
    URL.revokeObjectURL(preview.src);
    document.querySelector(".photo-prompt").hidden = false;
    render();
    showToast(`${plant.identification.commonName} identified 🌿`);
  } catch (err) {
    addError.textContent = err.message;
    addError.hidden = false;
  } finally {
    addButton.disabled = false;
    addButton.textContent = "Identify";
  }
});

// ---------- Watering ----------

async function water(id, cardEl) {
  // Splash immediately — the round-trip shouldn't delay the feedback.
  const stage = cardEl?.querySelector(".stage");
  if (stage) {
    stage.insertAdjacentHTML("beforeend", splashMarkup());
    setTimeout(() => stage.querySelector(".splash")?.remove(), 1400);
  }

  const { plant } = await api(`/api/plants/${id}/water`, { method: "POST" });
  replacePlant(plant);
  render();
  showToast(`${plant.nickname} watered 💧`);
}

function replacePlant(plant) {
  const index = plants.findIndex((p) => p.id === plant.id);
  if (index !== -1) plants[index] = plant;
  if (detail.open && detail.dataset.plantId === plant.id) openDetail(plant.id);
}

// ---------- Rendering ----------

function render() {
  empty.hidden = plants.length > 0;

  const now = Date.now();
  renderSummary(now);
  for (const plant of plants) {
    const state = stateOf(plant, now);
    let card = grid.querySelector(`[data-plant-id="${plant.id}"]`);

    if (!card) {
      card = document.createElement("article");
      card.className = "card";
      card.dataset.plantId = plant.id;
      card.innerHTML = `
        <button class="stage" type="button" data-action="detail"></button>
        <div class="card-body">
          <div class="card-title">
            <h3></h3>
            <span class="status"></span>
          </div>
          <p class="species"></p>
          <div class="meter"><i></i></div>
          <p class="due"></p>
          <button class="water-button" type="button" data-action="water">Water</button>
        </div>`;
      grid.append(card);
    }

    // Only the SVG string changes shape, so replacing it wholesale would restart
    // the CSS transitions. Swap it only when the drawn vitality actually moved.
    const drawn = Number(card.dataset.vitality);
    if (!Number.isFinite(drawn) || Math.abs(drawn - state.vitality) > 0.004) {
      const stage = card.querySelector(".stage");
      const splash = stage.querySelector(".splash");
      stage.innerHTML = plantSvg(plant.identification, state.vitality);
      if (splash) stage.append(splash);
      card.dataset.vitality = String(state.vitality);
    }

    card.querySelector("h3").textContent = plant.nickname;
    card.querySelector(".species").textContent = plant.identification.scientificName;

    const status = card.querySelector(".status");
    status.textContent = state.status.label;
    status.className = `status status-${state.status.key}`;

    const meter = card.querySelector(".meter");
    meter.className = `meter status-${state.status.key}`;
    meter.querySelector("i").style.width = `${Math.round(state.vitality * 100)}%`;

    card.querySelector(".due").textContent = state.overdue
      ? `Water was due ${relativeTime(state.msUntilDue)}`
      : `Next water ${relativeTime(state.msUntilDue)}`;
  }

  // Drop cards for plants that were deleted.
  for (const card of grid.querySelectorAll("[data-plant-id]")) {
    if (!plants.some((p) => p.id === card.dataset.plantId)) card.remove();
  }
}

/** The one line under the masthead: how many plants want water right now. */
function renderSummary(now) {
  if (!plants.length) {
    summary.textContent = "";
    return;
  }
  const due = plants.filter((p) => stateOf(p, now).overdue).length;
  const count = ["None", "One", "Two", "Three", "Four", "Five", "Six"][due] ?? String(due);
  summary.textContent =
    due === 0
      ? "Everything is watered"
      : `${count} need${due === 1 ? "s" : ""} water today`;
}

grid.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;
  const card = trigger.closest("[data-plant-id]");
  const id = card.dataset.plantId;

  if (trigger.dataset.action === "water") water(id, card).catch((err) => showToast(err.message));
  else openDetail(id);
});

// ---------- Detail dialog ----------

function openDetail(id) {
  const plant = plants.find((p) => p.id === id);
  if (!plant) return;

  const state = stateOf(plant);
  const id_ = plant.identification;
  detail.dataset.plantId = id;

  detail.innerHTML = `
    <div class="detail">
      <header>
        <img src="/photos/${plant.photo}" alt="Photo of ${escapeHtml(plant.nickname)}" />
        <div>
          <h2>${escapeHtml(plant.nickname)}</h2>
          <p class="species">${
            plant.nickname === id_.commonName
              ? escapeHtml(id_.scientificName)
              : `${escapeHtml(id_.commonName)} · ${escapeHtml(id_.scientificName)}`
          }</p>
          <span class="status status-${state.status.key}">${state.status.label}</span>
        </div>
      </header>

      <dl class="facts">
        <div class="fact"><dt>Light</dt><dd>${escapeHtml(id_.light)}</dd></div>
        <div class="fact"><dt>Water every</dt><dd>${plant.wateringIntervalDays} days</dd></div>
        <div class="fact"><dt>Drought tolerance</dt><dd>${id_.droughtTolerance}</dd></div>
        <div class="fact"><dt>ID confidence</dt><dd>${id_.confidence}</dd></div>
      </dl>

      <p class="care">${escapeHtml(id_.careNote)}</p>

      <div class="scrub">
        <label for="scrub-range">
          <span>Look ahead</span><span id="scrub-label">now</span>
        </label>
        <input id="scrub-range" type="range" min="0" max="${plant.wateringIntervalDays * 2}"
               step="0.25" value="0" />
        <div id="scrub-stage"></div>
      </div>

      <p class="section-label">Watering interval</p>
      <div class="add-row">
        <input id="interval-input" type="number" min="1" max="60"
               value="${plant.wateringIntervalDays}" />
        <button type="button" data-detail-action="save-interval">Save</button>
      </div>

      <p class="section-label">Recent waterings</p>
      <ul class="log">
        ${plant.waterings
          .slice()
          .reverse()
          .slice(0, 12)
          .map(
            (w) =>
              `<li><span>${escapeHtml(w.note ?? "Watered")}</span>` +
              `<time datetime="${w.at}">${relativeTime(new Date(w.at).getTime() - Date.now())}</time></li>`,
          )
          .join("")}
      </ul>

      <div class="detail-actions">
        <button type="button" data-detail-action="water">Water now</button>
        <button type="button" class="ghost" data-detail-action="undo">Undo last</button>
        <button type="button" class="danger" data-detail-action="delete">Remove</button>
        <button type="button" class="ghost" data-detail-action="close">Close</button>
      </div>
    </div>`;

  // The look-ahead slider previews how this plant will look N days from now,
  // which is the only way to see the droop without waiting days for it.
  const range = detail.querySelector("#scrub-range");
  const scrubStage = detail.querySelector("#scrub-stage");
  const scrubLabel = detail.querySelector("#scrub-label");
  const drawScrub = () => {
    const days = Number(range.value);
    const future = Date.now() + days * 86400000;
    const vitality = vitalityFromThirst(stateOf(plant, future).thirst);
    scrubStage.innerHTML = plantSvg(id_, vitality);
    scrubLabel.textContent = days === 0 ? "now" : `in ${days} day${days === 1 ? "" : "s"}`;
  };
  range.addEventListener("input", drawScrub);
  drawScrub();

  if (!detail.open) detail.showModal();
}

detail.addEventListener("click", async (event) => {
  const trigger = event.target.closest("[data-detail-action]");
  if (!trigger) return;
  const id = detail.dataset.plantId;

  try {
    switch (trigger.dataset.detailAction) {
      case "water": {
        await water(id, grid.querySelector(`[data-plant-id="${id}"]`));
        break;
      }
      case "undo": {
        const { plant } = await api(`/api/plants/${id}/undo-water`, { method: "POST" });
        replacePlant(plant);
        render();
        showToast("Watering undone");
        break;
      }
      case "save-interval": {
        const value = Number(detail.querySelector("#interval-input").value);
        const { plant } = await api(`/api/plants/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wateringIntervalDays: value }),
        });
        replacePlant(plant);
        render();
        showToast(`Now watering every ${plant.wateringIntervalDays} days`);
        break;
      }
      case "delete": {
        if (!confirm("Remove this plant?")) return;
        await api(`/api/plants/${id}`, { method: "DELETE" });
        plants = plants.filter((p) => p.id !== id);
        detail.close();
        render();
        showToast("Plant removed");
        break;
      }
      case "close":
        detail.close();
        break;
    }
  } catch (err) {
    showToast(err.message);
  }
});

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );
}

// ---------- Boot ----------

async function load() {
  try {
    const { plants: loaded } = await api("/api/plants");
    // Thirstiest first, so the ones that need attention are at the top.
    plants = loaded.sort((a, b) => stateOf(a).vitality - stateOf(b).vitality);
    render();
  } catch (err) {
    showToast(err.message);
  }
}

load();
// Advance the droop while the page is open.
setInterval(render, 30_000);
