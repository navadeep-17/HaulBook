export const routeKey = (pickup, drop) => JSON.stringify(
  [pickup, drop].map(area => area.trim().toLowerCase().replace(/\s+/g, " "))
);
