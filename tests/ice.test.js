import { test } from "node:test";
import assert from "node:assert/strict";
import { sellingPrice } from "../src/ice.js";
test("Ice volume pricing applies to every bag at each independent threshold", () => {
  for (const [id, price, min, discounted] of [
    ["1716", 800, 50, 500],
    ["1717", 1200, 30, 900],
  ]) {
    assert.equal(sellingPrice({ id, price, quantity: min - 1 }), price);
    for (const quantity of [min, min + 1])
      assert.equal(sellingPrice({ id, price, quantity }), discounted);
  }
  assert.equal(sellingPrice({ id: "1718", quantity: 50, price: 800 }), 700);
  assert.equal(sellingPrice({ id: "53", quantity: 50, price: 9000 }), 9000);
});
