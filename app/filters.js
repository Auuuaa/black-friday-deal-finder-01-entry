// Filtering and sorting for DealHound. Pure functions over the deal list,
// so the same rules drive the page, the result count and the URL state.

export function discountPercent(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function dollarsSaved(deal) {
  return deal.usual - deal.sale;
}

export function matchesQuery(deal, query) {
  if (!query) return true;
  const haystack = `${deal.name} ${deal.store} ${deal.category}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function applyFilters(deals, state) {
  return deals.filter((deal) => {
    if (!matchesQuery(deal, state.query)) return false;
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All" && deal.store !== state.store) return false;
    if (state.minDiscount > 0 && discountPercent(deal) < state.minDiscount) return false;
    return true;
  });
}

export function applySort(deals, sortKey) {
  const sorted = [...deals];
  switch (sortKey) {
    case "discount":
      sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
      break;
    case "savings":
      sorted.sort((a, b) => dollarsSaved(b) - dollarsSaved(a));
      break;
    case "price-low":
      sorted.sort((a, b) => a.sale - b.sale);
      break;
    case "price-high":
      sorted.sort((a, b) => b.sale - a.sale);
      break;
    default:
      sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
  }
  return sorted;
}

// Read the finder's state from the page URL so a link can reopen a
// filtered view (and so screenshots can show a filter working).
export function stateFromUrl(search) {
  const params = new URLSearchParams(search);
  return {
    query: params.get("q") || "",
    category: params.get("category") || "All",
    store: params.get("store") || "All",
    minDiscount: Number(params.get("min") || 0),
    sort: params.get("sort") || "discount",
  };
}

export function stateToQuery(state) {
  const params = new URLSearchParams();
  if (state.query) params.set("q", state.query);
  if (state.category !== "All") params.set("category", state.category);
  if (state.store !== "All") params.set("store", state.store);
  if (state.minDiscount > 0) params.set("min", String(state.minDiscount));
  if (state.sort !== "discount") params.set("sort", state.sort);
  const text = params.toString();
  return text ? `?${text}` : "";
}

// Group identical products sold by several stores, for the "same product,
// every store" comparison strip.
export function compareGroups(deals) {
  const byName = new Map();
  for (const deal of deals) {
    if (!byName.has(deal.name)) byName.set(deal.name, []);
    byName.get(deal.name).push(deal);
  }
  return [...byName.values()]
    .filter((group) => group.length > 1)
    .map((group) => [...group].sort((a, b) => a.sale - b.sale))
    .sort((a, b) => b.length - a.length || discountPercent(b[0]) - discountPercent(a[0]));
}
