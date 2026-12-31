import React from "react";
import sheet from "./acuarela.png";

// Centros de las ilustraciones de la última fila de la lámina original.
const centers = {
  BEBIDAS: 369,
  VINOS: 610,
  ESPUMANTES: 841,
  LICORES: 1068,
  CERVEZAS: 1304,
  CONGELADOS: 1550,
};

export function CategoryArt({ category, className = "categoryArt" }) {
  return (
    <svg
      className={className}
      viewBox={`${centers[category] - 100} 742 200 200`}
      aria-hidden="true"
    >
      <circle cx={centers[category]} cy="842" r="100" fill="#fff7e6" />
      <image
        href={sheet}
        width="1672"
        height="941"
        style={{ clipPath: `circle(89px at ${centers[category]}px 842px)` }}
      />
    </svg>
  );
}
