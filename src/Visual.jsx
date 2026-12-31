import promoSheet from "./preview/promos-palmar.png";
import React, { useState, useEffect } from "react";
import { Package } from "lucide-react";
import { CategoryArt } from "./preview/MesaProducts.jsx";
import { resolveProductImage, cacheImageMetadata } from "./images.js";
const themes = [
  [/ESPUMANTE/, "ESPUMANTES", "#896124"],
  [/VINO|ANDICA/, "VINOS", "#833f53"],
  [/CERVEZA|HEINEKEN/, "CERVEZAS", "#88501b"],
  [/WHISKY|PISCO|LICOR|VODKA|RON\b/, "LICORES", "#694537"],
  [/AGUA|JUGO|BEBIDA/, "BEBIDAS", "#206454"],
  [/CONGELADO|HIELO|HAMBURGUESA/, "CONGELADOS", "#28648d"],
];
export function Artwork({ p }) {
  const [, category, color] =
    themes.find(([re]) => re.test(p.category)) ||
    themes.find(([re]) => re.test(p.family)) ||
    themes.find(([re]) => re.test(p.name.toUpperCase())) ||
    [null, null, "#304e3f"];
  const name =
    p.brand ||
    p.name
      .replace(/^(?:CAJA|DISPLAY|PACK|PROMO)\s+/i, "")
      .split(" ")
      .slice(0, 2)
      .join(" ");
  return (
    <div className="artwork sketch" style={{ "--ink": color }}>
      {category ? (
        <CategoryArt category={category} className="sketchIcon" />
      ) : (
        <Package className="sketchIcon" strokeWidth={1} />
      )}
      <b>{name}</b>
      <small>Referencial</small>
    </div>
  );
}
// Precio impreso y origen de cada pieza de 210 px en la captura de promociones.
const promos = {
  5424: [17990, 42, 119],
  3576: [2000, 943, 119],
  55: [10900, 42, 393],
  4243: [15800, 943, 393],
};
export function Visual({ p, zoom = 1, onResolve, promo }) {
  const tile = promo && promos[p.id];
  const [failed, setFailed] = useState([]);
  const img = resolveProductImage(p, failed);
  useEffect(() => {
    setFailed([]);
  }, [p.raw]);
  useEffect(() => {
    if (!img.url) {
      cacheImageMetadata(p, img, "generated");
      onResolve?.(img);
    }
  }, [p.id, img.url]);
  return (
    <div className="visual" style={{ transform: "scale(" + zoom + ")" }}>
      {img.url ? (
        <>
          <img
            key={img.url}
            alt={p.name}
            loading="lazy"
            src={img.url}
            srcSet={
              img.source === "managed" && img.thumb
                ? img.thumb + " 400w, " + img.url + " 800w"
                : undefined
            }
            sizes="auto, 400px"
            onLoad={() => {
              cacheImageMetadata(p, img, "valid");
              onResolve?.(img);
            }}
            onError={() => {
              cacheImageMetadata(p, img, "error");
              setFailed((old) => [...old, img.url]);
            }}
          />
          {img.type === "brand" && <small>Marca · Referencial</small>}
        </>
      ) : tile && tile[0] === p.price ? (
        <svg
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            inset: 0,
          }}
          aria-label={p.name}
          role="img"
          viewBox={[tile[1], tile[2], 210, 210].join(" ")}
        >
          <image href={promoSheet} width="1854" height="687" />
        </svg>
      ) : (
        <Artwork p={p} />
      )}
    </div>
  );
}
