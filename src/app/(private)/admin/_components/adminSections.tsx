"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { sectionHref, type AdminSection, type MenuNavigation, type SectionLink } from "../cardapio/sections";

export function useAdminSections(path: string, parse: (value: string | null) => AdminSection): MenuNavigation {
  const section = parse(useSearchParams().get("secao"));
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [section]);
  function change(next: AdminSection) {
    if (next !== section && parse(next) === next) {
      window.history.pushState(null, "", sectionHref(next, path));
    }
  }
  return { section, change };
}

export function MobileSections({ label, items, navigation }: {
  label: string;
  items: readonly SectionLink[];
  navigation: MenuNavigation;
}) {
  return (
    <label className="mb-4 block text-sm font-medium lg:hidden">
      {label}
      <select value={navigation.section} onChange={event => {
        const next = items.find(item => item.id === event.target.value);
        if (next) navigation.change(next.id);
      }} className="mt-2 block min-h-11 w-full rounded-xl border border-border bg-card px-3 text-base">
        {items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
    </label>
  );
}
