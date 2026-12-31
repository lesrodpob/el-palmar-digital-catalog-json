import { clean } from "./model.js";
import { rules } from "./config.js";
function near(a, b) {
  if (a.length < 5 || /\d/.test(a + b) || Math.abs(a.length - b.length) > 1)
    return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length)
    return (
      a.slice(i + Number(a.length > b.length)) ===
      b.slice(i + Number(b.length > a.length))
    );
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
export function rank(list, query) {
  const q = clean(query);
  if (!q) return query.trim() ? [] : list;
  const terms = q.split(" ");
  const packQuery = terms.some((t) => ["pack", "caja", "display"].includes(t));
  const quantity = packQuery
    ? terms.find((t) => /^(?:x)?[1-9]\d?$/.test(t))
    : null;
  function score(p) {
    if (
      quantity &&
      p.packSizes &&
      !p.packSizes.includes(Number(quantity.replace("x", "")))
    )
      return 0;
    if ([p.id, p.barcode, p.sku].includes(q)) return 1;
    if (q === p.key) return 2;
    if (
      q === clean(p.brand) ||
      q === clean(p.family) ||
      p.key.startsWith(q + " ")
    )
      return 3;
    if ([p.format, p.variant, p.flavor].includes(q)) return 4;
    if (p.index.includes(q)) return 5;
    if (terms.every((t) => p.index.includes(t))) return 6;
    if (
      terms.every(
        (t) =>
          p.index.includes(t) || p.index.split(" ").some((w) => near(t, w)),
      )
    )
      return 7;
    return 0;
  }
  return list
    .map((p) => [p, score(p)])
    .filter(([, s]) => s)
    .sort((a, b) => a[1] - b[1])
    .map(([p]) => p);
}
export function related(p, list) {
  function score(x) {
    if (x.productFamily === p.productFamily) return 1;
    if (p.brand && x.brand === p.brand && x.category === p.category) {
      if (p.variant && p.variant === x.variant) return 2;
      return 3;
    }
    if (x.category === p.category)
      return x.family && x.family === p.family ? 4 : 5;
    return rules.links[p.id]?.includes(x.id) ? 6 : 0;
  }
  return list
    .filter((x) => x.id !== p.id && score(x))
    .sort((a, b) => score(a) - score(b) || Number(a.id) - Number(b.id));
}
