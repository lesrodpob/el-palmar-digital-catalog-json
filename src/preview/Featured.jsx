import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import "./featured.css";

export function Featured(props) {
  return props.mode === "auto" ? (
    <Selection {...props} />
  ) : (
    <Classic {...props} />
  );
}
function Classic({ items, mode, Card, add, open }) {
  const list = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const strip = mode === "fila" && !expanded;
  const cards = strip || expanded ? items : items.slice(0, 4);
  function advance(direction) {
    const el = list.current;
    const step = el.firstElementChild.offsetWidth + 14;
    el.scrollBy({
      left: direction * step * Math.max(1, Math.round(el.clientWidth / step)),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section className={"featuredPreview"} aria-label="Productos destacados">
      <header>
        <h2>Productos destacados</h2>
        {strip && (
          <>
            <button
              onClick={() => advance(-1)}
              aria-label="Destacados anteriores"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => advance(1)}
              aria-label="Siguientes destacados"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
        {items.length > 4 && (
          <button
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Ver menos" : "Ver todos (" + items.length + ")"}
          </button>
        )}
      </header>
      <div className={strip ? "featuredStrip" : "featuredGrid"} ref={list}>
        {cards.map((item, i) => (
          <Card
            key={item.id}
            product={item}
            onAdd={add}
            onImageClick={open}
            promo
            position={i + 1}
          />
        ))}
      </div>
    </section>
  );
}

const filters = [
  ["Bebidas", /AGUA|BEBIDA|JUGO/],
  ["Vinos", /VINO|ANDICA|PIPE[NÑ]O/],
  ["Espumantes", /ESPUMANTE/],
  ["Licores", /LICOR|WHISKY|PISCO|\bRON\b|VODKA|GIN\b/],
  ["Cervezas", /CERVEZA|HEINEKEN/],
  ["Congelados", /HIELO|HAMBURGUESA|CONGELADO|HELADO/],
];
function group(p) {
  const key = p.category === "DESTACADOS" ? p.family : p.category;
  const find = (text) =>
    filters
      .map(([label, re]) => ({
        label,
        at: (text || "").toUpperCase().search(re),
      }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at)[0]?.label;
  return find(key) || find(p.name) || "Otros";
}
function Selection({ items, Card, add, open }) {
  const [filter, choose] = useState("Todos");
  const [offset, seek] = useState(0);
  const [expanded, expand] = useState(false);
  const [play, setPlay] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, setHover] = useState(false);
  const area = useRef(null),
    touch = useRef(null);
  const labels = ["Todos", ...filters.map(([label]) => label), "Otros"].filter(
    (label) => label === "Todos" || items.some((p) => group(p) === label),
  );
  const current = labels.includes(filter) ? filter : "Todos";
  const products =
    current === "Todos" ? items : items.filter((p) => group(p) === current);
  const count = products.length;
  const index = offset % count;
  const visible = expanded
    ? products
    : Array.from(
        { length: Math.min(4, count) },
        (_, i) => products[(index + i) % count],
      );
  useEffect(() => {
    if (!play || expanded || hover || count < 2) return;
    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting)
        timer = setInterval(() => {
          if (!document.hidden) seek((i) => (i + 1) % count);
        }, 7000);
    });
    observer.observe(area.current);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [count, play, expanded, hover]);
  function move(delta) {
    setPlay(false);
    seek((index + delta + count) % count);
  }
  return (
    <section
      className="featuredPreview picks selection"
      aria-label="Productos destacados"
      ref={area}
    >
      <header>
        <h2>
          Selección <i>El Palmar</i>
        </h2>
        {count > 4 && (
          <button
            aria-expanded={expanded}
            onClick={() => {
              expand(!expanded);
              seek(0);
            }}
          >
            {expanded ? "Ver menos" : "Ver todos (" + count + ")"}
          </button>
        )}
        {!expanded && count > 1 && (
          <>
            <button aria-label="Destacados anteriores" onClick={() => move(-1)}>
              <ChevronLeft size={19} />
            </button>
            <button
              aria-label={play ? "Pausar destacados" : "Reproducir destacados"}
              onClick={() => setPlay(!play)}
            >
              {play ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button aria-label="Siguientes destacados" onClick={() => move(1)}>
              <ChevronRight size={19} />
            </button>
          </>
        )}
      </header>
      <nav aria-label="Filtrar destacados">
        {labels.map((label) => (
          <button
            key={label}
            aria-pressed={current === label}
            onClick={() => {
              choose(label);
              seek(0);
              expand(false);
              setPlay(false);
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <div
        className={expanded ? "featuredGrid" : "showcase"}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setPlay(false)}
        onTouchStart={(e) => {
          touch.current = e.touches[0];
        }}
        onTouchEnd={(e) => {
          if (!touch.current || expanded) return;
          const end = e.changedTouches[0],
            dx = end.clientX - touch.current.clientX;
          if (
            Math.abs(dx) > 50 &&
            Math.abs(dx) > Math.abs(end.clientY - touch.current.clientY)
          )
            move(dx < 0 ? 1 : -1);
        }}
      >
        {visible.map((p) => (
          <Card
            key={p.id}
            product={p}
            onAdd={add}
            onImageClick={open}
            promo
            position={items.indexOf(p) + 1}
          />
        ))}
      </div>
      {!expanded && count > 1 && (
        <div className="selectionProgress">
          {index + 1} / {count}
          <progress
            value={index + 1}
            max={count}
            aria-label="Posición del destacado"
          />
        </div>
      )}
    </section>
  );
}
