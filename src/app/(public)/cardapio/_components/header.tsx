"use client";

import { Dialog } from "radix-ui";
import { Menu, Search, X } from "lucide-react";
import type { MenuCategory, MenuTheme } from "@/lib/menuTheme";
import CategoryTabs from "./categoryTabs";

type Props = {
  query: string;
  onQuery: (value: string) => void;
  categories: MenuCategory[];
  theme: MenuTheme;
};

export default function Header({ query, onQuery, categories, theme }: Props) {
  return (
    <header className="sv-menu-tools" style={{ backgroundColor: theme.searchBackground }}>
      <div className="sv-menu-search">
        <Dialog.Trigger className="sv-menu-icon" aria-label="Contatos e horários">
          <Menu size={22} aria-hidden="true" />
        </Dialog.Trigger>
        <label>
          <Search size={18} aria-hidden="true" />
          <input type="search" placeholder="Buscar no cardápio" aria-label="Buscar no cardápio"
            value={query} onChange={(event) => onQuery(event.target.value)} />
          {query && <button type="button" aria-label="Limpar busca" onClick={() => onQuery("")}>
            <X size={18} aria-hidden="true" />
          </button>}
        </label>
      </div>
      <CategoryTabs categories={categories} theme={theme} />
    </header>
  );
}
