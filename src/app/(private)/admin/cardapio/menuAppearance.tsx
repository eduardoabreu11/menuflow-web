"use client";

import { useEffect, useState } from "react";
import { Menu, Palette, Search, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/context/FeedbackContext";
import { apiFetch, getApiErrorMessage } from "@/services/api";
import { getCategories, type Category } from "@/services/categoryService";
import { getProducts, type Product } from "@/services/productService";
import { getRestaurantById } from "@/services/restaurantService";
import { changeCategory, changeProduct, colorsFor, defaultListBackground, defaults, normalizeTheme, productFields, readableColor,
  type MenuTheme } from "@/lib/menuTheme";
import { MenuImage, ProductSummary } from "@/app/(public)/cardapio/_components/productCard";
import { useMobileMenu } from "@/app/(public)/cardapio/_components/banner";

const scopes = ["Fundos", "Restaurante", "Categorias", "Produtos"] as const;
const backgrounds = {
  bannerBackground: "Fundo do banner sem imagem",
  restaurantBackground: "Fundo dos dados do restaurante",
  searchBackground: "Fundo da seção de busca e categorias",
  listBackground: "Fundo da lista de categorias e produtos",
};
export type AppearanceScope = (typeof scopes)[number];
const restaurantFields = { restaurantName: "Nome do restaurante", restaurantDescription: "Descrição do restaurante",
  restaurantMeta: "Endereço, contatos e horários" };
const labels = { productBackground: "Fundo do produto", name: "Nome do produto", description: "Descrição do produto", price: "Preço" };
const sample = { id: "preview", name: "Bolo de chocolate", description: "Massa de cacau com cobertura cremosa.",
  price: 12.9, image_url: null, video_url: null };

function ColorField({ label, value, onChange, onReset, isBackground = false, background = "#FFFFFF" }: {
  background?: string; isBackground?: boolean; label: string; value: string; onChange: (color: string) => void; onReset?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-3 text-sm font-medium">
        <input type="color" aria-label={label} value={value}
          onChange={event => onChange(event.target.value.toUpperCase())}
          className="size-11 shrink-0 cursor-pointer rounded-lg border border-border bg-white p-1" />
        <span>{label}<span className="block text-xs font-normal text-muted-foreground">{value}</span></span>
      </label>
      {onReset && <Button type="button" variant="outline" onClick={onReset} aria-label={"Usar padrão: " + label}>
        Usar padrão
      </Button>}
      {!isBackground && <div className="w-full text-xs text-muted-foreground empty:hidden" role="status">
        {!readableColor(value, background) && (readableColor("#000000", background)
          ? "Essa cor pode ficar difícil de ler. Prefira um tom mais escuro."
          : "Essa cor pode ficar difícil de ler. Prefira um tom mais claro.")}
      </div>}
    </div>
  );
}

type Details = { logo: string | null; categories: Category[]; products: Product[]; address: string; hours: string };
export default function MenuAppearance({ restaurantId, blocked, name, description, scope, setScope }: {
  scope: AppearanceScope; setScope: (scope: AppearanceScope) => void;
  restaurantId: string; blocked: boolean; name: string; description: string | null;
}) {
  const feedback = useFeedback();
  const mobile = useMobileMenu();
  const [details, setDetails] = useState<Details | null>(null);
  const [saved, setSaved] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [categoryId, setCategoryId] = useState("");
  const [productId, setProductId] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    Promise.all([getRestaurantById(restaurantId), getCategories(restaurantId), getProducts(restaurantId)])
      .then(([restaurant, categories, products]) => {
        if (!current) return;
        if (!Array.isArray(categories) || !Array.isArray(products)) throw new Error();
        const raw = restaurant as typeof restaurant & { menu_theme?: MenuTheme | null };
        const theme = normalizeTheme(raw.menu_theme);
        const ids = new Set(categories.map(item => item.id));
        const productIds = new Set(products.map(item => item.id));
        theme.categories = theme.categories.filter(item => ids.has(item.id));
        theme.products = theme.products.filter(item => productIds.has(item.id));
        setDetails({ logo: restaurant.logo_url ?? null, categories, products, address: restaurant.address ?? "", hours: restaurant.opening_hours ?? "" });
        setSaved(theme);
        setDraft(theme);
      }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [restaurantId, attempt]);

  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const listBackground = draft.listBackground ?? defaultListBackground(mobile);
  const previewCategory = details?.categories.find(item => item.is_active) ?? details?.categories[0];
  const previewProduct = details?.products.find(item => item.category_id === previewCategory?.id && item.is_active !== false);
  const category = details?.categories.find(item => item.id === categoryId);
  const product = details?.products.find(item => item.id === productId);
  const previewColors = { ...colorsFor(draft, previewCategory?.id ?? "", previewProduct?.id),
    productBackground: draft.base.productBackground };
  const categoryColors = colorsFor(draft, categoryId);
  const productColors = colorsFor(draft, product?.category_id ?? "", productId);
  const productTextOnWhite = [productColors.name, productColors.description, productColors.price]
    .every(color => readableColor(color));
  const categoryOverride = draft.categories.find(item => item.id === categoryId)?.colors;
  const categoryNames = new Map(details?.categories.map(item => [item.id, item.name] as const));
  const productOverride = draft.products.find(item => item.id === productId)?.colors;

  function setProductBackground(color: string) {
    setDraft(prev => ({ ...prev, base: { ...prev.base, productBackground: color } }));
  }

  async function save() {
    if (!dirty || blocked || busy) return;
    setBusy(true);
    try {
      const menu_theme = JSON.stringify(draft) === JSON.stringify(defaults) ? null : draft;
      const response = await apiFetch("/restaurants/" + encodeURIComponent(restaurantId) + "/menu-theme", {
        method: "PATCH", body: JSON.stringify({ menu_theme }),
      });
      if (!response.ok) throw new Error(await getApiErrorMessage(response, "Não foi possível salvar as cores."));
      const data = await response.json();
      if (!("menu_theme" in data)) throw new Error("Não foi possível confirmar o salvamento.");
      const theme = normalizeTheme(data.menu_theme);
      setSaved(theme);
      setDraft(theme);
      feedback.success("Cores salvas", "Atualize o cardápio público para ver as novas cores.");
    } catch (error) {
      feedback.reportError(error, "salvar as cores do cardápio");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sv-surface sv-card">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="sv-section-title flex items-center gap-2">
          <Palette size={20} className="text-primary" /> Aparência do cardápio
        </h2>
        {dirty && <span className="text-xs font-medium text-muted-foreground">Alterações não salvas</span>}
      </div>
      {failed ? <div role="alert" className="mt-3 space-y-3">
        <p>Não foi possível carregar as cores, categorias e produtos deste restaurante.</p>
        <Button type="button" variant="outline" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>
          Tentar novamente
        </Button>
      </div> : !details ? <p role="status">Carregando aparência...</p> : (
        <>
          <div role="group" aria-label="O que personalizar" className="my-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4">
            {scopes.map(item => <button type="button" key={item} aria-pressed={scope === item}
              className="min-h-11 rounded-lg px-1 text-xs font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm sm:text-sm"
              onClick={() => setScope(item)}>{item}</button>)}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <fieldset disabled={busy || blocked} className="min-w-0 space-y-3">
              {scope === "Fundos" && <>
                {(Object.keys(backgrounds) as (keyof typeof backgrounds)[]).map(key => (
                  <div key={key} className="space-y-2 border-b border-border pb-3 last:border-0">
                    <ColorField label={backgrounds[key]} value={draft[key] ?? listBackground} isBackground
                      onChange={color => setDraft(prev => ({ ...prev, [key]: color }))}
                      onReset={draft[key] !== defaults[key]
                        ? () => setDraft(prev => ({ ...prev, [key]: defaults[key] })) : undefined} />
                    {key === "bannerBackground" && <p className="text-sm text-muted-foreground">
                      A foto ativa tem prioridade. Sem foto, o branco deixa o topo sem banner.
                    </p>}
                    {key === "searchBackground" && <p className="text-sm text-muted-foreground">
                      Colore a faixa inteira ao redor da busca, do menu e das categorias.
                    </p>}
                  </div>
                ))}
                <ColorField label="Fundo dos produtos" value={draft.base.productBackground} isBackground
                  onChange={setProductBackground}
                  onReset={draft.base.productBackground !== defaults.base.productBackground
                    ? () => setProductBackground(defaults.base.productBackground) : undefined} />
                {draft.products.some(item => item.colors.productBackground) && (
                  <p className="text-sm text-muted-foreground">Produtos com cor própria mantêm o fundo personalizado.</p>
                )}
                <div role="status" className="text-sm text-muted-foreground empty:hidden">
                  {[previewColors.name, previewColors.description, previewColors.price]
                    .some(color => !readableColor(color, draft.base.productBackground))
                    && <p>O texto do produto pode ficar difícil de ler. Ajuste o fundo ou as cores em Produtos.</p>}
                  {(!readableColor(draft.restaurantName, draft.restaurantBackground)
                    || !readableColor(draft.restaurantDescription, draft.restaurantBackground)
                    || !readableColor(draft.restaurantMeta, draft.restaurantBackground))
                    && <p>O texto do restaurante pode ficar difícil de ler. Ajuste o fundo ou as cores em Restaurante.</p>}
                  {(!readableColor(draft.base.category, listBackground)
                    || draft.categories.some(item => item.colors.category && !readableColor(item.colors.category, listBackground)))
                    && <p>Alguns títulos podem ficar difíceis de ler. Ajuste o fundo ou as cores em Categorias.</p>}
                </div>
              </>}
              {scope === "Restaurante" && (Object.keys(restaurantFields) as (keyof typeof restaurantFields)[]).map(key =>
                <ColorField key={key} label={restaurantFields[key]} value={draft[key]} background={draft.restaurantBackground}
                  onChange={color => setDraft(prev => ({ ...prev, [key]: color }))}
                  onReset={draft[key] !== defaults[key] ? () => setDraft(prev => ({ ...prev, [key]: defaults[key] })) : undefined} />
              )}
              {scope === "Categorias" && <>
                <label className="block text-sm font-medium">Categoria
                  <select value={categoryId} onChange={event => setCategoryId(event.target.value)}
                    className="mt-2 block min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base">
                    <option value="">Todas as categorias</option>
                    {details.categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <p className="text-sm text-muted-foreground">
                  {categoryId ? "Só muda o nome desta categoria." : "A nova cor substitui as cores dos títulos de todas as categorias."}
                </p>
                <ColorField label="Nome da categoria" value={categoryColors.category} background={listBackground}
                  onChange={color => setDraft(prev => changeCategory(prev, categoryId, color))}
                  onReset={(categoryId ? categoryOverride?.category : draft.base.category !== defaults.base.category)
                    ? () => setDraft(prev => changeCategory(prev, categoryId)) : undefined} />
              </>}
              {scope === "Produtos" && <>
                <label className="block text-sm font-medium">Produto
                  <select value={productId} onChange={event => setProductId(event.target.value)}
                    className="mt-2 block min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base">
                    <option value="">Todos os produtos</option>
                    {details.products.map(item => <option key={item.id} value={item.id}>
                      {item.name} — {categoryNames.get(item.category_id) ?? "Sem categoria"}
                    </option>)}
                  </select>
                </label>
                <p className="text-sm text-muted-foreground">
                  {productId ? "Só muda este produto. O fundo vale apenas para o cartão." : "A cor alterada substitui apenas as personalizações desse campo em todos os produtos. O fundo vale só para os cartões."}
                </p>
                {productFields.map(key => <ColorField key={key} label={labels[key]} value={productColors[key]}
                  isBackground={key === "productBackground"} background={productColors.productBackground}
                  onChange={color => setDraft(prev => changeProduct(prev, productId, key, color))}
                  onReset={(productId ? productOverride?.[key] : draft.base[key] !== defaults.base[key] ||
                    (key === "productBackground" && draft.products.some(item => item.colors.productBackground)))
                    ? () => setDraft(prev => changeProduct(prev, productId, key)) : undefined} />)}
                {!productTextOnWhite && productColors.productBackground !== "#FFFFFF" && (
                  <p role="status" className="text-xs text-muted-foreground">
                    Nos detalhes do produto, o fundo continua branco. Confira se os textos ficam legíveis.
                  </p>
                )}
              </>}
            </fieldset>
            <div className="min-w-0">
              <p className="mb-2 text-sm text-muted-foreground">
                {scope === "Fundos" || scope === "Restaurante" ? "Prévia sem imagem de banner" :
                  scope === "Produtos" && !product ? "Prévia com produto de exemplo" : "Prévia"}
              </p>
              <div className={scope === "Fundos" || scope === "Restaurante" ? "sv-menu-preview sv-menu-context" : "sv-menu-preview"}
                style={{ backgroundColor: scope === "Produtos" ? listBackground : undefined }}>
                {(scope === "Fundos" || scope === "Restaurante") && <>
                  {draft.bannerBackground !== defaults.bannerBackground && (
                    <div className="sv-menu-banner" style={{ backgroundColor: draft.bannerBackground }} aria-hidden="true" />
                  )}
                  <div className="sv-menu-info" style={{ backgroundColor: draft.restaurantBackground }}>
                    <div className="sv-menu-identity">
                      <div className="sv-menu-logo">
                        {details.logo ? <MenuImage src={details.logo} alt="" /> : <Store size={28} aria-hidden="true" />}
                      </div>
                    </div>
                    <h3 style={{ color: draft.restaurantName }}>{name}</h3>
                    <p style={{ color: draft.restaurantDescription }}>{description || "Descrição do restaurante"}</p>
                    <div className="sv-menu-meta" style={{ color: draft.restaurantMeta }}>
                      <span>{details.address || "Endereço"}</span><span>{details.hours || "Horários"}</span>
                    </div>
                  </div>
                </>}
                {scope === "Fundos" && <>
                  <div className="sv-menu-tools" aria-hidden="true" style={{ backgroundColor: draft.searchBackground }}>
                    <div className="sv-menu-search">
                      <span className="sv-menu-icon"><Menu size={22} /></span>
                      <label><Search size={18} /> Buscar no cardápio</label>
                    </div>
                    <div className="sv-menu-tabs">
                      {details.categories.filter(item => item.is_active !== false).slice(0, 3).map(item => (
                        <span key={item.id} style={{ color: colorsFor(draft, item.id).category }}>
                          {item.emoji} {item.name}
                        </span>
                      ))}
                      {!details.categories.some(item => item.is_active !== false) && (
                        <span style={{ color: draft.base.category }}>Sobremesas</span>
                      )}
                    </div>
                  </div>
                  <div className="sv-menu-list" style={{ backgroundColor: listBackground }}>
                    <h4 style={{ color: colorsFor(draft, previewCategory?.id ?? "").category }}>
                      {previewCategory?.emoji} {previewCategory?.name || "Sobremesas"}
                    </h4>
                    <div className="sv-menu-product" style={{ backgroundColor: previewColors.productBackground }}>
                      <ProductSummary product={previewProduct ?? sample} colors={previewColors} />
                    </div>
                  </div>
                </>}
                {scope === "Categorias" && <h4 style={{ color: categoryColors.category, backgroundColor: listBackground }}
                  className="rounded-lg p-4">
                  {category?.name || "Sobremesas"}
                </h4>}
                {scope === "Produtos" && <div className="sv-menu-product" style={{ backgroundColor: productColors.productBackground }}>
                  <ProductSummary product={product ?? sample} colors={productColors} />
                </div>}
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button type="button" disabled={!dirty || busy || blocked} onClick={save}>
              {busy ? "Salvando..." : "Salvar cores"}
            </Button>
            <Button type="button" variant="outline" disabled={!dirty || busy} onClick={() => setDraft(saved)}>Desfazer</Button>
            {dirty && <p className="text-xs text-muted-foreground">O salvamento inclui todas as seções alteradas.</p>}
          </div>
        </>
      )}
    </section>
  );
}
