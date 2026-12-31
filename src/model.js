import { rules } from "./config.js";
const measure = new RegExp(
  "(\\d+(?:[.,]\\d+)?)\\s*(" + Object.keys(rules.units).join("|") + ")\\b",
  "gi",
);
export function clean(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’"]/g, "")
    .replace(/\bjack daniel\b/g, "jack daniels")
    .replace(/s\/\s*azucar/g, "sin azucar")
    .replace(/(\d+)\s+pet\s+cc\b/g, "$1cc pet")
    .replace(/c\.c\.?/g, "cc")
    .replace(
      measure,
      (_, n, u) =>
        " " +
        Math.round(Number(n.replace(",", ".")) * rules.units[u]) +
        (/g|kilo/.test(u) ? "g" : "ml") +
        " ",
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((t) => (Object.hasOwn(rules.aliases, t) ? rules.aliases[t] : t))
    .join(" ");
}
const brands = rules.brands.map((b) => [clean(b), b]);
const find = (s, list) =>
  list.find((t) => (" " + s + " ").includes(" " + t + " ")) || "";
export function normalizeProduct(raw) {
  const id = String(raw.id),
    name = raw.nombre.trim(),
    key = clean(name),
    category = raw.categoria?.trim() || rules.categories[id] || "",
    family = raw.familia?.trim() || "";
  const sizes = key.match(/\b\d+(?:ml|g)\b/g) || [],
    format = sizes.length === 1 ? sizes[0] : "";
  const packaging = find(key, rules.packaging),
    presentation = find(key, rules.presentations);
  const unitsPerPack =
    Number(
      name
        .match(/\bX\s*(\d+)\s*UN|(\d+)\s*X\s*\d+\s*(?:ML|LT|CC|GR)\b/i)
        ?.slice(1)
        .find(Boolean),
    ) || null;
  const candidates = brands.filter(([b]) =>
    (" " + key + " ").includes(" " + b + " "),
  );
  const brand = candidates.length === 1 ? candidates[0][1] : "";
  const p = {
    id,
    productId: id,
    sku: null,
    barcode: raw.codigoBarras || "",
    name,
    originalName: raw.nombre,
    displayName: name,
    category,
    family,
    subcategory: family,
    price: raw.precio,
    stock: raw.stock,
    raw,
    brand,
    format,
    packaging,
    presentation,
    unitsPerPack,
    variant: find(key, rules.variants),
    flavor: find(key, rules.flavors),
  };
  for (const k of [
    "brand",
    "category",
    "family",
    "variant",
    "flavor",
    "presentation",
    "packaging",
    "format",
    "unitsPerPack",
  ])
    p[k] = rules.overrides[id]?.[k] ?? p[k];
  p.subcategory = p.family;
  if (p.format.endsWith("ml")) {
    p.volume = parseInt(p.format);
    p.volumeUnit = "ml";
  }
  if (p.format.endsWith("g")) {
    p.weight = parseInt(p.format);
    p.weightUnit = "g";
  }
  p.commercialPresentation = [
    p.presentation,
    p.unitsPerPack && "× " + p.unitsPerPack,
    p.packaging,
  ]
    .filter(Boolean)
    .join(" ");
  const base = key
    .replace(/\b\d+(?:ml|g)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const confident =
    p.brand &&
    p.format &&
    !p.presentation &&
    !p.unitsPerPack &&
    !/[+%/]|(\d)\s*x/i.test(name) &&
    !/\b(promo|oferta|combo|unidades|un)\b/.test(key) &&
    base.includes(clean(p.brand));
  p.productFamily =
    rules.overrides[id]?.familyId ||
    (confident
      ? [
          p.category,
          p.family,
          p.brand,
          base,
          p.variant,
          p.flavor,
          p.packaging,
        ].join("|")
      : "id:" + id);
  p.key = key;
  p.index = clean(
    [
      name,
      p.brand,
      p.family,
      p.category,
      p.variant,
      p.flavor,
      p.format,
      p.commercialPresentation,
      p.barcode,
      id,
    ].join(" "),
  );
  return p;
}
export const normalizeProducts = (rows) => rows.map(normalizeProduct);
export const getProductById = (list, id) =>
  list.find((p) => p.id === String(id));
export const getProductBySku = (list, sku) =>
  sku ? list.find((p) => p.sku === sku) : undefined;
export function groupProducts(list) {
  const groups = new Map();
  for (const p of list) {
    const items = groups.get(p.productFamily) || [];
    items.push(p);
    groups.set(p.productFamily, items);
  }
  return [...groups.values()].flatMap((items) =>
    items.length === 1 ||
    items.some((p) => p.hasPacks) ||
    new Set(items.map((p) => p.format)).size !== items.length
      ? items
      : [{ ...items[0], formats: items.length }],
  );
}
