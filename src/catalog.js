import { env, rules } from "./config.js";
import { normalizeProducts } from "./model.js";
export const url =
  env.VITE_CATALOG_API_URL || "https://elpalmar.mr-cloud.online/products-list";
export const interval = Math.max(
  60000,
  +env.VITE_CATALOG_REFRESH_INTERVAL || 900000,
);
export function validateProducts(data, previous = []) {
  const a = data?.productos;
  if (
    data?.success !== true ||
    data.pagina !== 1 ||
    data.totalPaginas !== 1 ||
    data.tieneMas !== false ||
    !Array.isArray(a) ||
    !a.length ||
    a.length !== data.total ||
    new Set(a.map((r) => r.id)).size !== a.length ||
    a.some(
      (r) =>
        !Number.isSafeInteger(r.id) ||
        typeof r.nombre !== "string" ||
        !r.nombre.trim() ||
        !Number.isFinite(r.precio) ||
        !Number.isFinite(r.stock) ||
        ["categoria", "familia", "codigoBarras", "imagen"].some(
          (k) => r[k] != null && typeof r[k] !== "string",
        ),
    )
  )
    throw Error("Respuesta incompleta");
  const ids = new Set(a.map((r) => r.id));
  if (previous.filter((p) => !ids.has(p.id)).length > previous.length * 0.1)
    throw Error("Variación excesiva");
  return a;
}
export async function fetchProducts(source = url) {
  const res = await fetch(source, {
    credentials: "omit",
    cache: "no-cache",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error("Error de conexión");
  return res.json();
}
export function detectCatalogChanges(before, after) {
  const old = new Map(before.map((p) => [p.id, p])),
    added = [],
    modified = [];
  for (const row of after) {
    const prev = old.get(row.id);
    if (!prev) added.push(row.id);
    else {
      const fields = Object.keys({ ...prev, ...row }).filter(
        (k) => prev[k] !== row[k],
      );
      if (fields.length) modified.push({ id: row.id, fields });
    }
    old.delete(row.id);
  }
  return { added, modified, removed: [...old.keys()] };
}
const cacheKey = "palmar:v2:" + url;
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Optional storage */
  }
}
export function cached() {
  const saved = read(cacheKey);
  try {
    validateProducts(saved.data);
    return saved;
  } catch {
    return null;
  }
}
export async function refreshCatalog(last, now = Date.now(), force = false) {
  if (!force && last?.time && now - last.time < interval) return last;
  const data = await fetchProducts(),
    previous = last?.data.productos || [];
  const rows = validateProducts(data, previous);
  const changes = detectCatalogChanges(previous, rows),
    news = {};
  for (const row of rows)
    if (last?.news?.[row.id] > now - rules.newDays * 86400000)
      news[row.id] = last.news[row.id];
  if (previous.length) for (const id of changes.added) news[id] = now;
  const next = { data, time: now, news, changes, duration: Date.now() - now };
  write(cacheKey, next);
  return next;
}
export function observeCatalog(show, fail) {
  let active = true,
    timer,
    busy = false,
    last = cached();
  function publish() {
    if (!active || !last) return;
    const list = normalizeProducts(last.data.productos);
    for (const p of list) p.isNew = !!last.news?.[p.id];
    const count = (fn) => list.filter(fn).length;
    write("palmar:health", {
      time: last.time,
      duration: last.duration,
      total: list.length,
      new: last.changes?.added.length,
      modified: last.changes?.modified.length,
      removed: last.changes?.removed.length,
      noCategory: count((p) => !p.category),
      noBrand: count((p) => !p.brand),
      noFormat: count((p) => !p.format),
      independent: count((p) => p.productFamily.startsWith("id:")),
      noApiImage: count((p) => !p.raw.imagen),
    });
    show(list, last.time);
  }
  async function tick() {
    if (!active || busy) return;
    clearTimeout(timer);
    busy = true;
    let delay = interval;
    try {
      if (!last) {
        try {
          const data = await fetchProducts("/data/products-list.json");
          validateProducts(data);
          last = { data, time: 0 };
        } catch {
          /* Try live source */
        }
        publish();
      }
      if (!active) return;
      const next = await refreshCatalog(last, Date.now(), true);
      if (next !== last) {
        last = next;
        publish();
      }
    } catch {
      if (active) {
        delay = 60000;
        write("palmar:apiError", Date.now());
        fail(!!last);
      }
    }
    busy = false;
    if (active) timer = setTimeout(tick, delay);
  }
  window.addEventListener("online", tick);
  if (last) publish();
  tick();
  return () => {
    active = false;
    window.removeEventListener("online", tick);
    clearTimeout(timer);
  };
}
