import React, { useEffect, useState } from "react";
import {
  Palette,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Bell,
} from "lucide-react";
import { defaults, storefront, PhotoTiles } from "../Storefront.jsx";

const colors = {
  salvia: ["Salvia", "#aec8b3", "#f5e4c2"],
  avena: ["Avena", "#e9d8b8", "#9cb69d"],
  bruma: ["Bruma", "#a7c8c4", "#f6ecd3"],
  verde: ["Bosque", "#103f32", "#f3cf81"],
  vino: ["Carmín", "#662036", "#ffce95"],
  azul: ["Pacífico", "#12365b", "#90e0d1"],
  arcilla: ["Terracota", "#883c28", "#ffd68d"],
};
const deliveryStyles = {
  ficha: "Ficha ilustrada",
  panel: "Panel lateral",
  breve: "Tarjeta compacta",
  circulo: "Circular original",
};
const banners = {
  mesa: "Nuestra bodega",
  panorama: "Panorama · Texto a la izquierda",
  centro: "Centro · Texto centrado",
  valle: "Valle de Limache",
  ruta: "Ruta de reparto",
  original: "Paisaje original",
  editorial: "Portada editorial",
  explorar: "Explorar por categoría",
  mosaico: "Vitrina de categorías",
  galeria: "Galería deslizable",
};
const navigation = {
  lateral: "Barra lateral",
  superior: "Pestañas superiores",
  menu: "Menú desplegable",
};
const presets = {
  palmar: ["Bodega verde", "verde", "editorial", "superior", "ficha"],
  mesa: [
    "Nuestra bodega",
    defaults.color,
    "mesa",
    defaults.layout,
    defaults.delivery,
  ],
  explorar: ["Explorar", "avena", "explorar", "superior", "ficha"],
  panorama: ["Panorama", "avena", "panorama", "superior", "ficha"],
  centro: ["Centro", "avena", "centro", "superior", "ficha"],
  valle: ["El valle", "avena", "valle", "superior", "ficha"],
  ruta: ["La ruta", "bruma", "ruta", "superior", "breve"],
  actual: ["Actual", "verde", "original", "lateral", "circulo"],
  bodega: ["La bodega", "vino", "editorial", "superior", "circulo"],
  costa: ["Costa", "azul", "mosaico", "menu", "circulo"],
  mercado: ["Mercado", "arcilla", "galeria", "superior", "circulo"],
};
const displays = {
  auto: "Adaptable",
  carrusel: "Carrusel",
  fila: "Fila deslizable",
  grilla: "Cuadrícula",
};
function parseStyle(value) {
  if (Object.hasOwn(displays, value)) return { ...defaults, featured: value };
  const [
    color,
    banner,
    layout,
    delivery = "circulo",
    featured = defaults.featured,
  ] = Object.hasOwn(presets, value)
    ? presets[value].slice(1)
    : value.split(".");
  if (
    Object.hasOwn(colors, color) &&
    Object.hasOwn(banners, banner) &&
    Object.hasOwn(navigation, layout) &&
    Object.hasOwn(deliveryStyles, delivery) &&
    Object.hasOwn(displays, featured)
  )
    return { color, banner, layout, delivery, featured };
}
function initialStyle() {
  const hash = location.hash.slice(1);
  return parseStyle(hash) || { ...defaults };
}
function Banner({ type, category, browse, groups }) {
  const [slide, setSlide] = useState(0);
  const [touch, setTouch] = useState(null);
  const slides = groups.slice(1);
  const item = slides[slide];
  const move = (n) => setSlide((i) => (i + n + slides.length) % slides.length);
  const path = (key) => "/category-banners/" + key.toLowerCase() + ".png";
  if (type === "editorial")
    return (
      <section className="concept cover">
        <div className="coverCopy">
          <Bell
            className="coverBell"
            aria-hidden="true"
            size={240}
            strokeWidth={1}
          />
          <span>EL PALMAR &nbsp; / &nbsp; LIMACHE</span>
          <h2>
            Tu próxima compra
            <br />
            <i>empieza aquí.</i>
          </h2>
          <p>
            Explora nuestras marcas y formatos. Arma tu pedido y cotiza por
            WhatsApp.
          </p>
          <button onClick={browse}>
            Ver productos <ArrowRight size={18} />
          </button>
        </div>
        <div
          className="coverArt"
          style={{ backgroundImage: "url(" + path("DESTACADOS") + ")" }}
          role="img"
          aria-label="Selección de bebidas y licores de El Palmar"
        />
      </section>
    );
  if (type === "mosaico") return <PhotoTiles {...{ type, category, groups }} />;
  return (
    <section className="concept gallery" aria-label="Galería de categorías">
      <button
        className="galleryImage"
        onTouchStart={(e) => setTouch(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch;
          if (touch !== null && Math.abs(dx) > 50) {
            move(dx < 0 ? 1 : -1);
            e.preventDefault();
          }
          setTouch(null);
        }}
        onClick={() => category(item.key)}
      >
        <img key={item.key} src={path(item.key)} alt={"Ver " + item.label} />
      </button>
      <div className="slideBar">
        <button onClick={() => move(-1)} aria-label="Banner anterior">
          <ChevronLeft />
        </button>
        <div>
          {slides.map(({ label, key }, i) => (
            <button
              key={key}
              onClick={() => setSlide(i)}
              aria-label={"Mostrar " + label}
              aria-pressed={i === slide}
            />
          ))}
        </div>
        <button onClick={() => move(1)} aria-label="Banner siguiente">
          <ChevronRight />
        </button>
        <button
          className="slideLink"
          onClick={() => category(item.key)}
          aria-live="polite"
        >
          Ver {item.label.toLowerCase()} <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}
export function Studio({ Catalog }) {
  const [selection, set] = useState(initialStyle);
  const [open, toggle] = useState(false);
  const { color, banner, layout, delivery, featured } = selection;
  const code = [color, banner, layout, delivery].join(".");
  const preset = Object.keys(presets).find(
    (key) => presets[key].slice(1).join(".") === code,
  );
  function select(next) {
    set(next);
    const id = [
      next.color,
      next.banner,
      next.layout,
      next.delivery,
      next.featured,
    ].join(".");
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + "#" + id,
    );
  }
  useEffect(() => {
    const change = () => {
      if (parseStyle(location.hash.slice(1))) set(initialStyle());
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.palette = color;
  }, [color]);
  const controls = open && (
    <section className="studio" aria-label="Diseño local">
      <div className="studioInner">
        <div className="conceptRow">
          <strong>Vista local</strong>
          {Object.entries(presets).map(([key, [name]]) => (
            <button
              key={key}
              aria-pressed={key === preset}
              onClick={() => select(parseStyle(key))}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="mix">
          <div className="swatches">
            {Object.entries(colors).map(([key, [label, primary, accent]]) => (
              <button
                key={key}
                onClick={() => select({ ...selection, color: key })}
                title={label}
                aria-label={label}
                aria-pressed={key === color}
                style={{
                  background:
                    "linear-gradient(125deg," +
                    primary +
                    " 67%," +
                    accent +
                    " 67%)",
                }}
              >
                {key === color && <Check size={15} />}
              </button>
            ))}
            <span>{colors[color][0]}</span>
          </div>
          <label>
            Banner
            <select
              value={banner}
              onChange={(e) => select({ ...selection, banner: e.target.value })}
            >
              {Object.entries(banners).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <label>
            Despachos y pagos
            <select
              value={delivery}
              onChange={(e) =>
                select({ ...selection, delivery: e.target.value })
              }
            >
              {Object.entries(deliveryStyles).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Destacados
            <select
              value={featured}
              onChange={(e) =>
                select({ ...selection, featured: e.target.value })
              }
            >
              {Object.entries(displays).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Navegación
            <select
              value={layout}
              onChange={(e) => select({ ...selection, layout: e.target.value })}
            >
              {Object.entries(navigation).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </section>
  );
  const preview = {
    ...storefront(selection),

    controls,
    toggle: (
      <button
        className="designTrigger"
        aria-label="Diseño"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Palette size={19} />
        Diseño
      </button>
    ),
    ...(["editorial", "mosaico", "galeria"].includes(banner)
      ? { banner: (props) => <Banner key={banner} type={banner} {...props} /> }
      : {}),
  };
  return <Catalog preview={preview} />;
}
