
// O contraste é apenas uma orientação. A escolha da cor continua livre.
function luminance(hex: string) {
  const linear = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

export function readableColor(hex: string, background = "#FFFFFF") {
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !/^#[0-9a-f]{6}$/i.test(background)) return false;
  const a = luminance(hex);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5;
}

export const defaultListBackground = (mobile: boolean) => mobile ? "#F6F7F8" : "#F5F7F5";

const categoryFields = ["category", "name", "description", "price"] as const;
export const fields = [...categoryFields, "productBackground"] as const;
export type Field = (typeof fields)[number];
export type Colors = Record<Field, string>;
export const productFields = ["productBackground", "name", "description", "price"] as const;
export type ProductField = (typeof productFields)[number];
export type ProductColors = Pick<Colors, ProductField>;
type Override<T> = { id: string; colors: Partial<T> };
export type MenuTheme = {
  restaurantName: string;
  restaurantDescription: string;
  base: Colors;
  restaurantMeta: string;
  bannerBackground: string;
  restaurantBackground: string;
  searchBackground: string;
  listBackground?: string;
  categories: Override<Pick<Colors, (typeof categoryFields)[number]>>[];
  products: Override<ProductColors>[];
};
export const defaults: MenuTheme = {
  restaurantName: "#202124", restaurantDescription: "#565D63", restaurantMeta: "#596168",
  bannerBackground: "#FFFFFF",
  restaurantBackground: "#FFFFFF",
  searchBackground: "#FFFFFF",
  base: { productBackground: "#FFFFFF", category: "#1A3528", name: "#18271F", description: "#536159", price: "#14783F" },
  categories: [], products: [],
};

function safe(value: unknown, fallback: string) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}

function normalizeOverrides<K extends Field>(
  items: Override<Record<K, string>>[] | undefined, keys: readonly K[],
): Override<Record<K, string>>[] {
  const output: Override<Record<K, string>>[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(items)) return output;
  for (const item of items) {
    if (typeof item?.id !== "string" || seen.has(item.id)) continue;
    const colors: Partial<Record<K, string>> = {};
    for (const key of keys) {
      const color = safe(item.colors?.[key], "");
      if (color) colors[key] = color;
    }
    if (Object.keys(colors).length) {
      seen.add(item.id);
      output.push({ id: item.id, colors });
    }
  }
  return output;
}

export function normalizeTheme(value?: Partial<MenuTheme> | null): MenuTheme {
  const base = { ...defaults.base };
  for (const key of fields) base[key] = safe(value?.base?.[key], base[key]);
  return {
    restaurantName: safe(value?.restaurantName, defaults.restaurantName),
    restaurantDescription: safe(value?.restaurantDescription, defaults.restaurantDescription),
    restaurantMeta: safe(value?.restaurantMeta, defaults.restaurantMeta),
    bannerBackground: safe(value?.bannerBackground, defaults.bannerBackground),
    restaurantBackground: safe(value?.restaurantBackground, defaults.restaurantBackground),
    searchBackground: safe(value?.searchBackground, defaults.searchBackground),
    listBackground: safe(value?.listBackground, "") || undefined,
    base,
    categories: normalizeOverrides(value?.categories, categoryFields),
    products: normalizeOverrides(value?.products, productFields),
  };
}

// As exceções legadas por categoria são apenas lidas. O editor de categorias só altera o título.
export function colorsFor(theme: MenuTheme, categoryId: string, productId?: string): Colors {
  return {
    ...theme.base,
    ...theme.categories.find(item => item.id === categoryId)?.colors,
    ...theme.products.find(item => item.id === productId)?.colors,
  };
}

function setOverride<K extends Field>(
  items: Override<Record<K, string>>[], id: string, key: K, value?: string,
): Override<Record<K, string>>[] {
  const current = items.find(item => item.id === id);
  const colors: Partial<Record<K, string>> = { ...current?.colors };
  if (value) colors[key] = value;
  else delete colors[key];
  const remaining = items.filter(item => item.id !== id);
  if (Object.keys(colors).length) remaining.push({ id, colors });
  return remaining;
}

function withoutKey<K extends Field>(items: Override<Record<K, string>>[], key: K) {
  return items.map(item => {
    const colors = { ...item.colors };
    delete colors[key];
    return { id: item.id, colors };
  }).filter(item => Object.keys(item.colors).length);
}

// Só uma edição explícita em "Todos" substitui exceções, e apenas para o campo escolhido.
export function changeCategory(theme: MenuTheme, id: string, value?: string): MenuTheme {
  if (id) return { ...theme, categories: setOverride<(typeof categoryFields)[number]>(theme.categories, id, "category", value) };
  return {
    ...theme, base: { ...theme.base, category: value ?? defaults.base.category },
    categories: withoutKey<(typeof categoryFields)[number]>(theme.categories, "category"),
  };
}

export function changeProduct(theme: MenuTheme, id: string, key: ProductField, value?: string): MenuTheme {
  if (id) return { ...theme, products: setOverride<ProductField>(theme.products, id, key, value) };
  return {
    ...theme, base: { ...theme.base, [key]: value ?? defaults.base[key] },
    categories: key === "productBackground" ? theme.categories : withoutKey<(typeof categoryFields)[number]>(theme.categories, key),
    products: withoutKey<ProductField>(theme.products, key),
  };
}

export type MenuProduct = {
  id: string;
  name: string;
  description: string | null;
  price: string | number | null;
  image_url: string | null;
  video_url: string | null;
  is_new?: boolean | null;
  is_promotion?: boolean | null;
  is_active?: boolean;
};

export type MenuCategory = {
  id: string;
  name: string;
  emoji: string | null;
  is_active?: boolean;
  products: MenuProduct[];
};

export type MenuRestaurant = {
  name: string;
  description: string | null;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  opening_hours: string | null;
  menu_theme?: MenuTheme | null;
};

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function filterMenu(categories: MenuCategory[], query: string) {
  const terms = fold(query.trim()).split(/\s+/).filter(Boolean);
  return categories.filter((item) => item.is_active !== false).map((item) => {
    const products = item.products.filter((product) => {
      if (product.is_active === false) return false;
      if (!terms.length) return true;
      const text = fold([item.name, product.name, product.description].join(" "));
      return terms.every((part) => text.includes(part));
    });
    return { ...item, products };
  }).filter((item) => item.products.length > 0);
}
