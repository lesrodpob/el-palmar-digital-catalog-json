import promoSheet from "./preview/promos-palmar.png";
import React, { useState, useEffect } from "react";
import {
  Beer,
  Wine,
  Martini,
  CupSoda,
  Snowflake,
  Package,
  Bell,
  GlassWater,
  Milk,
  Grape,
  Citrus,
  Apple,
  SprayCan,
} from "lucide-react";
import { resolveProductImage, cacheImageMetadata } from "./images.js";
const themes = [
  [/WHISKY/, GlassWater, "#88501b"],
  [/RON\b/, GlassWater, "#80412d"],
  [/VODKA/, Milk, "#375783"],
  [/VINO/, Grape, "#832e52"],
  [/ESPUMANTE/, Wine, "#806022"],
  [/LICOR/, Martini, "#354874"],
  [/CERVEZA/, Beer, "#95510d"],
  [/AGUA/, GlassWater, "#18758c"],
  [/JUGO/, Citrus, "#a04416"],
  [/BEBIDA/, CupSoda, "#11665d"],
  [/CONGELADO/, Snowflake, "#28648d"],
  [/LIMPIEZA/, SprayCan, "#206557"],
  [/ALIMENTO|ABARROTE/, Apple, "#577123"],
];
export function Artwork({ p, categoryOnly }) {
  const [, Icon, color] = themes.find(([re]) =>
    re.test(p.family + " " + p.category),
  ) || [null, Package, "#275444"];
  return (
    <div className="artwork" style={{ "--ink": color }}>
      <Bell className="watermark" aria-hidden size={146} />
      <Icon size={38} strokeWidth={1.4} />
      <b>
        {categoryOnly
          ? p.category
          : p.brand || p.displayName.split(" ").slice(0, 2).join(" ")}
      </b>
      <small>
        {[p.variant || p.flavor, p.format, p.commercialPresentation]
          .filter(Boolean)
          .join(" · ")}
      </small>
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
        <Artwork p={p} categoryOnly={img.type === "category"} />
      )}
    </div>
  );
}
