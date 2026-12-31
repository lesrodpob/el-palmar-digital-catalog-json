import { env } from "./config.js";
import { read, write } from "./catalog.js";
import { resolveProductImage } from "./images.js";
export const enabled =
  env.VITE_ANALYTICS_ENABLED === "true" && !!env.VITE_ANALYTICS_ENDPOINT;
const key = "palmar:analytics:" + (env.VITE_ENVIRONMENT || "development");
const uid = () => crypto.randomUUID();
const timeout = +env.VITE_SESSION_TIMEOUT || 1800000;
let session,
  searchId,
  queue = [],
  busy = false,
  timer,
  controller;
const seen = new Set();
export function consent() {
  return enabled && read(key) === "yes";
}
export function allow(value) {
  write(key, value ? "yes" : "no");
  if (value) startSession();
  else {
    queue = [];
    session = null;
    searchId = null;
    seen.clear();
    controller?.abort();
    write(key + "session", null);
  }
}
export function sanitize(q) {
  return /[@:/=+]|(?:\d\D*){7}/.test(q)
    ? "[omitido]"
    : q
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\d .,-]/gu, "")
        .slice(0, 60);
}
function enqueue(event_name, props = {}) {
  const event = {
    event_id: uid(),
    event_name,
    event_version: 1,
    timestamp: new Date().toISOString(),
    anonymous_id: session.user,
    session_id: session.id,
    environment: env.VITE_ENVIRONMENT || "development",
    catalog_version: env.VITE_CATALOG_VERSION || "2",
    page_path: "/",
    device_type:
      innerWidth < 640 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop",
    referrer: document.referrer
      ? document.referrer.startsWith(location.origin + "/")
        ? "internal"
        : "external"
      : "direct",
    search_id: searchId,
    ...props,
  };
  if (env.VITE_ANALYTICS_DEBUG === "true") console.debug(event_name);
  if (queue.length < 100) queue.push({ event, tries: 0 });
  if (queue.length >= 10 && !busy) {
    void flushEvents();
    return;
  }
  if (!timer) timer = setTimeout(flushEvents, 4000);
}
export function startSession() {
  if (!consent() || !globalThis.crypto?.randomUUID) return false;
  const prev = read(key + "session") || session,
    now = Date.now();
  if (!prev || now - prev.last > timeout) {
    session = { id: uid(), user: prev?.user || uid() };
    seen.clear();
    searchId = null;
    enqueue("session_started");
  } else session = prev;
  session.last = now;
  write(key + "session", session);
  return true;
}
export function trackEvent(name, props = {}, once) {
  try {
    if (!startSession() || (once && seen.has(once))) return;
    if (once) seen.add(once);
    enqueue(name, props);
  } catch {
    /* Analytics must not affect the order */
  }
}
export function trackSearch(q, count) {
  if (!startSession()) return;
  searchId = q ? uid() : undefined;
  if (!q) return;
  const props = { search_term: sanitize(q), results_count: count };
  trackEvent("search_submitted", props);
  trackEvent("search_results_viewed", props);
  if (!count) trackEvent("search_no_results", props);
}
export function productEvent(name, p, source_component, result_position) {
  if (!consent()) return;
  const img = resolveProductImage(p);
  trackEvent(
    name,
    {
      product_id: p.id,
      sku: p.sku || undefined,
      product_name: p.name,
      product_family_id: p.productFamily,
      brand_id: p.brand,
      brand_name: p.brand,
      category_id: String(p.raw.categoriaId ?? ""),
      category_name: p.category,
      subcategory: p.family,
      variant: p.variant,
      format: p.format,
      packaging: p.commercialPresentation,
      source_component,
      result_position,
      image_type: img.type,
      image_source: img.source,
    },
    name === "product_impression"
      ? [name, p.id, source_component, searchId].join(":")
      : null,
  );
}
export async function flushEvents() {
  clearTimeout(timer);
  timer = null;
  if (!queue.length || busy || !consent()) return;
  busy = true;
  const batch = queue.slice(0, 10);
  controller = new AbortController();
  const stop = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(env.VITE_ANALYTICS_ENDPOINT, {
      method: "POST",
      credentials: "omit",
      signal: controller.signal,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ events: batch.map((x) => x.event) }),
      keepalive: true,
    });
    if (!res.ok || (await res.json()).ok !== true) throw Error();
    queue = queue.filter((x) => !batch.includes(x));
  } catch {
    queue = queue.filter((x) => !batch.includes(x) || ++x.tries < 3);
  } finally {
    busy = false;
    clearTimeout(stop);
    clearTimeout(timer);
    timer = null;
    if (queue.length && consent())
      timer = setTimeout(flushEvents, 2000 * 2 ** queue[0].tries);
  }
}
export function assignment(id, variants, user) {
  let hash = 0;
  for (const c of id + "|" + user)
    hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  return variants[hash % variants.length];
}
