import React, { useState, useRef } from "react";
import { CirclePlay, ChevronDown } from "lucide-react";
import "./CatalogHelp.css";

const chapters = [
  [
    0,
    "Busca un producto",
    "Escribe el nombre o elige una categoría. Puedes explorar en Vitrina, Marcas o Lista.",
  ],
  [
    5,
    "Elige el formato",
    "Selecciona la unidad, el pack o la caja en la tarjeta. Revisa el precio del formato y pulsa Agregar.",
  ],
  [
    10.5,
    "Revisa tu pedido",
    "Ajusta las cantidades en Mi pedido. Revisa el total y confirma el envío del mensaje en WhatsApp.",
  ],
];

export function CatalogHelp() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const video = useRef(null);
  function jump(i) {
    const el = video.current;
    if (matchMedia("(max-width:650px)").matches) el.scrollIntoView({block:"center"});
    el.currentTime = chapters[i][0];
    el.play().catch(() => {});
  }
  return (
    <details
      className="catalogHelp"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        setActive(0);
      }}
    >
      <summary>
        <CirclePlay size={19} /> ¿Cómo usar el catálogo? <small>18 s</small>
        <ChevronDown size={16} />
      </summary>
      {open && (
        <div className="guideBody">
          <video
            ref={video}
            controls
            playsInline
            muted
            preload="auto"
            src="/guia-pedido.mp4"
            aria-label="Ejemplo de pedido de un pack desde el celular"
            onTimeUpdate={(e) =>
              setActive(
                chapters.findLastIndex(
                  ([time]) => time <= e.currentTarget.currentTime,
                ),
              )
            }
          />
          <div>
            <h3>Tu pedido en tres pasos</h3>
            <p>Elige un paso para verlo en el video.</p>
            <ol>
              {chapters.map(([, name, text], i) => (
                <li key={name}>
                  <button
                    type="button"
                    aria-current={i === active ? "step" : undefined}
                    onClick={() => jump(i)}
                  >
                    <span>{i + 1}</span>
                    <div>
                      <b>{name}</b>
                      {text}
                    </div>
                  </button>
                </li>
              ))}
            </ol>
            <p>
              Es una demostración. Los precios son de ejemplo y tu carrito no
              cambia.
            </p>
          </div>
        </div>
      )}
    </details>
  );
}
