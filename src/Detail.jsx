import React from "react";
import { related } from "./search.js";
import { productEvent } from "./analytics.js";
export function Detail({ p: selected, list, select, packs, money }) {
  const p = packs.parent.get(selected.id) || selected;
  const choices = packs.choices.get(p.id) || [];
  const [origin] = React.useState(p.id);
  const first = list.find((x) => x.id === origin) || packs.parent.get(origin);
  const family = list.filter((x) => x.productFamily === p.productFamily);
  const peers = p.brand
    ? [
        ...new Set([
          ...family,
          ...list.filter(
            (x) =>
              x.brand === p.brand &&
              x.category === p.category &&
              x.family === p.family,
          ),
        ]),
      ]
    : family;
  const fields = [
    ["variant", "Variante", "variant"],
    ["format", "Formato", "format"],
    ["packaging", "Envase", "packaging"],
  ];
  return (
    <section className="choices">
      <strong>
        {[
          p.brand,
          p.category,
          p.family,
          selected.commercialPresentation,
          "Código " + selected.id,
          selected.barcode,
        ]
          .filter(Boolean)
          .join(" · ")}
      </strong>
      {choices.length > 0 && (
        <PackChoices {...{ p, selected, choices, money, select }} />
      )}
      <div>
        {fields.map(([key, title, event]) => {
          const options = new Map();
          const variant = key === "variant";
          const score = (x) =>
            (x.id === p.id ? 100 : 0) +
            (x.id === origin ? 50 : 0) +
            (x.format === p.format ? 16 : 0) +
            (x.flavor === p.flavor ? 8 : 0) +
            (x.presentation === p.presentation ? 4 : 0) +
            (x.packaging === p.packaging ? 2 : 0) +
            (x.unitsPerPack === p.unitsPerPack ? 1 : 0);
          for (const x of (key === "variant"
            ? peers
            : key === "format"
              ? family
              : peers.filter(
                  (x) =>
                    x.variant === p.variant &&
                    x.flavor === p.flavor &&
                    x.format === p.format,
                )
          )
            .slice()
            .sort((a, b) =>
              variant
                ? score(b) - score(a)
                : Number(b.productFamily === p.productFamily) -
                  Number(a.productFamily === p.productFamily),
            )) {
            if ((x[key] || variant) && !options.has(x[key]))
              options.set(x[key], x);
          }
          if (
            (choices.length && options.size === 1 && p[key]) ||
            !options.size ||
            (variant && options.size === 1 && !p.variant)
          )
            return null;
          return (
            <label key={key}>
              {choices.length && key === "format" ? "Tama\u00f1o" : title}
              <select
                value={p[key]}
                onChange={(e) => {
                  const x = options.get(e.target.value);
                  productEvent("product_" + event + "_selected", x, "detail");
                  select(x);
                }}
              >
                {!variant && !p[key] && (
                  <option disabled value="">
                    Sin especificar
                  </option>
                )}
                {[...options.keys()].map((v) => (
                  <option key={v} value={v}>
                    {v ? v[0].toUpperCase() + v.slice(1) : "Original"}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
      {first && first.id !== p.id && (
        <div>
          <button onClick={() => select(first)}>← Volver a {first.name}</button>
        </div>
      )}
      {!choices.length && family.length > 1 && (
        <div>
          {family.map((x) => (
            <button
              key={x.id}
              disabled={p.id === x.id}
              onClick={() => {
                productEvent("product_format_selected", x, "detail");
                select(x);
              }}
            >
              {x.format || x.name} · #{x.id}
            </button>
          ))}
        </div>
      )}
      <details>
        <summary>Productos relacionados</summary>
        {related(p, list)
          .slice(0, 8)
          .map((x) => (
            <button
              key={x.id}
              onClick={() => {
                productEvent("related_product_clicked", x, "detail");
                select(x);
              }}
            >
              {x.name}
            </button>
          ))}
      </details>
    </section>
  );
}

export function PackChoices({
  p,
  selected,
  choices,
  money,
  select,
  source = "detail",
}) {
  return (
    <div className="packChoices" role="group" aria-label="Formato de compra">
      <b>Elige tu formato</b>
      {[{ p, kind: "Unidad" }, ...choices].map(({ p: item, kind, count }) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={selected.id === item.id}
          onClick={() => {
            productEvent("product_format_selected", item, source);
            select(item);
          }}
        >
          {item.id === p.id ? kind : count ? kind + " × " + count : item.name} ·{" "}
          {item.price > 0 ? money(item.price) : "Consultar"}
          {choices.filter((r) => r.kind === kind && r.count === count).length >
            1 && " #" + item.id}
        </button>
      ))}
    </div>
  );
}
