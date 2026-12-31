import React, {
  createContext,
  useContext,
  useRef,
  useEffect,
  useState,
} from "react";
import { Heart, History, X, Trash2 } from "lucide-react";
import { reference, sameProduct, snapshot, reviewOrder } from "./orders.js";
import { isVisible } from "./visibility.js";
import { Visual } from "./Visual.jsx";
import "./library.css";

const Context = createContext(null);
export const LibraryProvider = Context.Provider;
function read(key, valid, fallback) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (valid(data)) return data;
  } catch {
    return fallback;
  }
  return fallback;
}
const refs = (a) =>
  Array.isArray(a) &&
  a.every((x) => typeof x?.id === "string" && typeof x.name === "string");
const favoritesKey = "palmar:favorites:v1",
  orderKey = "palmar:lastOrder:v1";
export function useLibrary(currentCart) {
  const [favorites, setFavorites] = useState(() =>
    read(favoritesKey, refs, []),
  );
  const [order, setOrder] = useState(() =>
    read(
      orderKey,
      (x) =>
        Number.isFinite(x?.time) &&
        refs(x.lines) &&
        x.lines.every(
          (l) => Number.isFinite(l.price) && Number.isSafeInteger(l.quantity),
        ),
      null,
    ),
  );
  const [panel, setPanel] = useState(null);
  const [notice, setNotice] = useState("");
  const [temporary, setTemporary] = useState(false);
  function write(key, data) {
    try {
      if (data) localStorage.setItem(key, JSON.stringify(data));
      else localStorage.removeItem(key);
    } catch {
      setTemporary(true);
      return false;
    }
    return true;
  }
  function update(next) {
    setFavorites(next);
    write(favoritesKey, next);
  }
  function remove(id) {
    update(favorites.filter((f) => f.id !== id));
  }
  function toggle(p) {
    if (favorites.some((f) => sameProduct(f, p))) remove(p.id);
    else update([reference(p), ...favorites.filter((f) => f.id !== p.id)]);
  }
  function save(cart) {
    const next = cart ? snapshot(cart) : null;
    setOrder(next);
    const ok = write(orderKey, next);
    setNotice(
      !next
        ? ""
        : ok
          ? "Pedido guardado en este navegador."
          : "Guardado solo hasta cerrar o recargar esta página.",
    );
  }
  return {
    favorites,
    order,
    panel,
    setPanel,
    toggle,
    remove,
    save,
    notice:
      order &&
      JSON.stringify(order.lines) ===
        JSON.stringify(snapshot(currentCart).lines)
        ? notice
        : "",
    temporary,
  };
}
export function Favorite({ product, full }) {
  const lib = useContext(Context);
  const active = lib.favorites.some((f) => sameProduct(f, product));
  const label = active ? "Quitar de favoritos" : "Guardar en favoritos";
  return (
    <button
      className={full ? "heartFull" : "heartPin"}
      aria-label={label + " " + product.name}
      title={label}
      aria-pressed={active}
      onClick={() => lib.toggle(product)}
    >
      <Heart size={19} fill={active ? "currentColor" : "none"} />
      {full && label}
    </button>
  );
}
export function PersonalTools({ library: l }) {
  return (
    <div className="personalTools">
      <button
        aria-label="Favoritos"
        title="Favoritos"
        onClick={() => l.setPanel("favorites")}
      >
        <Heart size={19} />
        <span>Favoritos</span>
        {l.favorites.length > 0 && <b>{l.favorites.length}</b>}
      </button>
      <button
        aria-label="Repetir pedido"
        title="Repetir pedido"
        onClick={() => l.setPanel("order")}
      >
        <History size={19} />
        <span>Repetir pedido</span>
      </button>
    </div>
  );
}
export function Library({
  library: l,
  products,
  loading,
  stale,
  money,
  cart,
  open,
  add,
  restore,
}) {
  const dialog = useRef(null);
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    return () => d.close();
  }, []);
  const close = () => l.setPanel(null);
  const fav = l.panel === "favorites";
  const rows = fav
    ? l.favorites.map((line) => {
        const p = products.find((p) => sameProduct(line, p));
        return {
          line,
          item: p && isVisible(p) ? p : null,
          reason: "Ya no disponible",
        };
      })
    : reviewOrder(l.order?.lines || [], products);
  const items = rows.map((r) => r.item).filter(Boolean);
  return (
    <dialog
      ref={dialog}
      className="libraryBox"
      aria-labelledby="libraryTitle"
      onCancel={close}
    >
      <header>
        <h2 id="libraryTitle">{fav ? "Mis favoritos" : "Repetir pedido"}</h2>
        <button aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </header>
      {l.temporary && (
        <p>
          El navegador bloqueó el guardado. Los cambios durarán hasta recargar.
        </p>
      )}
      <div className="libraryBody">
        <p>
          {fav
            ? l.favorites.length
              ? "Guardados en este navegador."
              : "Toca el corazón de un producto para guardarlo aquí."
            : l.order
              ? "Último pedido guardado el " +
                new Date(l.order.time).toLocaleString("es-CL") +
                ". Revisa las cantidades y precios antes de continuar."
              : "Arma tu carrito y elige «Guardar para repetir». También se guarda al abrir WhatsApp desde el carrito."}
        </p>
        {loading ? (
          <p>Cargando catálogo…</p>
        ) : (
          <>
            {stale && rows.length > 0 && (
              <p role="status">
                Catálogo sin actualizar. Confirma precios y disponibilidad al
                cotizar.
              </p>
            )}
            {rows.map(({ line, item, reason }, i) => (
              <div className="libraryRow" key={i}>
                <div>
                  {item && fav ? (
                    <button
                      className="libProduct"
                      onClick={() => {
                        close();
                        open(item);
                      }}
                    >
                      <Visual p={item} />
                      {item.name}
                    </button>
                  ) : (
                    <strong>{item?.name || line.name}</strong>
                  )}
                  {!item ? (
                    <small>
                      {reason}
                      {!fav && " · Se omitirá"}
                    </small>
                  ) : (
                    <>
                      <small>
                        {!fav && item.quantity + " × "}
                        {item.price > 0
                          ? money(item.price)
                          : "Precio por confirmar"}
                        {!fav &&
                          item.price !== line.price &&
                          " (antes " + money(line.price) + ")"}
                      </small>
                      {!fav && item.quantity !== line.quantity && (
                        <small>Stock limitado. Pediste {line.quantity}.</small>
                      )}
                      {item.promotionSelections?.map((s) => (
                        <small key={s.id}>
                          {s.quantity} × {s.label}
                        </small>
                      ))}
                    </>
                  )}
                </div>
                {fav && (
                  <>
                    {item?.price > 0 && (
                      <button
                        className="libAction"
                        onClick={() => {
                          close();
                          add(item);
                        }}
                      >
                        Agregar
                      </button>
                    )}
                    <button
                      aria-label={"Quitar " + line.name}
                      onClick={() => l.remove(line.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </div>
      {!fav && l.order && (
        <footer>
          <button onClick={() => l.save(null)}>Olvidar pedido</button>
          <button
            disabled={!items.length || loading}
            className="libAction"
            onClick={() => {
              if (
                cart.length &&
                !window.confirm(
                  "¿Reemplazar todos los productos de tu carrito actual?",
                )
              )
                return;
              close();
              restore(items);
            }}
          >
            {cart.length ? "Reemplazar carrito" : "Cargar en el carrito"}
          </button>
        </footer>
      )}
    </dialog>
  );
}
