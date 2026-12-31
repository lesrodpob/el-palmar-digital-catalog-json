import React from "react";
import {
  Truck,
  MapPin,
  ArrowRight,
  TreePalm,
  MessageCircle,
  CreditCard,
  Landmark,
  Banknote,
  X,
} from "lucide-react";
import local from "./local-palmar.webp";
import valley from "./valle.png";

export function SeasonBanner({ type, browse, info }) {
  const landscape = type === "valle";
  if (type === "ruta")
    return (
      <section className="concept season routeHero">
        <div>
          <small>
            <Truck size={19} /> Despachos El Palmar
          </small>
          <h2>De la bodega a tu puerta</h2>
          <p>
            Despacho gratis en compras desde <strong>$50.000</strong>.
          </p>
        </div>
        <div className="schedule">
          {[
            ["Martes", "Limache"],
            ["Miércoles", "Olmué"],
          ].map(([day, town]) => (
            <div key={day}>
              <MapPin size={19} />
              <span>{day}</span>
              <b>{town}</b>
            </div>
          ))}
        </div>
        <button onClick={info}>
          Ver despachos y pagos <ArrowRight size={17} />
        </button>
      </section>
    );
  return (
    <section className={"concept season " + type}>
      {landscape ? (
        <img
          src={valley}
          fetchPriority="high"
          alt="Ilustración de un camión de reparto entre los cerros y cultivos del valle"
        />
      ) : (
        <div className="storePhoto">
          <img
            src={local}
            fetchPriority="high"
            alt="Pasillo de Distribuidora El Palmar en Limache, entre estantes de vinos y refrigeradores de bebidas"
          />
        </div>
      )}
      <div className="seasonCopy">
        <small>
          {landscape ? (
            <>
              <TreePalm size={20} /> Distribuidora El Palmar
            </>
          ) : (
            <>
              <MapPin size={17} /> Limache · Chile
            </>
          )}
        </small>
        <h2>
          {landscape ? (
            <>
              Desde Limache,
              <br />
              <i>cerca de ti.</i>
            </>
          ) : (
            <>
              Distribuidora
              <br />
              <i>El Palmar</i>
            </>
          )}
        </h2>
        <p>
          {landscape
            ? "Elige tus productos y consulta los días de reparto en tu sector."
            : "Bebidas, vinos y congelados para tu mesa o tu negocio."}
        </p>
        <div>
          <button onClick={browse}>
            Ver productos <ArrowRight size={17} />
          </button>
          <button onClick={info}>Despachos y pagos</button>
        </div>
      </div>
    </section>
  );
}
const methods = [
  ["Efectivo", Banknote],
  ["Débito", CreditCard],
  ["Crédito", CreditCard],
  ["Transferencia", Landmark],
];
export function Delivery({ type, close, home, contact }) {
  return (
    <div className={"deliveryShade " + type} onClick={close}>
      <section
        data-delivery=""
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="deliveryClose"
          aria-label="Cerrar información"
          onClick={close}
        >
          <X size={19} />
        </button>
        {type === "ficha" && <img src={valley} alt="" />}
        <div className="deliveryBody">
          <small>
            <TreePalm size={19} /> El Palmar · Limache
          </small>
          <h2 id="delivery-title">Despachos y pagos</h2>
          <div className="deliveryCost">
            <Truck size={28} />
            <span>
              Despacho gratis en compras desde <b>$50.000</b>
            </span>
          </div>
          <dl>
            {[
              ["Limache", "Martes"],
              ["Olmué", "Miércoles"],
              ["Otros sectores", "Consulta por WhatsApp"],
            ].map(([town, day]) => (
              <div key={town}>
                <dt>
                  <MapPin size={16} />
                  {town}
                </dt>
                <dd>{day}</dd>
              </div>
            ))}
          </dl>
          <h3>Medios de pago</h3>
          <ul>
            {methods.map(([name, Icon]) => (
              <li key={name}>
                <Icon size={21} strokeWidth={1.6} />
                {name}
              </li>
            ))}
          </ul>
          <div className="deliveryActions">
            <button onClick={contact}>
              <MessageCircle size={18} />
              Consultar por WhatsApp
            </button>
            <button onClick={home}>Ir al inicio</button>
          </div>
        </div>
      </section>
    </div>
  );
}
