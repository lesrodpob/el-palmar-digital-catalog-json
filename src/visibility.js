export const groupMap = {
  VINOS: ["VINOS"],
  ESPUMANTES: ["ESPUMANTES"],
  LICORES: ["LICORES"],
  CERVEZAS: ["CERVEZAS"],
  BEBIDAS: ["BEBIDAS NO ALCOHOLICAS"],
  CONGELADOS: ["CONGELADOS"],
  DESTACADOS: ["DESTACADOS"],
};

// Cajas y displays se muestran como disponibles aunque el stock del sistema sea negativo.
export function isCajaDisplay(product) {
  const name = String(product?.name || "")
    .trim()
    .toUpperCase();
  return name.startsWith("CAJA") || name.startsWith("DISPLAY");
}

export function effectiveStock(product) {
  return isCajaDisplay(product)
    ? Number.MAX_SAFE_INTEGER
    : Math.max(0, Math.floor(Number(product?.stock) || 0));
}

export function isVisible(p) {
  return (
    Object.values(groupMap).some((group) => group.includes(p.category)) &&
    effectiveStock(p) > 0
  );
}
