// DealHound wiring: reads the finder's state from the URL, binds the
// search box and filters, and re-renders the grid on every change.

import { DEALS, CATEGORIES, STORES, CHECKED_LABEL } from "./deals.js";
import {
  applyFilters,
  applySort,
  compareGroups,
  discountPercent,
  stateFromUrl,
  stateToQuery,
} from "./filters.js";
import { dealCard, money, renderCompare, renderDeals, renderStats } from "./render.js";

const state = stateFromUrl(window.location.search);

const grid = document.getElementById("deal-grid");
const countLine = document.getElementById("result-count");
const emptyState = document.getElementById("empty-state");
const searchBox = document.getElementById("search-box");
const categoryRow = document.getElementById("category-row");
const storeSelect = document.getElementById("store-select");
const discountSelect = document.getElementById("discount-select");
const sortSelect = document.getElementById("sort-select");

function buildCategoryPills() {
  for (const category of ["All", ...CATEGORIES]) {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "pill";
    pill.textContent = category;
    pill.dataset.category = category;
    pill.setAttribute("aria-pressed", String(state.category === category));
    pill.addEventListener("click", () => {
      state.category = category;
      refresh();
    });
    categoryRow.append(pill);
  }
}

function buildStoreOptions() {
  for (const store of ["All", ...STORES]) {
    const option = document.createElement("option");
    option.value = store;
    option.textContent = store === "All" ? "All stores" : store;
    storeSelect.append(option);
  }
}

function syncControls() {
  searchBox.value = state.query;
  storeSelect.value = state.store;
  discountSelect.value = String(state.minDiscount);
  sortSelect.value = state.sort;
  for (const pill of categoryRow.querySelectorAll(".pill")) {
    const active = pill.dataset.category === state.category;
    pill.classList.toggle("active", active);
    pill.setAttribute("aria-pressed", String(active));
  }
}

function refresh() {
  const filtered = applySort(applyFilters(DEALS, state), state.sort);
  renderDeals(grid, filtered);
  countLine.textContent =
    filtered.length === DEALS.length
      ? `Showing all ${DEALS.length} verified deals`
      : `Showing ${filtered.length} of ${DEALS.length} deals`;
  emptyState.hidden = filtered.length > 0;
  syncControls();
  const query = stateToQuery(state);
  window.history.replaceState(null, "", query || window.location.pathname);
}

function showDealOfTheDay() {
  const best = [...DEALS].sort((a, b) => discountPercent(b) - discountPercent(a))[0];
  const hero = document.getElementById("hero-deal");
  hero.replaceChildren(dealCard(best));
  document.getElementById("hero-checked").textContent =
    `Every price on this page was checked ${CHECKED_LABEL} against the named store.`;
}

searchBox.addEventListener("input", () => {
  state.query = searchBox.value.trim();
  refresh();
});
storeSelect.addEventListener("change", () => {
  state.store = storeSelect.value;
  refresh();
});
discountSelect.addEventListener("change", () => {
  state.minDiscount = Number(discountSelect.value);
  refresh();
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  refresh();
});

buildCategoryPills();
buildStoreOptions();
renderStats(document, DEALS);
renderCompare(document.getElementById("compare-list"), compareGroups(DEALS));
showDealOfTheDay();
refresh();

// A ?view=compare link jumps straight to the comparison strip.
if (new URLSearchParams(window.location.search).get("view") === "compare") {
  document.getElementById("compare").scrollIntoView();
}
