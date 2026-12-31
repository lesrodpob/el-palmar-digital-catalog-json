import { read, write } from "../catalog.js";
import React, { useState } from "react";
import { LayoutGrid, List, Tags, SlidersHorizontal } from "lucide-react";
import "./browse.css";

export const views = {
  vitrina: ["Vitrina", LayoutGrid],
  marcas: ["Marcas", Tags],
  lista: ["Lista", List],
};
const viewKey = "palmar:categoryView:v1";
export function useCategoryView() {
  const [mode, setMode] = useState(() => {
    const saved = read(viewKey);
    return typeof saved === "string" && Object.hasOwn(views, saved)
      ? saved
      : "vitrina";
  });
  function change(id) {
    if (!Object.hasOwn(views, id)) return;
    setMode(id);
    write(viewKey, id);
  }
  React.useEffect(() => {
    if (!import.meta.env.DEV) return;
    function previewLink() {
      const id = location.hash.slice(1);
      if (Object.hasOwn(views, id)) {
        setMode(id);
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      }
    }
    previewLink();
    window.addEventListener("hashchange", previewLink);
    return () => window.removeEventListener("hashchange", previewLink);
  }, []);
  return [mode, change];
}
export function Browse({
  mode,
  change,
  title,
  families,
  family,
  choose,
  filters,
  options,
  fields,
  filter,
  count,
  reset,
  sort,
  order,
}) {
  const [open, setOpen] = useState(false);
  const active = Object.entries(filters).filter(([, v]) => v);
  const brands = mode === "marcas" && options.brand.length > 0;
  const shortcuts = brands ? options.brand : families;
  const selected = brands ? filters.brand : family === "ALL" ? "" : family;
  return (
    <div className="browse">
      <header>
        <h2>
          {title} <small aria-live="polite">{count} productos</small>
        </h2>
        <div
          className="viewSwitch"
          role="group"
          aria-label="Vista de productos"
        >
          {Object.entries(views).map(([id, [label, Icon]]) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => change(id)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </header>
      {shortcuts.length > 0 && (
        <div
          className="shortcuts"
          role="group"
          aria-label={brands ? "Marcas" : "Familias"}
        >
          {["", ...shortcuts].map((v) => (
            <button
              key={v}
              aria-pressed={v === selected}
              onClick={() => (brands ? filter("brand", v) : choose(v || "ALL"))}
            >
              {v.toLocaleLowerCase("es") ||
                (brands ? "Todas las marcas" : "Todas las familias")}
            </button>
          ))}
        </div>
      )}
      <div className="browseActions">
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal size={16} />
          Filtros
        </button>
        <select
          id="catalog-sort-select"
          aria-label="Ordenar productos"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="DEFAULT">Ordenar por</option>
          <option value="BEST_SELLERS">Más vendidos</option>
          <option value="PRICE_ASC">Menor precio</option>
          <option value="PRICE_DESC">Mayor precio</option>
          <option value="NAME">Nombre A–Z</option>
        </select>
        {family !== "ALL" && (
          <button onClick={() => choose("ALL")}>{family} ×</button>
        )}
        {active.map(([k, v]) => (
          <button key={k} onClick={() => filter(k, "")}>
            {v} ×
          </button>
        ))}
        {(family !== "ALL" || active.length > 0) && (
          <button onClick={reset}>Limpiar</button>
        )}
      </div>
      {open && (
        <div className="browseFilters">
          {families.length > 0 && (
            <select
              aria-label="Familia"
              value={family}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="ALL">Todas las familias</option>
              {families.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
          {Object.entries(options).map(
            ([k, values]) =>
              values.length > 0 && (
                <select
                  key={k}
                  aria-label={fields[k]}
                  value={filters[k]}
                  onChange={(e) => filter(k, e.target.value)}
                >
                  <option value="">{fields[k]}</option>
                  {values.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ),
          )}
        </div>
      )}
    </div>
  );
}
