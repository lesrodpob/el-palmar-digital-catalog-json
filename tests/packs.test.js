import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeProducts } from "../src/model.js";
import { packIndex } from "../src/packs.js";
import { rank } from "../src/search.js";
function rows(names) {
  return normalizeProducts(
    names.map((nombre, i) => ({
      id: i + 1,
      nombre,
      categoria: "CERVEZAS",
      precio: (i + 1) * 1000,
      stock: 5,
    })),
  );
}
test("packs retain their own IDs and prices while search returns the unit", () => {
  const { cards, choices } = packIndex(
    rows([
      "CRISTAL LATA 470 CC",
      "DISPLAY CERVEZA CRISTAL 470CC X 6 UN.",
      "PACK CRISTAL LATA 470 X 12 UNIDADES",
      "CAJA CRISTAL LATA 470 CC X 24 UNI.",
    ]),
  );
  assert.equal(cards.length, 1);
  assert.deepEqual(
    choices.get("1").map((r) => [r.count, r.p.id, r.p.price]),
    [
      [6, "2", 2000],
      [12, "3", 3000],
      [24, "4", 4000],
    ],
  );
  assert.equal(rank(cards, "pack cristal 12")[0].id, "1");
});
test("unmatched, ambiguous, mixed, and different variants stay separate", () => {
  const items = rows([
    "CRISTAL LATA 470 CC",
    "CRISTAL LATA 470 CC",
    "PACK CRISTAL LATA 470 X 6",
    "CAJA CRISTAL CERO LATA 470 X 6",
    "PACK CRISTAL BOTELLIN 470 X 6",
    "PACK CRISTAL LATA 350 X 12",
    "PACK CRISTAL LATA 470 X 6 + VASO",
  ]);
  assert.equal(packIndex(items).cards.length, items.length);
  for (const item of items.slice(3))
    assert.equal(packIndex([items[0], item]).cards.length, 2);
});
