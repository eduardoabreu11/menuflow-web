"use client";

import { useEffect, useRef } from "react";
import { colorsFor, type MenuTheme, type MenuCategory } from "@/lib/menuTheme";
import ProductCard from "./productCard";

export default function ProductSection({ category, theme }: { category: MenuCategory; theme: MenuTheme }) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = section.current;
    if (!root || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("sv-menu-enter");
        observer.unobserve(entry.target);
      }
    });
    root.querySelectorAll(".sv-menu-product").forEach((node) => {
      if (node.getBoundingClientRect().top > window.innerHeight) observer.observe(node);
    });
    return () => observer.disconnect();
  }, [category.products]);

  return (
    <section ref={section} id={"categoria-" + category.id} className="sv-menu-section">
      <h2 style={{ color: colorsFor(theme, category.id).category }}>
        {category.emoji && <span aria-hidden="true">{category.emoji} </span>}{category.name}
      </h2>
      <div className="sv-menu-grid">
        {category.products.map((product) => <ProductCard key={product.id} product={product} colors={colorsFor(theme, category.id, product.id)} />)}
      </div>
    </section>
  );
}
