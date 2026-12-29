"use client";

import { useFeedback } from "@/context/FeedbackContext";
import { Clock, MapPin, Share2, Store } from "lucide-react";
import type { MenuRestaurant, MenuTheme } from "@/lib/menuTheme";
import { MenuImage } from "./productCard";

export default function RestaurantInfo({ restaurant, theme }: { restaurant: MenuRestaurant; theme: MenuTheme }) {
  const feedback = useFeedback();
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: restaurant.name, text: restaurant.description ?? "", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      feedback.success("Link copiado", "Cole o link onde quiser compartilhar o cardápio.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      feedback.error("Não foi possível compartilhar", "Copie o endereço do cardápio na barra do navegador.");
    }
  }
  return (
    <section className="sv-menu-info" style={{ backgroundColor: theme.restaurantBackground }}>
      <div className="sv-menu-identity">
        <div className="sv-menu-logo">
          {restaurant.logo_url ? <MenuImage src={restaurant.logo_url} alt="" /> : <Store size={28} aria-hidden="true" />}
        </div>
        <button className="sv-menu-icon" type="button" onClick={share} aria-label="Compartilhar cardápio">
          <Share2 size={19} aria-hidden="true" />
        </button>
      </div>
      <h1 style={{ color: theme.restaurantName }}>{restaurant.name}</h1>
      {restaurant.description && <p style={{ color: theme.restaurantDescription }}>{restaurant.description}</p>}
      <div className="sv-menu-meta" style={{ color: theme.restaurantMeta }}>
        {restaurant.address && <span><MapPin size={16} aria-hidden="true" />{restaurant.address}</span>}
        {restaurant.opening_hours && <span><Clock size={16} aria-hidden="true" />{restaurant.opening_hours}</span>}
      </div>
    </section>
  );
}
