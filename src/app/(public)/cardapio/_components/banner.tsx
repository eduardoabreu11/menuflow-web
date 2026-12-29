"use client";

import { useState, useSyncExternalStore } from "react";
import { defaults } from "@/lib/menuTheme";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type PublicBanner = {
  id: string;
  image_url: string;
  mobile_image_url: string | null;
  desktop_is_active: boolean;
  mobile_is_active: boolean;
};

const query = "(max-width: 767px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export function useMobileMenu() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

export function getSlides(banners: PublicBanner[], mobile: boolean) {
  return banners.flatMap(item => {
    const desktop = item.image_url?.trim();
    const phone = item.mobile_image_url?.trim();
    const shared = !desktop || !phone || desktop === phone;
    const active = shared ? item.desktop_is_active || item.mobile_is_active :
      mobile ? item.mobile_is_active : item.desktop_is_active;
    const url = shared ? desktop || phone : mobile ? phone : desktop;
    return active && url ? [{ id: item.id, url }] : [];
  });
}

export default function Banner({ banners, background = defaults.bannerBackground }: {
  banners: PublicBanner[]; background?: string;
}) {
  const mobile = useMobileMenu();
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const slides = getSlides(banners, mobile).filter(item => !broken.includes(item.url));
  const current = slides.length ? index % slides.length : 0;
  const slide = slides[current];
  if (!slide) {
    return background === defaults.bannerBackground ? null : (
      <div className="sv-menu-banner" style={{ backgroundColor: background }} aria-hidden="true" />
    );
  }

  return (
    <section className="sv-menu-banner" aria-label="Banners do restaurante">
      <img key={slide.url} src={slide.url} alt="Banner do restaurante" fetchPriority="high"
        decoding="async" onError={() => setBroken(old => [...old, slide.url])} />
      {slides.length > 1 && <>
        <button type="button" aria-label="Banner anterior" onClick={() => setIndex((current + slides.length - 1) % slides.length)}>
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Próximo banner" onClick={() => setIndex((current + 1) % slides.length)}>
          <ChevronRight size={22} aria-hidden="true" />
        </button>
        <span aria-live="polite" className="sv-menu-position">{current + 1} / {slides.length}</span>
      </>}
    </section>
  );
}
