import {
  existsSync,
  readFileSync,
  renameSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join, resolve } from "node:path";
export const privateRoot = resolve(".palmar-photos");
export function loadState(dir = privateRoot) {
  const file = join(dir, "registry.json");
  return existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : { pending: [], approved: {}, history: [], revision: 0 };
}
export function saveState(state, dir = privateRoot) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "registry.json");
  writeFileSync(path + ".tmp", JSON.stringify(state));
  renameSync(path + ".tmp", path);
}
export function fileName(hash, size) {
  if (!/^[a-f0-9]{64}$/.test(hash) || ![400, 800].includes(size))
    throw Error("Archivo inválido");
  return hash + "-" + size + ".webp";
}
export function publicImages(state, dir = privateRoot) {
  const images = {},
    assets = new Map();
  for (const [id, photo] of Object.entries(state.approved)) {
    const paths = [400, 800].map((size) => fileName(photo.hash, size));
    for (const file of paths) {
      const path = join(dir, file);
      if (!existsSync(path))
        throw Error(
          "Falta la foto aprobada para #" +
            id +
            ". Recupera la carpeta .palmar-photos.",
        );
      assets.set("/fotos/" + file, path);
    }
    images[id] = {
      approved: true,
      barcode: photo.barcode,
      url: "/fotos/" + paths[1],
      thumb: "/fotos/" + paths[0],
    };
  }
  return { images, assets };
}
export function photoPlugin(assets) {
  return {
    name: "palmar-approved-photos",
    generateBundle() {
      for (const [url, path] of assets)
        this.emitFile({
          type: "asset",
          fileName: url.slice(1),
          source: readFileSync(path),
        });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = assets.get(req.url?.split("?")[0]);
        if (!file) return next();
        res.setHeader("Content-Type", "image/webp");
        res.end(readFileSync(file));
      });
    },
  };
}
