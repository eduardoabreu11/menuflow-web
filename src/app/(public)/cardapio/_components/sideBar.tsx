"use client";

import { Dialog } from "radix-ui";
import { Clock, MapPin, MessageCircle, Phone, Store } from "lucide-react";
import type { MenuRestaurant, MenuTheme } from "@/lib/menuTheme";
import { MenuClose, MenuImage, MenuOverlay } from "./productCard";

export default function Sidebar({ restaurant, theme }: { restaurant: MenuRestaurant; theme: MenuTheme }) {
  const phone = restaurant.phone?.replace(/\D/g, "");
  const whatsapp = restaurant.whatsapp?.replace(/\D/g, "");
  const international = whatsapp && whatsapp.length <= 11 ? "55" + whatsapp : whatsapp;
  return (
    <Dialog.Portal>
      <MenuOverlay />
      <Dialog.Content className="sv-menu-drawer" aria-describedby={undefined}>
        <MenuClose />
        <div className="sv-menu-logo">
          {restaurant.logo_url ? <MenuImage src={restaurant.logo_url} alt="" /> : <Store size={28} aria-hidden="true" />}
        </div>
        <Dialog.Title style={{ color: theme.restaurantName }}>{restaurant.name}</Dialog.Title>
        <h3>Contatos e horários</h3>
        <div className="sv-menu-contacts" style={{ color: theme.restaurantMeta }}>
          {restaurant.address && <p><MapPin size={18} />{restaurant.address}</p>}
          {restaurant.phone && <p><Phone size={18} />
            {phone ? <a href={"tel:" + phone}>{restaurant.phone}</a> : restaurant.phone}
          </p>}
          {restaurant.whatsapp && <p><MessageCircle size={18} />
            {international ? <a href={"https://wa.me/" + international} target="_blank" rel="noopener noreferrer">
              WhatsApp: {restaurant.whatsapp}
            </a> : restaurant.whatsapp}
          </p>}
          {restaurant.opening_hours && <p><Clock size={18} />{restaurant.opening_hours}</p>}
          {!restaurant.address && !restaurant.phone && !restaurant.whatsapp && !restaurant.opening_hours &&
            <p>O restaurante ainda não informou contatos ou horários.</p>}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
