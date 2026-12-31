import { readFileSync, existsSync } from "node:fs";
import { defineConfig } from "vite";
import { loadState, publicImages, photoPlugin } from "./photos/registry.js";
const file = "catalog.local.json";
const rules = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
import XLSX from "xlsx";
// El despliegue usa solo el orden de los productos, sin los informes de ventas.
const rankings = JSON.parse(readFileSync("src/rankings.json", "utf8"));
for (const group of [
  "VINOS",
  "BEBIDAS",
  "LICORES",
  "CERVEZAS",
  "ESPUMANTES",
  "DESTACADOS",
  "CONGELADOS",
]) {
  const path =
    "reports/best_sellers_" +
    (group === "VINOS" ? "wines" : group.toLowerCase()) +
    ".xlsx";
  if (!existsSync(path)) continue;
  const book = XLSX.read(readFileSync(path), { type: "buffer" });
  const totals = new Map();
  for (const row of XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], {
    range: 1,
  })) {
    const key = String(row["Código Barra"] ?? "")
      .replace(/\.0$/, "")
      .replace(/[\s-]/g, "");
    const qty = Number(row["Cantidad Vendida"]);
    if (key && qty > 0) totals.set(key, (totals.get(key) || 0) + qty);
  }
  rankings[group] = [...totals.keys()].sort(
    (a, b) => totals.get(b) - totals.get(a),
  );
}
rules.rankings = rankings;
const { images, assets } = publicImages(loadState());
rules.managed = images;
export default defineConfig({
  plugins: [photoPlugin(assets)],
  define: { __CATALOG_RULES__: JSON.stringify(rules) },
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/catalog.local.json",
        "**/reports/**",
        "**/.palmar-photos/**",
        "**/qa-output/**",
        "**/photos/**",
      ],
    },
  },
});
