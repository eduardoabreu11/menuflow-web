"use client";

import { useState } from "react";
import { Dialog } from "radix-ui";
import { ImageOff, Play, X } from "lucide-react";
import type { Colors, MenuProduct } from "@/lib/menuTheme";
import "@/styles/public-menu.css";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function formatPrice(value: MenuProduct["price"]) {
  return value == null || !Number.isFinite(Number(value)) ? "Consulte o preço" : currency.format(Number(value));
}

export function MenuImage({ src, alt }: { src: string | null; alt: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <ImageOff size={24} aria-hidden="true" />;
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} />;
}

export function MenuOverlay() {
  return <Dialog.Overlay className="sv-menu-overlay" />;
}

export function MenuClose() {
  return (
    <Dialog.Close className="sv-menu-icon sv-menu-close" aria-label="Fechar">
      <X size={20} aria-hidden="true" />
    </Dialog.Close>
  );
}

type Props = { product: MenuProduct; colors: Colors };

export function ProductSummary({ product, colors }: Props) {
  return (
    <>
      <span className="sv-menu-copy">
        <strong style={{ color: colors.name }}>{product.name}</strong>
        {product.description && <span className="sv-menu-description" style={{ color: colors.description }}>
          {product.description}
        </span>}
        <b style={{ color: colors.price }}>{formatPrice(product.price)}</b>
      </span>
      <span className="sv-menu-photo">
        <MenuImage src={product.image_url} alt="" key={product.image_url} />
        {product.video_url && <Play size={16} className="sv-menu-play" aria-hidden="true" />}
      </span>
    </>
  );
}

export default function ProductCard({ product, colors }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="sv-menu-product" style={{ backgroundColor: colors.productBackground }}>
        <ProductSummary product={product} colors={colors} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <MenuOverlay />
        <Dialog.Content className="sv-menu-detail" aria-describedby={undefined}>
          <MenuClose />
          {product.image_url && <div className="sv-menu-large-photo">
            <MenuImage src={product.image_url} alt={product.name} />
          </div>}
          <div className="sv-menu-detail-body">
            <Dialog.Title style={{ color: colors.name }}>{product.name}</Dialog.Title>
            {product.description && <p style={{ color: colors.description }}>{product.description}</p>}
            <b style={{ color: colors.price }}>{formatPrice(product.price)}</b>
            {open && product.video_url && (
              <video aria-label={"Vídeo de " + product.name} controls playsInline preload="none" src={product.video_url} />
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
