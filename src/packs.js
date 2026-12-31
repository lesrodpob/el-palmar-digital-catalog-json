import { clean } from "./model.js";

const prefix = /^(caja|display|(?:six )?pack)\b/;
export function describe(p) {
  const drink = ["BEBIDAS NO ALCOHOLICAS", "CERVEZAS"].includes(p.category);
  // Los nombres del proveedor a veces omiten la unidad en bebidas de 1,5 L y latas de 470 ml.
  const source = drink
    ? p.name
        .replace(/\b(\d[.,]\d)\b(?!\s*(?:l|lt|lts|litros?)\b)/gi, "$1 lt")
        .replace(/\bX\s*(\d+)(?=UN)/gi, "X $1 ")
    : p.name;
  let text = clean(
    source.replace(/(\d)\s*x\s*(?=\d+\s*(?:cc|ml|lt|l)\b)/gi, "$1 x "),
  );
  const kind = text.match(prefix)?.[1];
  const count =
    Number(
      text
        .match(
          /\bx\s*(\d+)\b(?!ml|g)|\b(\d+)\s*(?:un|unds?|unidades|und|pack)\b|\b(\d+)\s+x\s+\d+ml\b/,
        )
        ?.slice(1)
        .find(Boolean),
    ) || (kind === "six pack" ? 6 : null);
  const pack = Boolean(
    kind || (drink && count > 1 && !text.startsWith("promo ")),
  );
  text = text
    .replace(prefix, "")
    .replace(
      /\b\d+\s+x\s+(?=\d+ml\b)|\bx\s*\d+\b(?:\s*(?:un|unds?|unidades)\b)?|\b\d+\s*(?:un|unds?|unidades|pack)\b/g,
      " ",
    );
  if (drink)
    text = text
      .replace(/\bagua benedictino\b/g, "benedictino")
      .replace(/\bs gas\b/g, "sin gas")
      .replace(/\bc gas\b/g, "con gas")
      .replace(/\b(\d{3,4})c?\b/g, "$1ml")
      .replace(/\bcerveza\b|\boriginal\b/g, " ")
      .replace(/\bcoca(?: cola)?\b/g, "coca cola")
      .replace(
        /\b(cero|zero)(?: alcohol)?\b|\bsin (?:azucar|alcohol)\b/g,
        "zero",
      )
      .replace(/\bbot\b/g, "botellin")
      .replace(/\bind\b/g, "individual");
  const size = text.match(/\b\d+(?:ml|g)\b/g) || [];
  const containers = drink
    ? /\b(lata|botellin|vidrio|pet|desechable|retornable)\b/g
    : /$^/g;
  const container = (text.match(containers) || [])
    .join(" ")
    .replace("desechable", "pet");
  const words = text
    .replace(containers, " ")
    .trim()
    .split(/\s+/)
    .sort()
    .join(" ");
  return {
    p,
    pack,
    kind: kind === "caja" ? "Caja" : kind === "display" ? "Display" : "Pack",
    count,
    container,
    key: size.length === 1 ? words : "",
  };
}

export function packIndex(list) {
  const rows = list.map(describe);
  const units = new Map(),
    parent = new Map(),
    choices = new Map();
  for (const row of rows) {
    if (row.pack || !row.key) continue;
    if (!units.has(row.key)) units.set(row.key, []);
    units.get(row.key).push(row);
  }
  for (const row of rows) {
    if (
      !row.pack ||
      !row.key ||
      !row.count ||
      row.count < 2 ||
      row.p.name.includes("+")
    )
      continue;
    // Ante dos unidades posibles conservamos la ficha independiente.
    const candidates = (units.get(row.key) || []).filter(
      (u) =>
        (u.p.category === row.p.category || row.p.category === "DESTACADOS") &&
        (!row.container || !u.container || u.container === row.container),
    );
    const exact = candidates.filter((u) => u.container === row.container);
    const matches = exact.length ? exact : candidates;
    if (matches.length !== 1) continue;
    const unit = matches[0].p;
    parent.set(row.p.id, unit);
    if (!choices.has(unit.id)) choices.set(unit.id, []);
    choices.get(unit.id).push(row);
  }
  const cards = rows
    .filter((r) => !parent.has(r.p.id))
    .map(({ p }) => {
      const options = choices.get(p.id);
      if (!options) return p;
      options.sort((a, b) => (a.count || Infinity) - (b.count || Infinity));
      return {
        ...p,
        hasPacks: true,
        packLabels: options.map((r) => r.kind.toLowerCase() + " x " + r.count),
        packSizes: [...new Set(options.map((r) => r.count))],
        index: [
          p.index,
          "pack",
          ...options.map(
            (r) => r.p.index + " pack " + r.count + " x" + r.count,
          ),
        ].join(" "),
      };
    });
  return { cards, choices, parent };
}
