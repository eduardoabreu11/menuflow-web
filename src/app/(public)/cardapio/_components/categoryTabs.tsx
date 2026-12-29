"use client";

import { useEffect, useRef, useState } from "react";
import { colorsFor, type MenuCategory, type MenuTheme } from "@/lib/menuTheme";

export default function CategoryTabs({ categories, theme }: { categories: MenuCategory[]; theme: MenuTheme }) {
  const [active, setActive] = useState("");
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = categories.map(({ id }) => document.getElementById("categoria-" + id));
    let frame = 0;
    function update() {
      frame = 0;
      const top = (list.current?.getBoundingClientRect().bottom ?? 0) + 22;
      let id = categories[0]?.id ?? "";
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= top) id = categories[index].id;
      });
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        id = categories.at(-1)?.id ?? "";
      }
      setActive(id);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [categories]);

  useEffect(() => {
    const nav = list.current;
    const button = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !button) return;
    const delta = button.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    if (delta < 0 || delta + button.offsetWidth > nav.clientWidth) {
      nav.scrollLeft += delta - (nav.clientWidth - button.offsetWidth) / 2;
    }
  }, [active, categories]);

  if (!categories.length) return null;
  return (
    <nav className="sv-menu-tabs" ref={list} aria-label="Categorias">
      {categories.map(({ id, name, emoji }) => (
        <button key={id} type="button" aria-current={active === id} style={{ color: colorsFor(theme, id).category }}
          onClick={() => {
            setActive(id);
            document.getElementById("categoria-" + id)?.scrollIntoView({
              block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            });
          }}>
          {emoji && <span aria-hidden="true">{emoji} </span>}{name}
        </button>
      ))}
    </nav>
  );
}
