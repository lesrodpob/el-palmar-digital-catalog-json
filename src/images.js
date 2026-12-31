import { env, rules } from "./config.js";
import { read, write } from "./catalog.js";
const ttl = +env.VITE_IMAGE_CACHE_TTL || 86400000;
const bundled = import.meta.env
  ? import.meta.glob("./preview/producto-*.webp", {
      eager: true,
      import: "default",
    })
  : {};
const key = (p) => "palmar:img:" + p.id;
export const validateImage = (url, id) => {
  if (typeof url !== "string") return false;
  if (/^\/(?!\/)[\w./%-]+$/.test(url) && !url.includes("..")) return true;
  try {
    const u = new URL(url);
    return (
      u.origin === "https://elpalmar.mr-cloud.online" &&
      u.pathname === "/products-list/" + id + "/image" &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
};
export function cacheImageMetadata(p, img, status) {
  write(key(p), {
    productId: p.id,
    barcode: p.barcode,
    sku: p.sku,
    ...img,
    status,
    checked: Date.now(),
  });
  if (status === "error")
    write("palmar:imageError:" + p.id, { url: img.url, time: Date.now() });
}
export function invalidateImageCache(p) {
  write(key(p), null);
  write("palmar:imageError:" + p.id, null);
}
export function resolveProductImage(p, failed = [], config = rules) {
  const manual = config.images[p.id];
  const options = [
    ["managed", config.managed?.[p.id]],
    ["manual", manual?.approved && manual],
    ["api", { url: p.raw.imagen }],
    ["existing", config.existing[p.id]],
    ["supplier", config.approved[p.id]],
    ["brand", config.brandsArt[p.brand]],
  ];
  const error = read("palmar:imageError:" + p.id);
  const cache = read(key(p));
  for (const [source, item] of options) {
    if (
      !item ||
      !validateImage(item.url, p.id) ||
      manual?.blocked?.includes(item.url) ||
      failed.includes(item.url) ||
      (error?.url === item.url &&
        Date.now() - error.time < Math.min(ttl, 60000))
    )
      continue;
    if ((item.barcode || source === "managed") && item.barcode !== p.barcode)
      continue;
    if (
      cache?.status === "valid" &&
      cache.url === item.url &&
      cache.source === source &&
      Date.now() - cache.checked < ttl
    )
      return { ...cache, ...item };
    return {
      ...item,
      source,
      type: source === "brand" ? "brand" : "exact",
      manual: source === "manual" || source === "managed",
    };
  }
  const fallback = bundled["./preview/producto-" + p.id + ".webp"];
  if (
    fallback &&
    !failed.includes(fallback) &&
    !manual?.blocked?.length &&
    p.raw.imagen?.startsWith(
      "https://elpalmar.mr-cloud.online/products-list/" + p.id + "/image",
    ) &&
    !["46", "55"].includes(p.id)
  )
    return { url: fallback, source: "bundled", type: "exact" };
  return {
    type:
      env.VITE_IMAGE_AUTO_RESOLUTION_ENABLED === "false"
        ? "category"
        : "generated",
    source: "local",
  };
}
