import { WhatsAppIcon } from "./WhatsAppIcon.jsx";
import { CategoryArt } from "./preview/MesaProducts.jsx";
import { Featured } from "./preview/Featured.jsx";
import entrance from "./preview/entrada-palmar.png";
import spirits from "./preview/local-destilados.webp";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Navigation,
} from "lucide-react";
import React, { useRef, useState, useEffect } from "react";
import { Menu, X, ArrowRight, MapPin } from "lucide-react";
import { SeasonBanner, Delivery } from "./preview/Alternatives.jsx";
import "./preview/studio.css";
import "./preview/soft.css";

export const defaults = {
  color: "avena",
  banner: "explorar",
  layout: "superior",
  delivery: "ficha",
  featured: "auto",
};

const categoryOrder = [
  "BEBIDAS",
  "VINOS",
  "ESPUMANTES",
  "LICORES",
  "CERVEZAS",
  "CONGELADOS",
];
function Categories({ layout, groups, current, go }) {
  const dialog = useRef(null);
  const strip = useRef(null);
  useEffect(() => {
    const nav = strip.current;
    const active = nav?.querySelector("[aria-current]");
    if (active)
      nav.scrollLeft =
        active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, [current, layout]);
  const goto = (key) => {
    dialog.current?.close();
    go(key);
  };
  const rank = (k) => categoryOrder.indexOf(k);
  const links = [...groups]
    .sort((a, b) => rank(a.key) - rank(b.key))
    .map(({ key, label, icon: Icon }) => (
      <button
        key={key}
        aria-current={key === current ? "page" : undefined}
        onClick={() => goto(key)}
      >
        {layout === "superior" && categoryOrder.includes(key) ? (
          <CategoryArt category={key} />
        ) : (
          <Icon size={21} />
        )}
        {label}
      </button>
    ));
  if (layout === "superior")
    return (
      <nav ref={strip} className="topTabs miniGallery" aria-label="Categorías">
        {links}
      </nav>
    );
  return (
    <div className="menuLine">
      <button onClick={() => dialog.current.showModal()}>
        <Menu size={20} />
        Categorías
      </button>
      <span>{groups.find((g) => g.key === current)?.label}</span>
      <dialog
        ref={dialog}
        aria-label="Categorías"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <section>
          <header>
            <strong>Explora por categoría</strong>
            <button
              aria-label="Cerrar menú"
              onClick={() => dialog.current.close()}
            >
              <X />
            </button>
          </header>
          <nav aria-label="Categorías">{links}</nav>
        </section>
      </dialog>
    </div>
  );
}

export function storefront({ layout, banner, delivery, featured }) {
  return {
    layout,
    featured:
      featured === "carrusel"
        ? undefined
        : (props) => <Featured key={featured} mode={featured} {...props} />,
    delivery:
      delivery !== "circulo"
        ? (props) => <Delivery type={delivery} {...props} />
        : undefined,
    navigation:
      layout !== "lateral"
        ? (props) => <Categories layout={layout} {...props} />
        : undefined,
    simpleHome: banner === "explorar",
    about: banner === "explorar" ? About : null,
    banner:
      banner === "explorar"
        ? (props) => <PhotoTiles type="explorar" {...props} />
        : ["mesa", "panorama", "centro", "valle", "ruta"].includes(banner)
          ? (props) => <SeasonBanner type={banner} {...props} />
          : undefined,
  };
}

import shopPhoto from "./preview/local-palmar.webp";
export function PhotoTiles({ type, category, groups }) {
  if (type === "explorar")
    return (
      <nav className="explorar creamTiles" aria-label="Explorar por categoría">
        <div>
          {categoryOrder.map((key) => (
            <button key={key} onClick={() => category(key)}>
              <CategoryArt category={key} />
              {groups.find((g) => g.key === key).label}
            </button>
          ))}
        </div>
      </nav>
    );
  const path = (key) => "/category-banners/" + key.toLowerCase() + ".png";
  return (
    <>
      {type === "explorar" && (
        <h2 className="exploreTitle">Explorar por categoría</h2>
      )}
      <section
        className={"concept photoTiles " + type}
        aria-label="Categorías destacadas"
      >
        {[
          "BEBIDAS",
          "LICORES",
          "CONGELADOS",
          ...(type === "explorar" ? ["VINOS", "CERVEZAS", "ESPUMANTES"] : []),
        ].map((key, i) => (
          <button key={key} onClick={() => category(key)}>
            <span
              className="scene"
              style={{ backgroundImage: "url(" + path(key) + ")" }}
            />
            <span className="photoCaption">
              <span>
                {type !== "explorar" && i === 0 && (
                  <small>SELECCIÓN EL PALMAR</small>
                )}
                {groups.find((g) => g.key === key).label}
              </span>
              <ArrowRight />
            </span>
          </button>
        ))}
      </section>
    </>
  );
}
const photos = [
  {
    src: shopPhoto, focus: "55% 40%",
    alt: "Pasillo con estanterías de vinos y refrigeradores de bebidas",
  },
  { src: spirits, focus: "50% 26%", alt: "Selección de destilados y estuches" },
  {
    src: entrance, focus: "62% 32%",

    alt: "Entrada de Distribuidora El Palmar con letreros de Pepsi y Cristal",
  },
];

function ShopGallery() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const start = useRef(null);
  const gallery = useRef(null);
  useEffect(() => {
    if (!playing) return;
    let timer;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry.isIntersecting)
          timer = setInterval(
            () => setIndex((i) => (i + 1) % photos.length),
            6000,
          );
      },
      { threshold: 0.35 },
    );
    observer.observe(gallery.current);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [playing]);
  function move(step) {
    setPlaying(false);
    setIndex((i) => (i + step + photos.length) % photos.length);
  }
  return (
    <figure
      className="shopGallery"
      ref={gallery}
      aria-label="Fotos del local"
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current;
        if (Math.abs(dx) > 48) move(dx < 0 ? 1 : -1);
      }}
    >
      {photos.map((photo, i) => photo.src === spirits ? (
        <svg key={photo.src} className="shopShelves" viewBox="0 58 1300 595"
          preserveAspectRatio="xMidYMid slice" role="img" aria-label={photo.alt}
          aria-hidden={i !== index}>
          <image href={photo.src} width="1300" height="979" />
        </svg>
      ) : (
        <img
          key={photo.src}
          src={photo.src}
          loading="lazy"
          alt={photo.alt}
          style={{ objectPosition: photo.focus }}
          aria-hidden={i !== index}
        />
      ))}
      <figcaption>
        <span aria-live={playing ? "off" : "polite"}>
          <b>
            0{index + 1} / 0{photos.length}
          </b>
        </span>
        <button aria-label="Foto anterior" onClick={() => move(-1)}>
          <ChevronLeft size={20} />
        </button>
        <button
          aria-label={playing ? "Pausar fotos" : "Reproducir fotos"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button aria-label="Foto siguiente" onClick={() => move(1)}>
          <ChevronRight size={20} />
        </button>
      </figcaption>
    </figure>
  );
}
function About({ info, contact }) {
  return (
    <section className="aboutPalmar" aria-labelledby="shopTitle">
      <ShopGallery />
      <div>
        <small>Visítanos en Limache</small>
        <h2 id="shopTitle">
          Conoce <i>El Palmar</i>
        </h2>
        <address>
          <MapPin size={19} /> República 2184, Limache
        </address>
        <p>
          Haz tu pedido por WhatsApp y elige entre retirarlo en nuestro local o
          recibirlo a domicilio en Limache u Olmué.
        </p>
        <div className="shopLinks">
          <a
            href="https://www.google.com/maps/search/?api=1&query=Rep%C3%BAblica%202184%2C%20Limache%2C%20Chile"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Navigation size={16} /> Ver en Google Maps
          </a>
          <button className="shopContact" onClick={contact}>
            <WhatsAppIcon size={24} />
            Consultar por WhatsApp
          </button>
          <button onClick={info}>
            Despachos y pagos <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
