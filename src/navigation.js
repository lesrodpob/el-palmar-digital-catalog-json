import { useEffect, useState } from "react";
export function readRoute(url = location.href) {
  const q = new URL(url).searchParams;
  return {
    category: q.get("c") || "ALL",
    family: q.get("f") || "ALL",
    brand: q.get("b") || "",
    format: q.get("m") || "",
    pack: q.get("p") || "",
    variant: q.get("v") || "",
    page: Math.max(1, parseInt(q.get("n")) || 1),
    hit: q.get("hit"),
    detail: q.get("id"),
    sort: q.get("s") || "DEFAULT",
  };
}
export function route({
  category,
  family,
  brand,
  format,
  pack,
  variant,
  page,
  detail,
  sort,
  hit,
}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({
    c: category,
    f: family,
    b: brand,
    m: format,
    p: pack,
    v: variant,
    n: page > 1 ? page : null,
    id: detail,
    s: sort,
    hit,
  }))
    if (v && v !== "ALL" && v !== "DEFAULT") q.set(k, v);
  return q.size ? "?" + q : "";
}
export function useDebounce(value, delay) {
  const [state, set] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => set(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return value ? state : "";
}
export function useHistory(state, restore) {
  const path = route(state);
  useEffect(() => {
    const back = (e) => {
      restore(readRoute(), e.state);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          document.querySelector(".main").scrollTop = e.state?.top || 0;
          window.scrollTo(0, e.state?.y || 0);
        }),
      );
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [restore]);
  useEffect(() => {
    const main = document.querySelector(".main");
    let timer;
    const persist = () =>
      history.replaceState(
        { ...history.state, top: main.scrollTop, y: scrollY },
        "",
      );
    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(persist, 90);
    };
    if (location.search !== path)
      history.pushState({ search: state.search }, "", location.pathname + path);
    else history.replaceState({ ...history.state, search: state.search }, "");
    main.addEventListener("scroll", save);
    window.addEventListener("scroll", save);
    return () => {
      clearTimeout(timer);
      main.removeEventListener("scroll", save);
      window.removeEventListener("scroll", save);
    };
  }, [path, state.search]);
}
