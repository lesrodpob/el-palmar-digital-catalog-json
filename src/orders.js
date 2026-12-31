import { isVisible, effectiveStock } from "./visibility.js";
// Configuración de promociones que permiten combinar sabores/productos.
// Para agregar otra promoción en el futuro, basta con sumar una entrada aquí.
const PROMOTION_CONFIGS = [
  {
    id: "KANTAL_GIN",
    title: "Promo Gin Kantal",
    minUnits: 6,
    options: [
      { label: "Tropical Gin", match: /tropical\s+gin/i },
      { label: "Gin & Berries", match: /gin\s*(?:&|y)\s*berries|berries/i },
    ],
  },
];

export function getPromotionConfig(product) {
  if (!product) return null;
  const name = String(product.name || "");
  return (
    PROMOTION_CONFIGS.find((config) =>
      config.id === "KANTAL_GIN" ? /promo\s+gin\s+kantal/i.test(name) : false,
    ) || null
  );
}

export function getPromotionOptions(config, products) {
  if (!config) return [];

  return config.options.map((option) => {
    const product = products.find(
      (p) => /\bkantal\b/i.test(p.name) && option.match.test(p.name),
    );
    return { ...option, product: product || null };
  });
}

export const validQuantity = (n) => Number.isSafeInteger(n) && n > 0;
export function reference(p) {
  return { id: p.productId, barcode: p.barcode, name: p.name };
}
export function snapshot(items) {
  return {
    time: Date.now(),
    lines: items.map((item) => ({
      ...reference(item),
      quantity: item.quantity,
      price: item.price,
      ...(item.isPromotion
        ? {
            promo: item.promotionId,
            options: item.promotionSelections.map((x) => ({
              id: x.id,
              quantity: x.quantity,
              label: x.label,
            })),
          }
        : {}),
    })),
  };
}
export function sameProduct(saved, p) {
  return (
    !!p &&
    saved.id === p.id &&
    (saved.barcode ? saved.barcode === p.barcode : saved.name === p.name)
  );
}
export function reviewOrder(lines, products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const seen = new Set();
  return lines.map((line) => {
    const p = byId.get(line.id);
    const omit = (reason) => ({ line, reason });
    if (!sameProduct(line, p) || !isVisible(p)) return omit("Ya no disponible");
    if (!(p.price > 0)) return omit("Precio por confirmar");
    if (!validQuantity(line.quantity) || seen.has(line.id))
      return omit("Revisar cantidad");
    seen.add(line.id);
    const stock = effectiveStock(p);
    const quantity = Math.min(stock, line.quantity);
    const item = { ...p, stock, quantity };
    const config = getPromotionConfig(p);
    if (config || line.promo) {
      const unavailable = () => omit("Vuelve a elegir la promoción");
      if (
        !config ||
        config.id !== line.promo ||
        quantity !== line.quantity ||
        quantity < config.minUnits ||
        !Array.isArray(line.options)
      )
        return unavailable();
      const options = getPromotionOptions(config, products);
      const selections = [];
      for (const opt of line.options) {
        const product = options.find((o) => o.label === opt?.label)?.product;
        if (
          !product ||
          product.id !== opt.id ||
          selections.some((x) => x.id === opt.id) ||
          !validQuantity(opt.quantity) ||
          opt.quantity > effectiveStock(product)
        )
          return unavailable();
        selections.push({ ...opt, name: product.name });
      }
      if (selections.reduce((n, x) => n + x.quantity, 0) !== quantity)
        return unavailable();
      Object.assign(item, {
        isPromotion: true,
        id: "promo-" + config.id,
        promotionId: config.id,
        promotionName: config.title,
        promotionSelections: selections,
      });
    }
    return { line, item };
  });
}
