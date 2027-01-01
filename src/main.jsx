import { iceOffer, sellingPrice } from "./ice.js";
import { CatalogHelp } from "./CatalogHelp";
import { packIndex } from "./packs.js";
import { Browse, useCategoryView } from "./preview/Browse.jsx";
import {
  groupMap,
  effectiveStock,
  isCajaDisplay,
  isVisible,
} from "./visibility.js";
import { WhatsAppIcon } from "./WhatsAppIcon.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { observeCatalog } from "./catalog";
import { rules } from "./config";
import { groupProducts } from "./model";
import { rank, related } from "./search";
import { useDebounce, useHistory, readRoute } from "./navigation";
import { Detail, PackChoices } from "./Detail";
import { Visual } from "./Visual";
import {
  trackEvent,
  productEvent,
  trackSearch,
  enabled,
  allow,
  consent,
  flushEvents,
} from "./analytics";
import { Bell } from "lucide-react";
import {
  Home,
  Wine,
  Martini,
  Beer,
  CupSoda,
  Snowflake,
  Search,
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  Package,
  Truck,
  Percent,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";
import "./styles.css";

import "./v2.css";
import "./cart.css";
import "./cream.css";
import { defaults, storefront } from "./Storefront.jsx";
const initial = readRoute();
const blank = { brand: "", format: "", pack: "", variant: "" };
const fields = {
  brand: "Marca",
  format: "Formato",
  pack: "Presentación",
  variant: "Variante",
};
const fieldValue = (p, k) => (k === "pack" ? p.commercialPresentation : p[k]);
const publicCategories = () => Object.values(groupMap).flat();
const categoryBannerConfig = {
  DESTACADOS: { image: "/category-banners/destacados.png" },
  VINOS: { image: "/category-banners/vinos.png" },
  ESPUMANTES: { image: "/category-banners/espumantes.png" },
  LICORES: { image: "/category-banners/licores.png" },
  CERVEZAS: { image: "/category-banners/cervezas.png" },
  BEBIDAS: { image: "/category-banners/bebidas.png" },
  CONGELADOS: { image: "/category-banners/congelados.png" },
};

const categoryGroups = [
  { key: "ALL", label: "Inicio", icon: Home },
  { key: "DESTACADOS", label: "Destacados", icon: Percent },
  { key: "VINOS", label: "Vinos", icon: Wine },
  { key: "ESPUMANTES", label: "Espumantes", icon: Wine },
  { key: "LICORES", label: "Licores", icon: Martini },
  { key: "CERVEZAS", label: "Cervezas", icon: Beer },
  { key: "BEBIDAS", label: "Bebidas", icon: CupSoda },
  { key: "CONGELADOS", label: "Congelados", icon: Snowflake },
];

const money = (value) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

import {
  getPromotionConfig,
  getPromotionOptions,
  snapshot,
  reviewOrder,
} from "./orders.js";
import {
  Favorite,
  PersonalTools,
  Library,
  LibraryProvider,
  useLibrary,
} from "./Library.jsx";
function normalizeBarcode(value) {
  return String(value ?? "")
    .replace(/\.0$/, "")
    .replace(/\s+/g, "")
    .replace(/-/g, "");
}

function App({ preview }) {
  const [cartUpdated, setCartUpdated] = useState(false);
  const cartSnapshot = useRef([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(
    Object.hasOwn(groupMap, initial.category) ? initial.category : "ALL",
  );
  const [selectedFamily, setSelectedFamily] = useState(initial.family);
  const [catalogSort, setCatalogSort] = useState(initial.sort);
  const [search, setSearch] = useState(history.state?.search || "");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSearchSuggestion, setActiveSearchSuggestion] = useState(-1);
  const [searchSelectedProductId, setSearchSelectedProductId] = useState(
    initial.hit,
  );

  const [currentPage, setCurrentPage] = useState(initial.page);
  const [cart, setCart] = useState([]);
  const library = useLibrary(cart);
  const About = preview?.about;
  useEffect(() => {
    cartSnapshot.current = cart;
  }, [cart]);
  const [cartOpen, setCartOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [detail, setDetail] = useState(initial.detail);
  const [filters, setFilters] = useState({
    ...blank,
    ...Object.fromEntries(Object.keys(blank).map((k) => [k, initial[k]])),
  });
  const [stamp, setStamp] = useState(0),
    [stale, setStale] = useState(false),
    [tracking, setTracking] = useState(consent);
  const query = useDebounce(search.trim(), 230);
  const visible = useMemo(() => products.filter(isVisible), [products]);
  const packs = useMemo(() => packIndex(visible), [visible]);
  const imageProduct = visible.find((p) => p.id === detail);
  function setImageProduct(p) {
    setDetail(p?.id || null);
    setImageZoom(1);
  }
  useHistory(
    {
      category: selectedCategory,
      family: selectedFamily,
      ...filters,
      page: currentPage,
      sort: catalogSort,
      search,
      detail,
      hit: searchSelectedProductId,
    },
    (r, state) => {
      setSelectedCategory(
        Object.hasOwn(groupMap, r.category) ? r.category : "ALL",
      );
      setSelectedFamily(r.family);
      setFilters(Object.fromEntries(Object.keys(blank).map((k) => [k, r[k]])));
      setDetail(r.detail);
      setCatalogSort(r.sort);
      setCurrentPage(r.page);
      setSearch(state?.search || "");
      setSearchSelectedProductId(r.hit);
    },
  );
  useEffect(() => {
    if (!tracking) return;
    trackEvent("page_viewed");
    window.addEventListener("pagehide", flushEvents);
    return () => window.removeEventListener("pagehide", flushEvents);
  }, [tracking]);
  useEffect(() => {
    if (imageProduct) {
      productEvent("product_detail_viewed", imageProduct, "detail");
      productEvent("product_family_viewed", imageProduct, "detail");
    }
  }, [imageProduct?.id, tracking]);
  useEffect(() => {
    if (selectedCategory === "ALL") trackEvent("homepage_viewed");
    else
      trackEvent("category_viewed", {
        category_name: groupMap[selectedCategory][0],
      });
  }, [selectedCategory, tracking]);
  function filter(k, v) {
    setFilters((prev) => ({ ...prev, [k]: v }));
    setCurrentPage(1);
    trackEvent(v ? "filter_applied" : "filter_removed", {
      filter_type: k,
      filter_value: v || filters[k],
    });
    if (k === "brand" && v) trackEvent("brand_viewed", { brand_name: v });
    scrollToProducts();
  }
  const [imageZoom, setImageZoom] = useState(1);
  const [promotionProduct, setPromotionProduct] = useState(null);
  const [promotionSelections, setPromotionSelections] = useState({});
  useEffect(() => {
    const selector = infoOpen
      ? ".info-modal, [data-delivery]"
      : promotionProduct
        ? ".promotion-selector"
        : imageProduct
          ? ".product-image-modal"
          : cartOpen
            ? ".cart-open"
            : null;
    if (!selector) return;
    const root = document.querySelector(selector);
    const prev = document.activeElement;
    const controls = () =>
      [
        ...root.querySelectorAll("button:not(:disabled),input,select,summary"),
      ].filter((el) => el.getClientRects().length);
    controls()[0]?.focus({ preventScroll: true });
    const handler = (e) => {
      if (e.key === "Escape") {
        setInfoOpen(false);
        setCartOpen(false);
        setPromotionProduct(null);
        setDetail(null);
      }
      if (e.key !== "Tab") return;
      const options = controls();
      if (
        (e.shiftKey && document.activeElement === options[0]) ||
        (!e.shiftKey && document.activeElement === options.at(-1))
      ) {
        e.preventDefault();
        options[e.shiftKey ? options.length - 1 : 0]?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => {
      window.removeEventListener("keydown", handler);
      prev?.focus({ preventScroll: true });
    };
  }, [infoOpen, !!promotionProduct, !!imageProduct, cartOpen]);
  const cartRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [promoPage, setPromoPage] = useState(0);
  const [promoTimerReset, setPromoTimerReset] = useState(0);
  const [promosPerPage, setPromosPerPage] = useState(4);

  useEffect(() => {
    const updatePromosPerPage = () => {
      setPromosPerPage(window.innerWidth <= 850 ? 2 : 4);
    };

    updatePromosPerPage();
    window.addEventListener("resize", updatePromosPerPage);
    return () => window.removeEventListener("resize", updatePromosPerPage);
  }, []);

  useEffect(() => {
    if (!imageProduct) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [imageProduct]);

  useEffect(() => {
    if (cartOpen) {
      requestAnimationFrame(() => {
        cartRef.current?.scrollTo({
          top: 0,
          behavior: "auto",
        });
      });
    }
  }, [cartOpen]);

  useEffect(
    () =>
      observeCatalog(
        (list, time) => {
          setProducts(list);
          setPromotionProduct((prev) => {
            if (!prev) return null;
            const p = list.find((x) => x.id === prev.product.id);
            return p && p.price > 0 && getPromotionConfig(p)
              ? {
                  ...prev,
                  product: p,
                  options: getPromotionOptions(prev.config, list),
                }
              : null;
          });
          setLoading(false);
          setError("");
          setStale(false);
          setStamp(time);
          const check = (items) => reviewOrder(snapshot(items).lines, list);
          if (
            check(cartSnapshot.current).some(
              ({ line, item }) =>
                !item ||
                line.price !== item.price ||
                line.name !== item.name ||
                line.quantity !== item.quantity,
            )
          )
            setCartUpdated(true);
          setCart((prev) =>
            prev.length
              ? check(prev).flatMap(({ item }) => (item ? [item] : []))
              : prev,
          );
        },
        (hasData) => {
          setLoading(false);
          setStale(true);
          if (!hasData)
            setError("No pudimos cargar el catálogo. Intenta de nuevo.");
          trackEvent("catalog_error", { source_component: "sync" });
        },
      ),
    [],
  );

  // Cuando cambia la categoría, vuelve al inicio de la zona principal para
  // mostrar primero el banner de esa categoría y luego sus contenidos.
  useEffect(() => {
    const main = document.querySelector(".main");
    main?.scrollTo({ top: 0, behavior: "auto" });
  }, [selectedCategory]);

  const featuredProducts = useMemo(
    () =>
      [...products]
        .filter(
          (p) =>
            (rules.featured.length
              ? rules.featured.includes(p.id)
              : p.category === "DESTACADOS") &&
            publicCategories().includes(p.category) &&
            (p.stock > 0 || isCajaDisplay(p)),
        )
        .sort(
          (a, b) =>
            (iceOffer(a)?.kg ?? Infinity) - (iceOffer(b)?.kg ?? Infinity) ||
            a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
        ),
    [products],
  );

  const promoTotalPages = preview?.featured
    ? 0
    : Math.ceil(featuredProducts.length / promosPerPage);
  const visibleFeaturedProducts = featuredProducts.slice(
    promoPage * promosPerPage,
    (promoPage + 1) * promosPerPage,
  );

  useEffect(() => {
    setPromoPage((page) => Math.min(page, Math.max(0, promoTotalPages - 1)));
  }, [promosPerPage, promoTotalPages]);

  useEffect(() => {
    if (
      promoTotalPages <= 1 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setPromoPage(0);
      return;
    }

    const timer = setInterval(() => {
      setPromoPage((page) => (page + 1) % promoTotalPages);
    }, 6000);

    return () => clearInterval(timer);
  }, [promoTotalPages, promoTimerReset]);

  function changePromoPage(delta) {
    setPromoPage((page) => (page + delta + promoTotalPages) % promoTotalPages);
    setPromoTimerReset((value) => value + 1);
  }

  function addFromImageModal() {
    if (
      !imageProduct ||
      (imageProduct.stock <= 0 && !isCajaDisplay(imageProduct))
    )
      return;
    addToCart(imageProduct);
    if (!getPromotionConfig(imageProduct)) {
      setImageProduct(null);
      setImageZoom(1);
    }
  }

  const matches = useMemo(() => rank(packs.cards, query), [packs, query]);
  const searchSuggestions = query ? matches.slice(0, 7) : [];
  const showSearchSuggestions =
    query === search.trim() &&
    searchFocused &&
    search.trim().length > 0 &&
    searchSuggestions.length > 0;

  function commitSearchResult(product = null) {
    const target = product;
    setSearchFocused(false);
    if (!target) {
      setActiveSearchSuggestion(-1);
      scrollToProducts();
      return;
    }
    if (counted.current !== query) {
      counted.current = query;
      trackSearch(query, matches.length);
    }
    productEvent(
      "search_suggestion_selected",
      target,
      "suggestions",
      searchSuggestions.indexOf(target) + 1,
    );

    // Guarda el producto que originó la búsqueda para destacarlo dentro de su familia.
    setSearchSelectedProductId(target.id);

    const category = Object.entries(groupMap).find(([, categories]) =>
      categories.includes(target.category),
    )?.[0];

    if (category) {
      setSelectedCategory(category);
    }

    // La búsqueda identifica el producto, pero una vez encontrado
    // el filtro pasa a categoría + familia.
    setSelectedFamily(target.family || "ALL");

    setCurrentPage(1);
    setSearch("");
    setSearchFocused(false);
    setActiveSearchSuggestion(-1);

    setTimeout(() => {
      const targetCard = document.getElementById(`product-${target.id}`);

      if (targetCard) {
        targetCard.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "center",
        });
      } else {
        document.getElementById("products-section")?.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
      }
    }, 120);
  }

  function scrollToSearchResults() {
    commitSearchResult();
  }

  function selectSearchSuggestion(product) {
    commitSearchResult(product);
  }

  function highlightSearchMatch(text) {
    const query = search.trim();

    if (!query) return text;

    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = String(text).split(new RegExp(`(${escapedQuery})`, "ig"));

    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <strong key={index}>{part}</strong>
      ) : (
        <React.Fragment key={index}>{part}</React.Fragment>
      ),
    );
  }

  const categoryForDisplay = selectedCategory;
  const [categoryView, changeView] = useCategoryView();
  const browsing = selectedCategory !== "ALL";
  const showHomePromos =
    selectedCategory === "ALL" &&
    !search &&
    !Object.values(filters).some(Boolean);
  const simpleHome = showHomePromos && preview?.simpleHome;
  const currentBestSellerRows = rules.rankings?.[categoryForDisplay];

  const availableFamilies = useMemo(() => {
    const categoryForFamilies = selectedCategory;
    const isSearchingFromInicio =
      Boolean(query) && categoryForFamilies === "ALL";

    const cats =
      categoryForFamilies === "ALL"
        ? isSearchingFromInicio
          ? Object.values(groupMap).flat()
          : Object.entries(groupMap)
              .filter(([key]) => key !== "DESTACADOS")
              .flatMap(([, categories]) => categories)
        : groupMap[categoryForFamilies];

    const families = packs.cards
      .filter((p) => cats?.includes(p.category))
      .map((p) => p.family)
      .filter(Boolean);

    return [...new Set(families)].sort((a, b) => a.localeCompare(b, "es"));
  }, [packs, selectedCategory, query]);

  // Ventas por código de barras para ordenar el catálogo por popularidad.
  // El reporte de ventas se mantiene separado del catálogo y se cruza por código.
  const salesByBarcode = useMemo(() => {
    return new Map(
      (currentBestSellerRows || []).map((code, i) => [
        code,
        currentBestSellerRows.length - i,
      ]),
    );
  }, [currentBestSellerRows]);

  // Destacados también funciona como una categoría del catálogo.
  // La sección superior de destacados se mantiene independiente.
  const scope = useMemo(
    () =>
      matches.filter(
        (p) =>
          (selectedCategory === "ALL"
            ? !!query || p.category !== "DESTACADOS"
            : groupMap[selectedCategory].includes(p.category)) &&
          (selectedFamily === "ALL" || p.family === selectedFamily),
      ),
    [matches, selectedCategory, selectedFamily, query],
  );
  const valuesFor = (p, k) =>
    k === "pack" && p.packLabels
      ? [fieldValue(p, k), ...p.packLabels]
      : [fieldValue(p, k)];
  const fits = (p, skip) =>
    Object.entries(filters).every(
      ([k, v]) => k === skip || !v || valuesFor(p, k).includes(v),
    );
  const options = useMemo(
    () =>
      Object.fromEntries(
        Object.keys(blank).map((k) => [
          k,
          [
            ...new Set(
              scope
                .filter((p) => fits(p, k))
                .flatMap((p) => valuesFor(p, k))
                .filter(Boolean),
            ),
          ].sort((a, b) => a.localeCompare(b, "es", { numeric: true })),
        ]),
      ),
    [scope, filters],
  );
  const filteredProducts = useMemo(() => {
    const target = visible.find((x) => x.id === searchSelectedProductId);
    const order = target
      ? new Map(related(target, visible).map((x, i) => [x.id, i]))
      : null;
    return groupProducts(
      scope
        .filter((p) => fits(p))
        .sort((a, b) => {
          if (searchSelectedProductId) {
            if (
              a.id === searchSelectedProductId &&
              b.id !== searchSelectedProductId
            )
              return -1;
            if (
              b.id === searchSelectedProductId &&
              a.id !== searchSelectedProductId
            )
              return 1;
            if (order && catalogSort === "DEFAULT")
              return (
                (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity)
              );
          }

          if (catalogSort === "BEST_SELLERS") {
            const salesA = salesByBarcode.get(normalizeBarcode(a.barcode)) || 0;
            const salesB = salesByBarcode.get(normalizeBarcode(b.barcode)) || 0;
            if (salesA !== salesB) return salesB - salesA;
          }

          if (catalogSort === "PRICE_ASC" && a.price !== b.price) {
            return a.price - b.price;
          }

          if (catalogSort === "PRICE_DESC" && a.price !== b.price) {
            return b.price - a.price;
          }

          if (catalogSort === "NAME") {
            return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
          }

          return 0;
        }),
    );
  }, [
    scope,
    filters,
    visible,
    searchSelectedProductId,
    catalogSort,
    salesByBarcode,
  ]);
  const counted = useRef("");
  useEffect(() => {
    if (loading || !tracking || (!query && searchSelectedProductId)) return;
    if (counted.current !== query) {
      const timer = setTimeout(
        () => {
          counted.current = query;
          trackSearch(query, filteredProducts.length);
        },
        query ? 450 : 0,
      );
      return () => clearTimeout(timer);
    }
  }, [
    query,
    loading,
    tracking,
    filteredProducts.length,
    searchSelectedProductId,
  ]);
  useEffect(() => {
    if (!loading && currentPage > Math.max(totalPages, 1)) setCurrentPage(1);
  }, [loading, currentPage, filteredProducts.length]);

  const cartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const cartTotal = cart.reduce(
    (sum, item) => sum + sellingPrice(item) * item.quantity,
    0,
  );
  const iceDiscount = cartSubtotal - cartTotal;

  const PRODUCTS_PER_PAGE = 24;
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE,
  );

  function selectCategory(key) {
    window.scrollTo(0, 0);
    setFilters(blank);
    setSelectedCategory(key);
    setSearchSelectedProductId(null);
    setSelectedFamily("ALL");
    setCatalogSort("DEFAULT");

    setSearch("");
    setCurrentPage(1);
  }

  function selectFamily(family) {
    setFilters(blank);
    trackEvent(family === "ALL" ? "filter_removed" : "filter_applied", {
      filter_type: "subcategory",
      filter_value: family,
    });
    if (family !== "ALL")
      trackEvent("subcategory_viewed", { subcategory: family });
    setSelectedFamily(family);
    setSearchSelectedProductId(null);

    setSearch("");
    setCurrentPage(1);
  }

  function goHome() {
    setFilters(blank);
    setCatalogSort("DEFAULT");
    window.scrollTo(0, 0);
    setSelectedCategory("ALL");
    setSearchSelectedProductId(null);
    setCurrentPage(1);
    setSelectedFamily("ALL");

    setSearch("");
    document.querySelector(".main")?.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function scrollToProducts() {
    setTimeout(() => {
      document.getElementById("products-section")?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
    }, 50);
  }

  function addToCart(product, mode) {
    const minimum = mode === "iceDeal" ? iceOffer(product)?.minimum : null;
    if (minimum && effectiveStock(product) < minimum) return;
    if (!(product.price > 0)) return;
    if (product.stock <= 0 && !isCajaDisplay(product)) return;
    const cartProduct = isCajaDisplay(product)
      ? { ...product, stock: effectiveStock(product) }
      : product;

    const promotion = getPromotionConfig(product);
    if (promotion) {
      const options = getPromotionOptions(promotion, products);
      const initial = Object.fromEntries(
        options.map((option) => [option.label, 0]),
      );
      setPromotionProduct({ product, config: promotion, options });
      setPromotionSelections(initial);
      setImageProduct(null);
      setImageZoom(1);
      return;
    }

    setCartOpen(true);

    setCart((prev) => {
      const existing = prev.find((i) => i.id === cartProduct.id);
      if (existing) {
        if (existing.quantity >= effectiveStock(cartProduct)) return prev;
        return prev.map((i) =>
          i.id === cartProduct.id
            ? { ...i, quantity: minimum ? Math.max(minimum, i.quantity) : i.quantity + 1 }
            : i,
        );
      }
      return [...prev, { ...cartProduct, quantity: minimum || 1 }];
    });
  }

  function closePromotionSelector() {
    setPromotionProduct(null);
    setPromotionSelections({});
  }

  function changePromotionSelection(label, delta) {
    setPromotionSelections((prev) => {
      const option = promotionProduct?.options?.find(
        (item) => item.label === label,
      );
      const stock = Math.max(0, Math.floor(option?.product?.stock || 0));
      const current = Number(prev[label] || 0);
      const next = Math.min(stock, Math.max(0, current + delta));
      return { ...prev, [label]: next };
    });
  }

  function addPromotionToCart() {
    if (!promotionProduct) return;

    const { product, config, options } = promotionProduct;
    const selections = options
      .map((option) => ({
        label: option.label,
        quantity: Number(promotionSelections[option.label] || 0),
        product: option.product,
      }))
      .filter((item) => item.quantity > 0 && item.product);

    const totalUnits = selections.reduce((sum, item) => sum + item.quantity, 0);
    if (totalUnits < config.minUnits) return;

    const maxPromoUnits = selections.reduce(
      (sum, item) => sum + Math.floor(item.product.stock),
      0,
    );
    if (totalUnits > maxPromoUnits) return;

    const promoItem = {
      ...product,
      id: `promo-${config.id}`,
      quantity: totalUnits,
      stock: maxPromoUnits,
      isPromotion: true,
      promotionId: config.id,
      promotionName: config.title,
      promotionSelections: selections.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        label: item.label,
        quantity: item.quantity,
      })),
    };

    setCart((prev) => {
      const existing = prev.find(
        (i) => i.isPromotion && i.promotionId === config.id,
      );
      if (!existing) return [...prev, promoItem];

      const mergedSelections = existing.promotionSelections.map((item) => ({
        ...item,
      }));
      selections.forEach((selection) => {
        const found = mergedSelections.find(
          (item) => item.id === selection.product.id,
        );
        if (found) found.quantity += selection.quantity;
        else
          mergedSelections.push({
            id: selection.product.id,
            name: selection.product.name,
            label: selection.label,
            quantity: selection.quantity,
          });
      });

      return prev.map((item) =>
        item.id === existing.id
          ? {
              ...item,
              quantity: item.quantity + totalUnits,
              promotionSelections: mergedSelections,
            }
          : item,
      );
    });

    setCartOpen(true);
    closePromotionSelector();
  }

  function changeQty(id, delta) {
    setCart((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        const next = item.quantity + delta;
        if (next <= 0) return [];
        if (next > Math.floor(item.stock)) return [item];
        return [{ ...item, quantity: next }];
      }),
    );
  }

  function setQty(id, value) {
    const max = Math.max(
      1,
      Math.floor(cart.find((item) => item.id === id)?.stock || 1),
    );
    const next = Math.min(Math.max(1, Number(value) || 1), max);

    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: next } : item)),
    );
  }

  function openWhatsAppContact() {
    trackEvent("contact_clicked");
    trackEvent("whatsapp_clicked", { source_component: "contact" });
    const whatsappNumber = "988137633";
    window.open(`https://wa.me/${whatsappNumber}`, "_blank");
  }

  function sendWhatsApp() {
    trackEvent("whatsapp_clicked", { source_component: "cart" });
    if (!cart.length) return;
    library.save(cart);

    const whatsappNumber = "988137633";
    const lines = cart.flatMap((i) => {
      if (!i.isPromotion) {
        return [
          `• ${i.name} x${i.quantity} — ${money(sellingPrice(i) * i.quantity)}`,
        ];
      }

      const detail = i.promotionSelections
        .map((selection) => `${selection.label} x${selection.quantity}`)
        .join(", ");

      return [
        `• ${i.name} — ${detail} — ${i.quantity} unidades — ${money(i.price * i.quantity)}`,
      ];
    });

    const discountLine =
      iceDiscount > 0
        ? `\u{1F3AF} Ahorro en hielo incluido: ${money(iceDiscount)}\n`
        : "";

    const message = `\u{1F3EA} Hola Distribuidora El Palmar

\u{1F6D2} Quisiera cotizar el siguiente pedido:

${lines.join("\n")}

\u{1F4B5} Subtotal sin descuento: ${money(cartSubtotal)}
${discountLine}\u{1F4B0} Total: ${money(cartTotal)}

\u{1F4CB} Quedo atento/a para confirmar el pedido.
¡Muchas gracias! \u{1F60A}`;

    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  }

  const currentCategoryConfig = categoryBannerConfig[categoryForDisplay];

  const hero =
    categoryForDisplay === "ALL" ? (
      (preview?.banner?.({
        category: selectCategory,
        browse: scrollToProducts,
        info: () => setInfoOpen(true),
        groups: categoryGroups,
      }) ?? (
        <section className="hero">
          <button
            onClick={() => {
              trackEvent("banner_clicked", { banner_id: "home" });
              setInfoOpen(true);
            }}
          >
            <picture>
              <source
                media="(max-width:640px)"
                srcSet={rules.mobileBanner || "/el-palmar-banner.png"}
              />
              <img
                fetchPriority="high"
                src="/el-palmar-banner.png"
                alt="Distribuidora El Palmar · Ver información comercial"
              />
            </picture>
          </button>
        </section>
      ))
    ) : (
      <section className="hero category-hero" data-category-hero="true">
        <div className="category-banner category-banner-full">
          {currentCategoryConfig?.image ? (
            <img
              loading="eager"
              src={currentCategoryConfig.image}
              alt={`Banner de ${categoryForDisplay} de Distribuidora El Palmar`}
              onError={(event) => {
                event.currentTarget.style.display = "none";
                event.currentTarget.parentElement?.classList.add(
                  "category-banner-placeholder",
                );
              }}
            />
          ) : null}
        </div>
      </section>
    );

  return (
    <LibraryProvider value={library}>
      <div className="app" data-layout={preview?.layout}>
        {library.panel && (
          <Library
            library={library}
            products={products}
            loading={loading}
            stale={stale || !stamp}
            money={money}
            cart={cart}
            open={setImageProduct}
            add={addToCart}
            restore={(items) => {
              setCart(items);
              setCartUpdated(false);
              setCartOpen(true);
            }}
          />
        )}
        {(!preview || preview.layout === "lateral") && (
          <aside className={`sidebar ${cartOpen ? "sidebar-cart-open" : ""}`}>
            <div className="side-title-row">
              <div className="side-title">CATEGORÍAS</div>
              <div className="category-scroll-hint" aria-hidden="true">
                <span>Desliza para ver más categorías</span>
                <ChevronRight size={16} />
              </div>
            </div>
            <div className="side-line" />
            <nav>
              <button
                className={`side-item ${selectedCategory === "ALL" ? "active" : ""}`}
                onClick={goHome}
              >
                <Home size={21} />
                <span>Inicio</span>
              </button>

              {categoryGroups
                .filter(({ key }) => key !== "ALL")
                .map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    className={`side-item ${selectedCategory === key ? "active" : ""}`}
                    onClick={() => selectCategory(key)}
                  >
                    <Icon size={21} />
                    <span>{label}</span>
                  </button>
                ))}
            </nav>
            <div className="side-tag">
              Tu distribuidora
              <br />
              de confianza
            </div>
          </aside>
        )}

        <main className="main">
          <header className="mast creamHead">
            <button
              className="creamLogo"
              onClick={goHome}
              aria-label="Distribuidora El Palmar · Inicio"
            >
              <svg viewBox="0 0 84 78" aria-hidden="true">
                <path fill="#e5a440" d="M27 70a26 26 0 0 1 52 0Z" />
                <path
                  fill="currentColor"
                  d="M7 76Q10 47 39 28Q18 26 1 46Q4 19 35 22Q25 11 6 15Q31 -5 42 19Q51 -6 77 8Q58 9 50 22Q74 10 83 34Q63 21 50 27Q74 33 65 55Q58 37 45 30Q26 48 24 73Z"
                />
              </svg>
              <span>
                <b>Distribuidora El Palmar</b>
                <small>Tu distribuidora de confianza</small>
              </span>
            </button>
            <div className="search-wrap">
              <Search size={27} className="search-main-icon" />

              <div className="search-box">
                <input
                  value={search}
                  onFocus={() => {
                    setSearchFocused(true);
                    setActiveSearchSuggestion(-1);

                    if (search.trim()) {
                      setSelectedFamily("ALL");

                      setSelectedCategory("ALL");
                      setCurrentPage(1);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => setSearchFocused(false), 120);
                  }}
                  onChange={(e) => {
                    const value = e.target.value;

                    setSearch(value);
                    setFilters(blank);
                    setCatalogSort("DEFAULT");
                    setCurrentPage(1);
                    setActiveSearchSuggestion(-1);
                    if (value.trim()) setSearchSelectedProductId(null);

                    // Si el usuario empieza una nueva búsqueda después de haber
                    // seleccionado una familia, liberamos ese filtro para que
                    // la nueva búsqueda sea completamente independiente.
                    if (value.trim()) {
                      setSelectedFamily("ALL");

                      setSelectedCategory("ALL");
                      setCurrentPage(1);
                      setSearchFocused(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!showSearchSuggestions) {
                      if (e.key === "Enter" && search.trim()) {
                        scrollToSearchResults();
                      }
                      return;
                    }

                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveSearchSuggestion((index) =>
                        index < searchSuggestions.length - 1 ? index + 1 : 0,
                      );
                    }

                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveSearchSuggestion((index) =>
                        index > 0 ? index - 1 : searchSuggestions.length - 1,
                      );
                    }

                    if (e.key === "Enter") {
                      e.preventDefault();

                      if (activeSearchSuggestion >= 0) {
                        selectSearchSuggestion(
                          searchSuggestions[activeSearchSuggestion],
                        );
                      } else {
                        scrollToSearchResults();
                      }
                    }

                    if (e.key === "Escape") {
                      setSearchFocused(false);
                      setActiveSearchSuggestion(-1);
                    }
                  }}

                  placeholder="Buscar productos o marcas"
                  aria-label="Buscar productos, marcas o categorías"
                  aria-autocomplete="list"
                  aria-controls="search-suggestions"
                  aria-expanded={showSearchSuggestions}
                />

                {showSearchSuggestions && (
                  <div
                    id="search-suggestions"
                    className="search-suggestions"
                    role="listbox"
                    aria-label="Sugerencias de búsqueda"
                  >
                    {searchSuggestions.map((product, index) => (
                      <button
                        key={product.id}
                        type="button"
                        className={`search-suggestion ${
                          activeSearchSuggestion === index ? "active" : ""
                        }`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => selectSearchSuggestion(product)}
                        role="option"
                        aria-selected={activeSearchSuggestion === index}
                      >
                        <Search size={23} />
                        <span>{highlightSearchMatch(product.name)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="creamActions">
              <button
                className="deliveryLink"
                onClick={() => setInfoOpen(true)}
                aria-label="Despachos y pagos"
                title="Despachos y pagos"
              >
                <Truck size={23} />
              </button>
              <PersonalTools library={library} />
              <button
                className="creamOrder"
                onClick={() => setCartOpen(true)}
                aria-label={`Ver pedido, ${cartUnits} productos`}
              >
                <ShoppingCart size={21} />
                <span>Mi pedido</span>
                {cartUnits > 0 && <b>{cartUnits}</b>}
              </button>
            </div>
          </header>
          {preview?.toggle && (
            <div className="creamDesign">{preview.toggle}</div>
          )}
          {preview?.controls}
          {!simpleHome &&
            preview?.navigation?.({
              groups: categoryGroups,
              current: selectedCategory,
              go: (key) => (key === "ALL" ? goHome() : selectCategory(key)),
            })}
          {!search && !browsing && hero}
          <section
            className="content"
            data-sync={stale ? "offline" : stamp ? "live" : "fallback"}
          >
            {loading && (
              <div className="state">
                <LoaderCircle className="spin" />
                <div className="skeleton" /> Cargando catálogo...
              </div>
            )}
            {error && (
              <div className="state error">
                <AlertCircle /> {error}
                <button onClick={() => location.reload()}>Reintentar</button>
              </div>
            )}

            {!loading && !error && (
              <>
                {showHomePromos && <CatalogHelp />}
                {showHomePromos &&
                  featuredProducts.length > 0 &&
                  preview?.featured?.({
                    items: featuredProducts,
                    Card: ProductCard,
                    add: addToCart,
                    open: (p) => {
                      setImageProduct(p);
                      setImageZoom(1);
                    },
                  })}
                {showHomePromos && About && (
                  <About
                    contact={openWhatsAppContact}
                    info={() => setInfoOpen(true)}
                  />
                )}
                {!simpleHome && (
                  <>
                    {showHomePromos && (
                      <Discovery
                        list={packs.cards}
                        filter={filter}
                        select={setImageProduct}
                        category={selectCategory}
                      />
                    )}
                    {showHomePromos && featuredProducts.length > 0 && (
                      <section className="promo-section">
                        {!preview?.featured && (
                          <div className="section-head">
                            <h2>Productos destacados</h2>
                          </div>
                        )}

                        {!preview?.featured && (
                          <div className="promo-carousel">
                            {promoTotalPages > 1 && (
                              <button
                                type="button"
                                className="promo-arrow promo-arrow-left"
                                onClick={() => changePromoPage(-1)}
                                aria-label="Promociones anteriores"
                              >
                                ←
                              </button>
                            )}

                            <div
                              className="product-grid promo-grid"
                              key={promoPage}
                            >
                              {visibleFeaturedProducts.map((p) => (
                                <ProductCard
                                  key={p.id}
                                  product={p}
                                  quantity={cart.find((item) => item.id === p.id)?.quantity || 0}
                                  onAdd={addToCart}
                                  onImageClick={(product) => {
                                    setImageProduct(product);
                                    setImageZoom(1);
                                  }}
                                  promo
                                />
                              ))}
                            </div>

                            {promoTotalPages > 1 && (
                              <button
                                type="button"
                                className="promo-arrow promo-arrow-right"
                                onClick={() => changePromoPage(1)}
                                aria-label="Siguientes promociones"
                              >
                                →
                              </button>
                            )}
                          </div>
                        )}

                        {promoTotalPages > 1 && (
                          <div
                            className="promo-dots"
                            aria-label="Páginas de promociones"
                          >
                            {Array.from({ length: promoTotalPages }).map(
                              (_, index) => (
                                <button
                                  key={index}
                                  type="button"
                                  className={
                                    index === promoPage ? "active" : ""
                                  }
                                  onClick={() => setPromoPage(index)}
                                  aria-label={`Ver promociones ${index + 1}`}
                                />
                              ),
                            )}
                          </div>
                        )}
                      </section>
                    )}

                    <section
                      id="products-section"
                      className="products-head"
                      data-browse={browsing ? categoryView : undefined}
                    >
                      {browsing ? (
                        <Browse
                          key={selectedCategory}
                          mode={categoryView}
                          change={changeView}
                          title={
                            categoryGroups.find(
                              (g) => g.key === selectedCategory,
                            )?.label
                          }
                          families={availableFamilies}
                          family={selectedFamily}
                          choose={selectFamily}
                          filters={filters}
                          options={options}
                          fields={fields}
                          filter={filter}
                          count={filteredProducts.length}
                          reset={() => selectCategory(selectedCategory)}
                          sort={catalogSort}
                          order={(value) => {
                            setCatalogSort(value);
                            setSearchSelectedProductId(null);
                            setCurrentPage(1);
                          }}
                        />
                      ) : (
                        <>
                          <div className="crumb">
                            <button onClick={goHome}>Inicio</button> /{" "}
                            <button
                              onClick={() => selectCategory(selectedCategory)}
                            >
                              {categoryGroups.find(
                                (g) =>
                                  g.key === selectedCategory && g.key !== "ALL",
                              )?.label || "Catálogo"}
                            </button>
                            {selectedFamily !== "ALL" && (
                              <button onClick={() => selectFamily("ALL")}>
                                {selectedFamily} ×
                              </button>
                            )}
                          </div>
                          <div className="facets">
                            {Object.entries(options).map(([k, values]) =>
                              values.length || filters[k] ? (
                                <React.Fragment key={k}>
                                  <select
                                    aria-label={fields[k]}
                                    value={filters[k]}
                                    onChange={(e) => filter(k, e.target.value)}
                                  >
                                    <option value="">{fields[k]}</option>
                                    {values.map((v) => (
                                      <option key={v}>{v}</option>
                                    ))}
                                  </select>
                                  {filters[k] && (
                                    <button onClick={() => filter(k, "")}>
                                      {filters[k]} ×
                                    </button>
                                  )}
                                </React.Fragment>
                              ) : null,
                            )}
                            <button
                              onClick={() => {
                                trackEvent("filter_removed", {
                                  filter_type: "all",
                                });
                                selectCategory(selectedCategory);
                              }}
                            >
                              Limpiar filtros
                            </button>
                          </div>
                          <div
                            className="section-head section-head-no-title"
                            aria-live="polite"
                          >
                            <span>{filteredProducts.length} productos</span>
                          </div>

                          {categoryForDisplay !== "ALL" && (
                            <div className="catalog-controls">
                              {availableFamilies.length > 0 && (
                                <div className="catalog-family-filter">
                                  <label htmlFor="catalog-family-select">
                                    Familia
                                  </label>
                                  <div className="catalog-family-select-wrap">
                                    <select
                                      id="catalog-family-select"
                                      value={selectedFamily}
                                      onChange={(event) =>
                                        selectFamily(event.target.value)
                                      }
                                    >
                                      <option value="ALL">TODOS</option>
                                      {availableFamilies.map((family) => (
                                        <option key={family} value={family}>
                                          {family}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              )}

                              <div className="catalog-family-filter catalog-sort-filter">
                                <label htmlFor="catalog-sort-select">
                                  Ordenar por
                                </label>
                                <div className="catalog-family-select-wrap">
                                  <select
                                    id="catalog-sort-select"
                                    value={catalogSort}
                                    onChange={(event) => {
                                      setCatalogSort(event.target.value);
                                      setSearchSelectedProductId(null);
                                      setCurrentPage(1);
                                    }}
                                  >
                                    <option value="DEFAULT">Seleccionar</option>
                                    <option value="BEST_SELLERS">
                                      Más vendidos
                                    </option>
                                    <option value="PRICE_ASC">
                                      Precio: menor a mayor
                                    </option>
                                    <option value="PRICE_DESC">
                                      Precio: mayor a menor
                                    </option>
                                    <option value="NAME">Nombre: A–Z</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          )}

                          {totalPages > 1 && (
                            <div className="pagination minimal-pagination">
                              <button
                                disabled={currentPage === 1}
                                onClick={() => {
                                  setCurrentPage((page) => page - 1);
                                  document
                                    .getElementById("products-section")
                                    ?.scrollIntoView({
                                      behavior: matchMedia(
                                        "(prefers-reduced-motion: reduce)",
                                      ).matches
                                        ? "instant"
                                        : "smooth",
                                      block: "start",
                                    });
                                }}
                              >
                                ← Anterior
                              </button>

                              <span className="page-indicator">
                                Página <strong>{currentPage}</strong> de{" "}
                                <strong>{totalPages}</strong>
                              </span>

                              <button
                                disabled={currentPage === totalPages}
                                onClick={() => {
                                  setCurrentPage((page) => page + 1);
                                  document
                                    .getElementById("products-section")
                                    ?.scrollIntoView({
                                      behavior: matchMedia(
                                        "(prefers-reduced-motion: reduce)",
                                      ).matches
                                        ? "instant"
                                        : "smooth",
                                      block: "start",
                                    });
                                }}
                              >
                                Siguiente →
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {filteredProducts.length === 0 ? (
                        <div className="no-results">
                          No encontramos productos con esos filtros.
                        </div>
                      ) : (
                        <>
                          <div className="product-grid">
                            {paginatedProducts.map((p, i) => (
                              <ProductCard
                                position={
                                  (currentPage - 1) * PRODUCTS_PER_PAGE + i + 1
                                }
                                key={p.id}
                                product={p}
                                choices={packs.choices.get(p.id)}
                                onAdd={addToCart}
                                onImageClick={setImageProduct}
                                searchResult={p.id === searchSelectedProductId}
                              />
                            ))}
                          </div>

                          {totalPages > 1 && (
                            <div className="pagination minimal-pagination">
                              <button
                                disabled={currentPage === 1}
                                onClick={() => {
                                  setCurrentPage((page) => page - 1);
                                  document
                                    .getElementById("products-section")
                                    ?.scrollIntoView({
                                      behavior: matchMedia(
                                        "(prefers-reduced-motion: reduce)",
                                      ).matches
                                        ? "instant"
                                        : "smooth",
                                      block: "start",
                                    });
                                }}
                              >
                                ← Anterior
                              </button>

                              <span className="page-indicator">
                                Página <strong>{currentPage}</strong> de{" "}
                                <strong>{totalPages}</strong>
                              </span>

                              <button
                                disabled={currentPage === totalPages}
                                onClick={() => {
                                  setCurrentPage((page) => page + 1);
                                  document
                                    .getElementById("products-section")
                                    ?.scrollIntoView({
                                      behavior: matchMedia(
                                        "(prefers-reduced-motion: reduce)",
                                      ).matches
                                        ? "instant"
                                        : "smooth",
                                      block: "start",
                                    });
                                }}
                              >
                                Siguiente →
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </section>
                  </>
                )}
              </>
            )}
          </section>
          {(!simpleHome || enabled) && (
            <footer>
              {!simpleHome && (
                <>
                  <Bell /> <strong>Distribuidora El Palmar</strong>
                  <span>República 2184 · Limache</span>
                  <button onClick={openWhatsAppContact}>
                    Consultar por WhatsApp
                  </button>
                </>
              )}
              {enabled && (
                <label>
                  <input
                    type="checkbox"
                    checked={tracking}
                    onChange={(e) => {
                      allow(e.target.checked);
                      setTracking(consent());
                    }}
                  />{" "}
                  Permitir estadísticas seudónimas de navegación y búsquedas
                  para mejorar el catálogo
                </label>
              )}
            </footer>
          )}
        </main>

        {imageProduct && (
          <div
            className="product-image-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Detalle de ${imageProduct.name}`}
            onClick={() => {
              setImageProduct(null);
              setImageZoom(1);
            }}
          >
            <div
              className="product-image-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="product-image-modal-close"
                onClick={() => {
                  setImageProduct(null);
                  setImageZoom(1);
                }}
                aria-label="Cerrar imagen"
              >
                ×
              </button>

              <div className="product-image-modal-top">
                <div aria-live="polite" className="product-image-modal-title">
                  <strong>{imageProduct.name}</strong>
                  <span>{imageProduct.family || imageProduct.category}</span>
                </div>

                <div
                  className="product-image-zoom-controls"
                  aria-label="Controles de zoom"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setImageZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))
                    }
                    disabled={imageZoom <= 1}
                    aria-label="Alejar"
                  >
                    −
                  </button>
                  <span>{Math.round(imageZoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() =>
                      setImageZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))
                    }
                    disabled={imageZoom >= 2.5}
                    aria-label="Acercar"
                  >
                    +
                  </button>
                </div>
              </div>

              <div
                className="product-image-modal-stage"
                onWheel={(e) => {
                  e.preventDefault();
                  setImageZoom((z) => {
                    const next = z + (e.deltaY < 0 ? 0.15 : -0.15);
                    return Math.min(2.5, Math.max(1, +next.toFixed(2)));
                  });
                }}
                onDoubleClick={() => setImageZoom((z) => (z > 1 ? 1 : 2))}
              >
                <Visual
                  key={imageProduct.id}
                  p={imageProduct}
                  zoom={imageZoom}
                />
              </div>

              <Favorite product={imageProduct} full />
              <Detail
                p={imageProduct}
                list={packs.cards}
                packs={packs}
                money={money}
                select={setImageProduct}
              />
              <div className="product-image-modal-actions">
                <div className="product-image-modal-price">
                  <span>
                    {imageProduct.price > 0
                      ? money(imageProduct.price)
                      : "Consultar"}
                  </span>
                  <small
                    className={
                      imageProduct.stock > 0 || isCajaDisplay(imageProduct)
                        ? "stock-ok"
                        : "stock-no"
                    }
                  >
                    {imageProduct.stock > 0 ? "• En stock" : "Consultar stock"}
                  </small>
                </div>
                <button
                  type="button"
                  className="product-image-modal-add"
                  disabled={
                    imageProduct.price <= 0 ||
                    (imageProduct.stock <= 0 && !isCajaDisplay(imageProduct))
                  }
                  onClick={addFromImageModal}
                >
                  <ShoppingCart size={17} />
                  <span>
                    {imageProduct.stock > 0 || isCajaDisplay(imageProduct)
                      ? "Agregar al pedido"
                      : "Sin stock"}
                  </span>
                </button>
              </div>

              <div className="product-image-modal-footer">
                <span>Usa + / − o la rueda del mouse para ampliar</span>
                <span className="product-image-modal-hint-mobile">
                  Toca + / − para ampliar
                </span>
              </div>
            </div>
          </div>
        )}

        {promotionProduct && (
          <div
            className="promotion-selector-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-selector-title"
            onClick={closePromotionSelector}
          >
            <div
              className="promotion-selector"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="promotion-selector-close"
                onClick={closePromotionSelector}
                aria-label="Cerrar selección de promoción"
              >
                ×
              </button>

              <div className="promotion-selector-head">
                <div>
                  <span className="promotion-selector-kicker">PROMOCIÓN</span>
                  <h2 id="promotion-selector-title">
                    {promotionProduct.config.title}
                  </h2>
                  <p>Elige tus sabores para completar la promoción.</p>
                </div>
                <div className="promotion-selector-price">
                  <strong>{money(promotionProduct.product.price)}</strong>
                  <span>por unidad</span>
                </div>
              </div>

              <div className="promotion-selector-rule">
                Selecciona mínimo{" "}
                <strong>{promotionProduct.config.minUnits} unidades</strong>
              </div>

              <div className="promotion-options">
                {promotionProduct.options.map((option) => {
                  const stock = Math.floor(option.product?.stock || 0);
                  const quantity = Number(
                    promotionSelections[option.label] || 0,
                  );
                  return (
                    <div className="promotion-option" key={option.label}>
                      <div className="promotion-option-main">
                        <div className="promotion-option-image">
                          {option.product ? (
                            <Visual p={option.product} />
                          ) : (
                            <Package size={24} />
                          )}
                        </div>
                        <div className="promotion-option-text">
                          <strong>{option.label}</strong>
                        </div>
                      </div>
                      <div className="promotion-option-qty">
                        <button
                          type="button"
                          onClick={() =>
                            changePromotionSelection(option.label, -1)
                          }
                          disabled={quantity <= 0}
                          aria-label={`Quitar ${option.label}`}
                        >
                          −
                        </button>
                        <strong>{quantity}</strong>
                        <button
                          type="button"
                          onClick={() =>
                            changePromotionSelection(option.label, 1)
                          }
                          disabled={quantity >= stock}
                          aria-label={`Agregar ${option.label}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="promotion-selector-summary">
                <div>
                  <span>Total seleccionado</span>
                  <strong>
                    {Object.values(promotionSelections).reduce(
                      (sum, value) => sum + Number(value || 0),
                      0,
                    )}{" "}
                    unidades
                  </strong>
                </div>
                <strong>
                  {money(
                    promotionProduct.product.price *
                      Object.values(promotionSelections).reduce(
                        (sum, value) => sum + Number(value || 0),
                        0,
                      ),
                  )}
                </strong>
              </div>

              <button
                type="button"
                className="promotion-selector-add"
                disabled={
                  Object.values(promotionSelections).reduce(
                    (sum, value) => sum + Number(value || 0),
                    0,
                  ) < promotionProduct.config.minUnits
                }
                onClick={addPromotionToCart}
              >
                <ShoppingCart size={18} />
                Agregar promoción al pedido
              </button>
            </div>
          </div>
        )}

        {cartOpen && (
          <div
            className="orderShade"
            aria-hidden="true"
            onClick={() => setCartOpen(false)}
          />
        )}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Tu pedido"
          data-order="Tarjetas"
          inert={!cartOpen}
          ref={cartRef}
          className={`cart ${cartOpen ? "cart-open" : ""}`}
        >
          <div className="cart-box">
            <div className="cart-head">
              <ShoppingCart size={32} />
              <strong>Tu pedido</strong>
              <span>{cartUnits}</span>
              <button
                className="cart-close"
                onClick={() => setCartOpen(false)}
                aria-label="Cerrar pedido"
              >
                ×
              </button>
            </div>
            {cartUpdated && (
              <button role="status" onClick={() => setCartUpdated(false)}>
                Actualizamos precios o cantidades. Revisa tu pedido. ×
              </button>
            )}
            <div className="cart-items">
              {cart.length === 0 ? (
                <div className="orderEmpty">
                  <ShoppingCart size={44} />
                  <strong>Tu carrito está vacío</strong>
                  <span>Agrega productos para armar tu pedido.</span>
                </div>
              ) : (
                cart.map((item) => (
                  <div className="cart-row" key={item.id}>
                    <div className="cart-thumb">
                      <Visual p={item} />
                    </div>
                    <div className="cart-info">
                      <b>{item.name}</b>
                      {item.isPromotion && (
                        <div className="cart-promotion-details">
                          {item.promotionSelections.map((selection) => (
                            <span key={selection.name}>
                              {selection.label} ×{selection.quantity}
                            </span>
                          ))}
                        </div>
                      )}
                      <strong>
                        {money(sellingPrice(item))}{" "}
                        {packs.parent.has(String(item.id))
                          ? "por pack"
                          : "por unidad"}
                      </strong>
                    </div>
                    {item.isPromotion ? (
                      <div
                        className="qty promo-qty"
                        aria-label={`${item.quantity} unidades de promoción`}
                      >
                        <span>{item.quantity}</span>
                      </div>
                    ) : (
                      <div className="qty">
                        <button
                          onClick={() => changeQty(item.id, -1)}
                          disabled={item.quantity <= 1}
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={14} />
                        </button>
                        <QuantityInput
                          value={item.quantity}
                          max={Math.floor(item.stock)}
                          onChange={(value) => setQty(item.id, value)}
                        />
                        <button
                          onClick={() => changeQty(item.id, 1)}
                          disabled={item.quantity >= Math.floor(item.stock)}
                          aria-label="Aumentar cantidad"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                    <b className="lineTotal">
                      {money(item.quantity * sellingPrice(item))}
                    </b>
                    <button
                      aria-label={"Quitar " + item.name}
                      className="remove"
                      onClick={() => changeQty(item.id, -item.quantity)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              )}
              {cart.length > 0 && (
                <div className="orderTools">
                  <button
                    className="rememberOrder"
                    onClick={() => library.save(cart)}
                  >
                    Guardar para repetir
                  </button>
                  <button
                    className="clear"
                    onClick={() => {
                      if (window.confirm("¿Vaciar todo el carrito?"))
                        setCart([]);
                    }}
                  >
                    <Trash2 size={15} /> Vaciar
                  </button>
                </div>
              )}
              {cart.length > 0 && library.notice && (
                <p className="orderNotice" role="status">
                  {library.notice}
                </p>
              )}
            </div>
            {cart.length > 0 && (
              <>
                <div className="cart-total">
                  <div>
                    <span>
                      Total · {cartUnits}{" "}
                      {cartUnits === 1 ? "unidad" : "unidades"}
                    </span>
                    {iceDiscount > 0 && (
                      <small>
                        Ahorro en hielo incluido: {money(iceDiscount)}
                      </small>
                    )}
                  </div>
                  <b>{money(cartTotal)}</b>
                </div>
                <button className="whatsapp" onClick={sendWhatsApp}>
                  <span className="order-whatsapp-icon" aria-hidden="true">
                    <WhatsAppIcon />
                  </span>
                  <span>Revisar en WhatsApp</span>
                </button>
                <small className="orderHint">
                  Se abrirá WhatsApp para que confirmes el envío.
                </small>
              </>
            )}
            <button
              className="continue-catalog"
              onClick={() => setCartOpen(false)}
            >
              <ChevronRight size={19} />
              <span>
                {cart.length ? "Seguir comprando" : "Explorar productos"}
              </span>
            </button>
          </div>
        </aside>

        {infoOpen &&
          (preview?.delivery?.({
            close: () => setInfoOpen(false),
            home: () => {
              setInfoOpen(false);
              goHome();
            },
            contact: openWhatsAppContact,
          }) ?? (
            <div
              className="info-modal-backdrop"
              onClick={() => setInfoOpen(false)}
            >
              <div
                className="info-modal info-modal-render"
                role="dialog"
                aria-modal="true"
                aria-labelledby="info-modal-title"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  className="info-modal-render-image"
                  src="/el-palmar-popup-inicio.png"
                  alt="Información sobre despachos y medios de pago de Distribuidora El Palmar"
                />

                <button
                  type="button"
                  className="popup-hotspot popup-hotspot-close"
                  onClick={() => setInfoOpen(false)}
                  aria-label="Cerrar información"
                >
                  <span aria-hidden="true">×</span>
                </button>

                <button
                  type="button"
                  className="popup-hotspot popup-hotspot-whatsapp"
                  onClick={openWhatsAppContact}
                  aria-label="Abrir WhatsApp para consultas"
                >
                  <span className="sr-only">Consultas por WhatsApp</span>
                </button>

                <button
                  type="button"
                  className="popup-hotspot popup-hotspot-home"
                  onClick={() => {
                    setInfoOpen(false);
                    goHome();
                  }}
                  aria-label="Ir al inicio"
                >
                  <span className="sr-only">Ir al inicio</span>
                </button>
              </div>
            </div>
          ))}
      </div>
    </LibraryProvider>
  );
}

function QuantityInput({ value, max, onChange }) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function handleChange(e) {
    const raw = e.target.value.replace(/\\D/g, "");
    setDraft(raw);

    if (raw !== "") {
      onChange(Number(raw));
    }
  }

  function handleBlur() {
    const number = Math.min(Math.max(1, Number(draft) || 1), max || 1);
    setDraft(String(number));
    onChange(number);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  }

  return (
    <input
      className="qty-input"
      onFocus={(e) => e.target.select()}
      type="text"
      inputMode="numeric"
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      aria-label="Cantidad"
    />
  );
}

function Discovery({ list, filter, select, category }) {
  const news = list.filter((p) => p.isNew).slice(0, 12);
  return (
    <section className="discovery">
      <h1>Explora el catálogo</h1>
      <div className="tiles">
        {categoryGroups.slice(2).map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => category(key)}>
            <Icon size={25} />
            {label}
          </button>
        ))}
      </div>
      <h2>Marcas destacadas</h2>
      <div className="pills">
        {rules.brands
          .filter((b) => list.some((p) => p.brand === b))
          .slice(0, 10)
          .map((b) => (
            <button key={b} onClick={() => filter("brand", b)}>
              {b}
            </button>
          ))}
      </div>
      {news.length > 0 && (
        <>
          <h2>Novedades</h2>
          <div className="pills">
            {news.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  productEvent("new_product_clicked", p, "news");
                  select(p);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function ProductCard({
  quantity = 0,
  product: unit,
  choices,
  onAdd,
  onImageClick,
  position,
  promo,
  searchResult,
}) {
  const ref = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const p = choices?.find((row) => row.p.id === selectedId)?.p || unit;
  const offer = iceOffer(p);
  const deal = promo && offer;
  const source = promo ? "featured" : "catalog";
  useEffect(() => {
    if (!enabled || !window.IntersectionObserver) return;
    let timer;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= 0.5)
          timer = setTimeout(
            () => productEvent("product_impression", p, source, position),
            1000,
          );
      },
      { threshold: 0.5 },
    );
    observer.observe(ref.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [p.id, position, source]);
  return (
    <article
      ref={ref}
      id={"product-" + unit.id}
      className={"card smart " + (searchResult ? "search-result-card" : "")}
    >
      <Favorite product={p} />
      <button
        className="inspect"
        aria-label={"Ver " + p.name}
        onClick={() => {
          productEvent("product_clicked", p, source, position);
          onImageClick(p);
        }}
      >
        <Visual key={p.id} p={p} promo={promo} />
        <small>
          {p.brand || p.family || p.category}
          {p.formats ? " · " + p.formats + " formatos" : ""}
        </small>
        <b>
          {offer ? "Hielo de " + offer.kg + " kg" : p.name}
          {offer && !deal && (
            <span className="iceOffer">
              <strong>{money(offer.price)}</strong>
              <span>Desde {offer.minimum} bolsas</span>
            </span>
          )}
        </b>
      </button>
      {choices?.length > 0 && (
        <PackChoices
          p={unit}
          selected={p}
          choices={choices}
          money={money}
          select={(item) => setSelectedId(item.id)}
          source="catalog"
        />
      )}
      <div className={deal ? "product-info iceDeal" : "product-info"}>
        {deal ? (
          <div className="icePrices">
            <span>Precio normal<strong>{money(p.price)}</strong></span>
            <span>Desde {offer.minimum} bolsas<strong>{money(offer.price)}</strong></span>
          </div>
        ) : (
          <strong>
            {p.price > 0 ? money(p.price) : "Consultar"}
            {offer && <small className="iceRegular"> Precio normal</small>}
          </strong>
        )}
        <em className="stock-ok">
          {p.stock > 0 ? "En stock" : "Consultar stock"}
        </em>
        <button disabled={p.price <= 0} onClick={() => onAdd(p)}>
          <ShoppingCart size={15} /> Agregar
        </button>
        {deal && (
          <button className="iceBulk" disabled={p.price <= 0 || effectiveStock(p) < offer.minimum}
            onClick={() => onAdd(p, "iceDeal")}>
            {quantity >= offer.minimum ? "Ver mi pedido" :
              (quantity ? "Completar " : "Agregar ") + offer.minimum + " bolsas"}
          </button>
        )}
      </div>
    </article>
  );
}
document.documentElement.dataset.palette = defaults.color;
const root = createRoot(document.getElementById("root"));
if (import.meta.env.DEV) {
  import("./preview/Studio.jsx").then(({ Studio }) =>
    root.render(<Studio Catalog={App} />),
  );
} else root.render(<App preview={storefront(defaults)} />);
