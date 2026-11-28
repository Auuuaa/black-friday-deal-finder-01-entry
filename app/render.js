// Rendering for DealHound: turns filtered deals into cards, the
// cross-store comparison strip, and the header stats. No network calls;
// everything comes from the local deal list.

import { CHECKED_LABEL } from "./deals.js";
import { discountPercent, dollarsSaved } from "./filters.js";

const VERDICT_LABELS = {
  "new-low": "★ New low",
  strong: "Strong deal",
  good: "Good price",
  routine: "Routine sale",
};

export function money(amount) {
  return `$${amount.toFixed(2).replace(/\.00$/, "")}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function dealCard(deal) {
  const pct = discountPercent(deal);
  const card = el("article", "deal-card");

  const top = el("div", "deal-top");
  top.append(el("span", "deal-category", deal.category));
  top.append(el("span", `deal-verdict verdict-${deal.verdict}`, VERDICT_LABELS[deal.verdict]));
  card.append(top);

  card.append(el("h3", "deal-name", deal.name));
  card.append(el("p", "deal-store", deal.store));

  const prices = el("div", "deal-prices");
  prices.append(el("span", "deal-sale", money(deal.sale)));
  prices.append(el("span", "deal-usual", money(deal.usual)));
  prices.append(el("span", "deal-pct", `−${pct}%`));
  card.append(prices);

  card.append(el("p", "deal-saved", `You save ${money(dollarsSaved(deal))}`));
  card.append(el("p", "deal-note", deal.note));

  const meta = el("p", "deal-meta", `Checked ${CHECKED_LABEL} · via ${deal.source}`);
  card.append(meta);

  const link = el("a", "deal-link", `View at ${deal.store} ↗`);
  link.href = deal.url;
  link.target = "_blank";
  link.rel = "noopener";
  card.append(link);

  return card;
}

export function renderDeals(container, deals) {
  container.replaceChildren();
  for (const deal of deals) container.append(dealCard(deal));
}

export function renderCompare(container, groups) {
  container.replaceChildren();
  for (const group of groups) {
    const block = el("div", "compare-block");
    block.append(el("h3", "compare-name", group[0].name));
    const table = el("div", "compare-rows");
    for (const deal of group) {
      const row = el("div", "compare-row");
      row.append(el("span", "compare-store", deal.store));
      row.append(el("span", "compare-price", money(deal.sale)));
      row.append(el("span", "compare-pct", `−${discountPercent(deal)}%`));
      const link = el("a", "compare-link", "View ↗");
      link.href = deal.url;
      link.target = "_blank";
      link.rel = "noopener";
      row.append(link);
      table.append(row);
    }
    block.append(table);
    const best = group[0];
    const spread = group[group.length - 1].sale - best.sale;
    const bestLine =
      spread === 0
        ? `Best price: ${best.store} at ${money(best.sale)} — the same price at every store.`
        : `Best price: ${best.store} at ${money(best.sale)} — ${money(spread)} less than the priciest store.`;
    block.append(el("p", "compare-best", bestLine));
    container.append(block);
  }
}

export function renderStats(root, deals) {
  const total = deals.length;
  const best = Math.max(...deals.map(discountPercent));
  const saved = deals.reduce((sum, deal) => sum + dollarsSaved(deal), 0);
  const stores = new Set(deals.map((deal) => deal.store)).size;
  root.querySelector("#stat-deals").textContent = String(total);
  root.querySelector("#stat-stores").textContent = String(stores);
  root.querySelector("#stat-best").textContent = `−${best}%`;
  root.querySelector("#stat-saved").textContent = money(saved);
}
