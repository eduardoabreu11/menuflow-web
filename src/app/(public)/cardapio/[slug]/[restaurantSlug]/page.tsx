"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Dialog } from "radix-ui";
import { API_URL } from "@/services/api";
import { filterMenu, normalizeTheme, type MenuCategory, type MenuRestaurant } from "@/lib/menuTheme";
import Header from "../../_components/header";
import Sidebar from "../../_components/sideBar";
import Banner, { type PublicBanner } from "../../_components/banner";
import RestaurantInfo from "../../_components/restaurantInfo";
import ProductSection from "../../_components/productSection";
import "@/styles/public-menu.css";

type PublicMenu = { restaurant: MenuRestaurant; banners: PublicBanner[]; categories: MenuCategory[] };

export default function MenuPage() {
  const params = useParams<{ slug: string; restaurantSlug: string }>();
  return <PublicMenuView key={params.slug} id={params.slug} />;
}

function PublicMenuView({ id }: { id: string }) {
  const [menu, setMenu] = useState<PublicMenu | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const theme = useMemo(() => normalizeTheme(menu?.restaurant.menu_theme), [menu]);
  const categories = useMemo(() => filterMenu(menu?.categories ?? [], query), [menu, query]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(API_URL + "/public/menu/id/" + encodeURIComponent(id), {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) {
          if (!controller.signal.aborted) setError(response.status === 404
            ? "Cardápio não encontrado ou indisponível." : "Não foi possível carregar o cardápio.");
          return;
        }
        const data: PublicMenu = await response.json();
        if (!data.restaurant || !Array.isArray(data.categories) || !Array.isArray(data.banners)) throw new Error();
        if (!controller.signal.aborted) setMenu(data);
      } catch {
        if (!controller.signal.aborted) setError("Não foi possível carregar o cardápio. Confira sua conexão.");
      }
    }
    void load();
    return () => controller.abort();
  }, [id, attempt]);

  if (!menu) return (
    <main className="sv-public-menu sv-menu-loading">
      <p role="status">{error || "Carregando cardápio..."}</p>
      {error && <button type="button" onClick={() => { setError(""); setAttempt((n) => n + 1); }}>
        Tentar novamente
      </button>}
    </main>
  );
  return (
    <main className="sv-public-menu sv-menu-layout">
      <Banner banners={menu.banners} background={theme.bannerBackground} />
      <RestaurantInfo restaurant={menu.restaurant} theme={theme} />
      <Dialog.Root>
        <Header query={query} onQuery={setQuery} categories={categories} theme={theme} />
        <Sidebar restaurant={menu.restaurant} theme={theme} />
      </Dialog.Root>
      <div className="sv-menu-list" style={{ backgroundColor: theme.listBackground }}>
        {categories.map((category) => <ProductSection key={category.id} category={category}
          theme={theme} />)}
        {!categories.length && <div className="sv-menu-empty" role="status">
          {query.trim() ? "Nenhum produto encontrado. Tente outro nome ou categoria." : "Nenhum produto disponível hoje."}
        </div>}
      </div>
    </main>
  );
}
