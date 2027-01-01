const offers = {
  1716: { kg: 1, minimum: 50, price: 500 },
  1717: { kg: 2, minimum: 30, price: 900 },
};

export function iceOffer(item) {
  return offers[item.id] ?? null;
}

export function sellingPrice(item) {
  const offer = iceOffer(item);
  if (offer && item.quantity >= offer.minimum)
    return Math.min(item.price, offer.price);
  // El frappé mantiene su descuento anterior, por separado.
  if (String(item.id) === "1718" && item.quantity >= 50)
    return Math.max(0, item.price - 100);
  return item.price;
}
